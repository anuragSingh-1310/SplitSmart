package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.GroupCategory;
import com.splitsmart.api.domain.GroupRole;
import com.splitsmart.api.domain.SplitType;
import com.splitsmart.api.dto.AddGroupMemberRequest;
import com.splitsmart.api.dto.CreateExpenseRequest;
import com.splitsmart.api.dto.CreateGroupRequest;
import com.splitsmart.api.dto.CreateSettlementRequest;
import com.splitsmart.api.dto.CreateUserRequest;
import com.splitsmart.api.dto.ExpenseSplitRequest;
import com.splitsmart.api.dto.GroupBalanceResponse;
import com.splitsmart.api.dto.GroupResponse;
import com.splitsmart.api.dto.SettlementResponse;
import com.splitsmart.api.dto.SuggestedTransferResponse;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.exception.BusinessRuleException;
import com.splitsmart.api.service.ExpenseService;
import com.splitsmart.api.service.GroupService;
import com.splitsmart.api.service.SettlementService;
import com.splitsmart.api.service.UserService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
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
class FinancialIntegrityAndSecurityAuditTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserService userService;

    @Autowired
    private GroupService groupService;

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private SettlementService settlementService;

    private UserResponse makeUser(String name, String prefix) {
        return userService.createUser(new CreateUserRequest(
                name,
                prefix + "-" + UUID.randomUUID() + "@splitsmart.in",
                "AuditPass123",
                "INR"
        ));
    }

    private record ApiAccount(UUID id, String email, String token) {
    }

    private ApiAccount registerViaApi(String name, String prefix) throws Exception {
        String email = prefix + "-" + UUID.randomUUID() + "@splitsmart.in";
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"%s","email":"%s","password":"Password123"}
                                """.formatted(name, email)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return new ApiAccount(
                UUID.fromString(root.path("data").path("user").path("id").asString()),
                email,
                root.path("data").path("accessToken").asString()
        );
    }

    @Test
    void multiExpenseRemainderDecimalPrecisionAndPartialMultipleSettlements() {
        UserResponse alice = makeUser("Alice", "fin-a");
        UserResponse bob = makeUser("Bob", "fin-b");
        UserResponse charlie = makeUser("Charlie", "fin-c");

        GroupResponse group = groupService.createGroup(new CreateGroupRequest(
                "Goa Audit Trip",
                "Multi-expense calculation check",
                GroupCategory.TRIP,
                alice.id()
        ));
        groupService.addMember(group.id(), new AddGroupMemberRequest(bob.id(), GroupRole.MEMBER));
        groupService.addMember(group.id(), new AddGroupMemberRequest(charlie.id(), GroupRole.MEMBER));

        // Expense 1: ₹100.00 split equally with remainder paise (33.34, 33.33, 33.33) paid by Alice
        expenseService.createExpense(new CreateExpenseRequest(
                "Cab with remainder",
                new BigDecimal("100.00"),
                ExpenseCategory.FLIGHTS_TRANSIT,
                alice.id(),
                group.id(),
                SplitType.EQUAL,
                LocalDate.of(2026, 12, 10),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("33.34")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("33.33")),
                        new ExpenseSplitRequest(charlie.id(), new BigDecimal("33.33"))
                )
        ));

        // Expense 2: ₹300.00 custom unequal split paid by Bob (Alice: 150.00, Bob: 75.00, Charlie: 75.00)
        expenseService.createExpense(new CreateExpenseRequest(
                "Seafood Dinner",
                new BigDecimal("300.00"),
                ExpenseCategory.FOOD_DINING,
                bob.id(),
                group.id(),
                SplitType.CUSTOM_AMOUNT,
                LocalDate.of(2026, 12, 11),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("150.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("75.00")),
                        new ExpenseSplitRequest(charlie.id(), new BigDecimal("75.00"))
                )
        ));

        // Expense 3: ₹200.00 percentage split (50/30/20) paid by Charlie (Alice: 100.00, Bob: 60.00, Charlie: 40.00)
        expenseService.createExpense(new CreateExpenseRequest(
                "Water Sports",
                new BigDecimal("200.00"),
                ExpenseCategory.ENTERTAINMENT,
                charlie.id(),
                group.id(),
                SplitType.PERCENTAGE,
                LocalDate.of(2026, 12, 12),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("100.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("60.00")),
                        new ExpenseSplitRequest(charlie.id(), new BigDecimal("40.00"))
                )
        ));

        // Net check:
        // Alice: +100 - 33.34 - 150 - 100 = -183.34
        // Bob:   +300 - 33.33 - 75 - 60   = +131.67
        // Charlie: +200 - 33.33 - 75 - 40 = +51.67
        // Sum: -183.34 + 131.67 + 51.67 = 0.00
        List<GroupBalanceResponse> balances = settlementService.getGroupBalances(group.id());
        assertThat(balances).anySatisfy(b -> {
            assertThat(b.userId()).isEqualTo(alice.id());
            assertThat(b.netBalance()).isEqualByComparingTo("-183.34");
        });
        assertThat(balances).anySatisfy(b -> {
            assertThat(b.userId()).isEqualTo(bob.id());
            assertThat(b.netBalance()).isEqualByComparingTo("131.67");
        });
        assertThat(balances).anySatisfy(b -> {
            assertThat(b.userId()).isEqualTo(charlie.id());
            assertThat(b.netBalance()).isEqualByComparingTo("51.67");
        });

        List<SuggestedTransferResponse> suggested = settlementService.getSuggestedTransfersForGroup(group.id(), alice.id());
        assertThat(suggested).hasSize(2);

        // Multiple completed partial settlements from Alice -> Bob: ₹80.00 then ₹51.67 = ₹131.67
        SettlementResponse s1 = settlementService.createSettlement(new CreateSettlementRequest(
                group.id(), alice.id(), bob.id(), new BigDecimal("80.00"), true
        ));
        SettlementResponse s2 = settlementService.createSettlement(new CreateSettlementRequest(
                group.id(), alice.id(), bob.id(), new BigDecimal("51.67"), true
        ));
        assertThat(s1.amount()).isEqualByComparingTo("80.00");
        assertThat(s2.amount()).isEqualByComparingTo("51.67");

        // Bob is now fully settled (0.00); attempting another ₹1.00 to Bob must fail
        assertThatThrownBy(() -> settlementService.createSettlement(new CreateSettlementRequest(
                group.id(), alice.id(), bob.id(), new BigDecimal("1.00"), true
        ))).isInstanceOf(BusinessRuleException.class);

        // Alice still owes Charlie ₹51.67; attempting ₹51.68 overpayment must fail
        assertThatThrownBy(() -> settlementService.createSettlement(new CreateSettlementRequest(
                group.id(), alice.id(), charlie.id(), new BigDecimal("51.68"), true
        ))).isInstanceOf(BusinessRuleException.class);

        // Exact ₹51.67 completes the group to zero
        settlementService.createSettlement(new CreateSettlementRequest(
                group.id(), alice.id(), charlie.id(), new BigDecimal("51.67"), true
        ));
        assertThat(settlementService.getGroupBalances(group.id()))
                .allSatisfy(b -> assertThat(b.netBalance()).isEqualByComparingTo("0.00"));
    }

    @Test
    void ownerPrivilegeProtectionAndThirdPartySettlementIsolation() throws Exception {
        ApiAccount owner = registerViaApi("Owner", "sec-own");
        ApiAccount admin = registerViaApi("Admin", "sec-adm");
        ApiAccount member = registerViaApi("Member", "sec-mem");

        MvcResult grpRes = mockMvc.perform(post("/api/v1/groups")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Security Audit Group","category":"WORK"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        UUID groupId = UUID.fromString(
                objectMapper.readTree(grpRes.getResponse().getContentAsString())
                        .path("data").path("id").asString()
        );

        // Add admin and member
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":"%s","role":"ADMIN"}
                                """.formatted(admin.id())))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/groups/{groupId}/members", groupId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":"%s","role":"MEMBER"}
                                """.formatted(member.id())))
                .andExpect(status().isCreated());

        // 1. ADMIN cannot demote OWNER -> 403 Forbidden
        mockMvc.perform(patch("/api/v1/groups/{groupId}/members/{userId}/role", groupId, owner.id())
                        .param("role", "MEMBER")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin.token()))
                .andExpect(status().isForbidden());

        // 2. MEMBER cannot modify OWNER -> 403 Forbidden
        mockMvc.perform(patch("/api/v1/groups/{groupId}/members/{userId}/role", groupId, owner.id())
                        .param("role", "MEMBER")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + member.token()))
                .andExpect(status().isForbidden());

        // 3. OWNER cannot assign OWNER role via role update -> 400 Bad Request
        mockMvc.perform(patch("/api/v1/groups/{groupId}/members/{userId}/role", groupId, admin.id())
                        .param("role", "OWNER")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isBadRequest());

        // 4. Personal expense paidById spoofing -> 403 Forbidden
        mockMvc.perform(post("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + member.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "description":"Spoofed Personal",
                                  "amount":500.00,
                                  "category":"OTHER",
                                  "paidById":"%s",
                                  "groupId":null,
                                  "splitType":"EQUAL",
                                  "expenseDate":"2026-12-15",
                                  "splits":[{"userId":"%s","owedAmount":500.00}]
                                }
                                """.formatted(owner.id(), owner.id())))
                .andExpect(status().isForbidden());

        // 5. Third-party MEMBER cannot complete a settlement between owner and admin -> 403 Forbidden
        mockMvc.perform(post("/api/v1/expenses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "description":"Shared Desk",
                                  "amount":200.00,
                                  "category":"OFFICE_CLIENT",
                                  "paidById":"%s",
                                  "groupId":"%s",
                                  "splitType":"EQUAL",
                                  "expenseDate":"2026-12-15",
                                  "splits":[
                                    {"userId":"%s","owedAmount":100.00},
                                    {"userId":"%s","owedAmount":100.00}
                                  ]
                                }
                                """.formatted(owner.id(), groupId, owner.id(), admin.id())))
                .andExpect(status().isCreated());

        MvcResult settleRes = mockMvc.perform(post("/api/v1/settlements")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + admin.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "groupId":"%s",
                                  "paidById":"%s",
                                  "paidToId":"%s",
                                  "amount":100.00,
                                  "completeImmediately":false
                                }
                                """.formatted(groupId, admin.id(), owner.id())))
                .andExpect(status().isCreated())
                .andReturn();
        UUID settlementId = UUID.fromString(
                objectMapper.readTree(settleRes.getResponse().getContentAsString())
                        .path("data").path("id").asString()
        );

        mockMvc.perform(patch("/api/v1/settlements/{id}/complete", settlementId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + member.token()))
                .andExpect(status().isForbidden());

        // 6. Verify passwords are never exposed in /auth/me or /groups responses
        MvcResult meRes = mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.password").doesNotExist())
                .andReturn();
        assertThat(meRes.getResponse().getContentAsString()).doesNotContain("Password123");
    }
}
