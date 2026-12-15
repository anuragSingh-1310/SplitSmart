package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FullStackApiWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private record UserSession(UUID id, String email, String token) {
    }

    private UserSession register(String name, String prefix) throws Exception {
        String email = prefix + "-" + UUID.randomUUID() + "@splitsmart.in";
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "%s",
                                  "email": "%s",
                                  "password": "Password123"
                                }
                                """.formatted(name, email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.user.defaultCurrency").value("INR"))
                .andReturn();

        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return new UserSession(
                UUID.fromString(root.path("data").path("user").path("id").asString()),
                email,
                root.path("data").path("accessToken").asString()
        );
    }

    @Test
    void fullJourneyDashboardExpensesAndSettlementsWithInrDefault() throws Exception {
        UserSession aarav = register("Aarav Mehta", "e2e-aarav");
        UserSession elena = register("Elena Vance", "e2e-elena");

        // Create Trip group
        MvcResult groupRes = mockMvc.perform(post("/api/v1/groups")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Coorg Coffee Retreat",
                                  "description": "Weekend homestay and meals",
                                  "category": "TRIP"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        UUID groupId = UUID.fromString(
                objectMapper.readTree(groupRes.getResponse().getContentAsString())
                        .path("data").path("id").asString()
        );

        // Add member by email
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "role": "MEMBER"
                                }
                                """.formatted(elena.email())))
                .andExpect(status().isCreated());

        // Reject lopsided EQUAL split
        mockMvc.perform(post("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "description": "Invalid Equal",
                                  "amount": 1000.00,
                                  "category": "ACCOMMODATION",
                                  "paidById": "%s",
                                  "groupId": "%s",
                                  "splitType": "EQUAL",
                                  "expenseDate": "2026-12-15",
                                  "splits": [
                                    {"userId": "%s", "owedAmount": 800.00},
                                    {"userId": "%s", "owedAmount": 200.00}
                                  ]
                                }
                                """.formatted(aarav.id(), groupId, aarav.id(), elena.id())))
                .andExpect(status().isBadRequest());

        // Add unequal CUSTOM_AMOUNT hotel expense (₹6000 paid by Aarav: ₹2500 Aarav / ₹3500 Elena)
        mockMvc.perform(post("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "description": "Plantation Villa Stay",
                                  "amount": 6000.00,
                                  "category": "ACCOMMODATION",
                                  "paidById": "%s",
                                  "groupId": "%s",
                                  "splitType": "CUSTOM_AMOUNT",
                                  "expenseDate": "2026-12-15",
                                  "splits": [
                                    {"userId": "%s", "owedAmount": 2500.00},
                                    {"userId": "%s", "owedAmount": 3500.00}
                                  ]
                                }
                                """.formatted(aarav.id(), groupId, aarav.id(), elena.id())))
                .andExpect(status().isCreated());

        // Dashboard reflects ₹6000 total and ₹3500 owed to Aarav
        mockMvc.perform(get("/api/v1/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalExpenses").value(6000.00))
                .andExpect(jsonPath("$.data.amountOwedToYou").value(3500.00))
                .andExpect(jsonPath("$.data.amountYouOwe").value(0.00))
                .andExpect(jsonPath("$.data.recentExpenses[0].description").value("Plantation Villa Stay"))
                .andExpect(jsonPath("$.data.categorySpending[0].category").value("ACCOMMODATION"));

        // Suggested transfer shows Elena -> Aarav ₹3500
        mockMvc.perform(get("/api/v1/settlements/suggested")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + elena.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].fromUserId").value(elena.id().toString()))
                .andExpect(jsonPath("$.data[0].toUserId").value(aarav.id().toString()))
                .andExpect(jsonPath("$.data[0].amount").value(3500.00));

        // Elena records a partial settlement (₹1500) then completes it
        MvcResult settleRes = mockMvc.perform(post("/api/v1/settlements")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + elena.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "groupId": "%s",
                                  "paidById": "%s",
                                  "paidToId": "%s",
                                  "amount": 1500.00,
                                  "completeImmediately": false
                                }
                                """.formatted(groupId, elena.id(), aarav.id())))
                .andExpect(status().isCreated())
                .andReturn();

        UUID settlementId = UUID.fromString(
                objectMapper.readTree(settleRes.getResponse().getContentAsString())
                        .path("data").path("id").asString()
        );

        mockMvc.perform(patch("/api/v1/settlements/{id}/complete", settlementId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        // Updated dashboard shows ₹2000 remaining owed to Aarav
        mockMvc.perform(get("/api/v1/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aarav.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.amountOwedToYou").value(2000.00));

        // Visible expenses endpoint returns the persisted expense
        MvcResult expensesRes = mockMvc.perform(get("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + elena.token()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(expensesRes.getResponse().getContentAsString()).contains("Plantation Villa Stay");
    }
}
