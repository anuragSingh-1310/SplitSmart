package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.splitsmart.api.domain.User;
import com.splitsmart.api.repository.UserRepository;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.security.JwtService;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    private record RegisteredAccount(UUID id, String email, String token) {
    }

    private RegisteredAccount registerAccount(String fullName, String emailPrefix, String password) throws Exception {
        String email = emailPrefix + "-" + UUID.randomUUID() + "@splitsmart.test";
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(fullName, email, password)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.user.password").doesNotExist())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        UUID id = UUID.fromString(root.path("data").path("user").path("id").asString());
        String token = root.path("data").path("accessToken").asString();
        return new RegisteredAccount(id, email, token);
    }

    @Test
    void registerSuccessDuplicateRejectionAndBcryptHashing() throws Exception {
        RegisteredAccount account = registerAccount("Aarav Mehta", "sec-reg", "StrongPass123");

        User persisted = userRepository.findById(account.id()).orElseThrow();
        assertThat(persisted.getPassword()).startsWith("$2");
        assertThat(persisted.getPassword()).isNotEqualTo("StrongPass123");

        // Duplicate email (case-insensitive) -> 409 Conflict
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Duplicate",
                                  "email": "%s",
                                  "password": "StrongPass123"
                                }
                                """.formatted(account.email().toUpperCase())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void loginSuccessAndIncorrectPasswordRejection() throws Exception {
        RegisteredAccount account = registerAccount("Elena Vance", "sec-login", "ValidPass123");

        // Correct password -> 200 OK + JWT without password leak
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "ValidPass123"
                                }
                                """.formatted(account.email().toUpperCase())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value(account.email()))
                .andExpect(jsonPath("$.data.user.password").doesNotExist());

        // Incorrect password -> 401 Unauthorized
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "WrongPassword!"
                                }
                                """.formatted(account.email())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void anonymousValidExpiredAndMalformedJwtHandling() throws Exception {
        RegisteredAccount account = registerAccount("Marcus Chen", "sec-jwt", "JwtPass123");

        // Anonymous request to protected endpoints -> 401
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/groups"))
                .andExpect(status().isUnauthorized());

        // Valid token -> 200 and identity derived from SecurityContext
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + account.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(account.id().toString()))
                .andExpect(jsonPath("$.data.email").value(account.email()));

        // Malformed token -> 401
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer not.a.valid.jwt"))
                .andExpect(status().isUnauthorized());

        // Tampered signature -> 401
        String tampered = account.token().substring(0, account.token().length() - 4) + "abcd";
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tampered))
                .andExpect(status().isUnauthorized());

        // Expired token -> 401
        User user = userRepository.findById(account.id()).orElseThrow();
        String expiredToken = jwtService.generateTokenWithExpiration(new AuthenticatedUser(user), -5000L);
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userProfileIsolationPreventsAccessingAnotherUsersProfile() throws Exception {
        RegisteredAccount alice = registerAccount("Alice", "sec-iso-a", "Password123");
        RegisteredAccount bob = registerAccount("Bob", "sec-iso-b", "Password123");

        // Own profile allowed
        mockMvc.perform(get("/api/v1/users/{id}", alice.id())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + alice.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(alice.id().toString()));

        // Another user's profile -> 403 Forbidden
        mockMvc.perform(get("/api/v1/users/{id}", bob.id())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + alice.token()))
                .andExpect(status().isForbidden());
    }

    @Test
    void groupDataIsolationAndRoleBasedAdminPermissions() throws Exception {
        RegisteredAccount owner = registerAccount("Owner User", "sec-owner", "Password123");
        RegisteredAccount member = registerAccount("Member User", "sec-member", "Password123");
        RegisteredAccount outsider = registerAccount("Outsider User", "sec-outsider", "Password123");
        RegisteredAccount invitee = registerAccount("Invitee User", "sec-invitee", "Password123");

        // Owner creates a group (even if createdById in payload tries to spoof outsider, principal owns it)
        MvcResult createGroupRes = mockMvc.perform(post("/api/v1/groups")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Kyoto Security Trip",
                                  "description": "Shared travel",
                                  "category": "TRIP",
                                  "createdById": "%s"
                                }
                                """.formatted(outsider.id())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.createdById").value(owner.id().toString()))
                .andReturn();

        UUID groupId = UUID.fromString(
                objectMapper.readTree(createGroupRes.getResponse().getContentAsString())
                        .path("data").path("id").asString()
        );

        // Owner adds member -> 201 Created
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "userId": "%s",
                                  "role": "MEMBER"
                                }
                                """.formatted(member.id())))
                .andExpect(status().isCreated());

        // Non-member cannot read group, members, expenses, or balances -> 403 Forbidden
        mockMvc.perform(get("/api/v1/groups/{groupId}", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/expenses/group/{groupId}", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/settlements/group/{groupId}/balances", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token()))
                .andExpect(status().isForbidden());

        // Non-member cannot add expense to the group -> 403 Forbidden
        mockMvc.perform(post("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "description": "Injected Expense",
                                  "amount": 50.00,
                                  "category": "FOOD_DINING",
                                  "paidById": "%s",
                                  "groupId": "%s",
                                  "splitType": "EQUAL",
                                  "expenseDate": "2026-12-15",
                                  "splits": [{"userId": "%s", "owedAmount": 50.00}]
                                }
                                """.formatted(owner.id(), groupId, owner.id())))
                .andExpect(status().isForbidden());

        // Regular MEMBER cannot perform admin action (adding invitee) -> 403 Forbidden
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + member.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "userId": "%s",
                                  "role": "MEMBER"
                                }
                                """.formatted(invitee.id())))
                .andExpect(status().isForbidden());

        // Owner promotes member to ADMIN -> 200 OK
        mockMvc.perform(patch("/api/v1/groups/{groupId}/members/{userId}/role", groupId, member.id())
                        .param("role", "ADMIN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));

        // Promoted ADMIN can now add invitee -> 201 Created
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + member.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "userId": "%s",
                                  "role": "MEMBER"
                                }
                                """.formatted(invitee.id())))
                .andExpect(status().isCreated());
    }
}
