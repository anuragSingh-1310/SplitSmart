package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.GroupCategory;
import com.splitsmart.api.domain.GroupRole;
import com.splitsmart.api.domain.SettlementStatus;
import com.splitsmart.api.domain.SplitType;
import com.splitsmart.api.dto.AddGroupMemberRequest;
import com.splitsmart.api.dto.CreateExpenseRequest;
import com.splitsmart.api.dto.CreateGroupRequest;
import com.splitsmart.api.dto.CreateSettlementRequest;
import com.splitsmart.api.dto.CreateUserRequest;
import com.splitsmart.api.dto.ExpenseResponse;
import com.splitsmart.api.dto.ExpenseSplitRequest;
import com.splitsmart.api.dto.GroupBalanceResponse;
import com.splitsmart.api.dto.GroupMemberResponse;
import com.splitsmart.api.dto.GroupResponse;
import com.splitsmart.api.dto.SettlementResponse;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.exception.BusinessRuleException;
import com.splitsmart.api.exception.DuplicateResourceException;
import com.splitsmart.api.repository.UserRepository;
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
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class DomainPersistenceIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private GroupService groupService;

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private SettlementService settlementService;

    private UserResponse createTestUser(String name, String emailPrefix) {
        String email = emailPrefix + "-" + UUID.randomUUID() + "@splitsmart.test";
        return userService.createUser(new CreateUserRequest(name, email, "StrongPass123", "USD"));
    }

    @Test
    void userPersistenceAndDuplicateEmailPrevention() {
        UserResponse created = createTestUser("Aarav Mehta", "aarav");
        assertThat(created.id()).isNotNull();
        assertThat(created.createdAt()).isNotNull();
        assertThat(created.updatedAt()).isNotNull();

        var persisted = userRepository.findById(created.id()).orElseThrow();
        assertThat(persisted.getPassword()).isNotEqualTo("StrongPass123");

        assertThatThrownBy(() -> userService.createUser(
                new CreateUserRequest("Duplicate", created.email().toUpperCase(), "StrongPass123", "USD")
        )).isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void groupCreationAutoAssignsOwnerAndPreventsDuplicateMembership() {
        UserResponse owner = createTestUser("Elena Vance", "elena");
        UserResponse member = createTestUser("Marcus Chen", "marcus");

        GroupResponse group = groupService.createGroup(new CreateGroupRequest(
                "Kyoto Autumn Escape",
                "Rail passes and stays",
                GroupCategory.TRIP,
                owner.id()
        ));

        List<GroupMemberResponse> initialMembers = groupService.getGroupMembers(group.id());
        assertThat(initialMembers).hasSize(1);
        assertThat(initialMembers.getFirst().userId()).isEqualTo(owner.id());
        assertThat(initialMembers.getFirst().role()).isEqualTo(GroupRole.OWNER);

        GroupMemberResponse added = groupService.addMember(
                group.id(),
                new AddGroupMemberRequest(member.id(), GroupRole.MEMBER)
        );
        assertThat(added.role()).isEqualTo(GroupRole.MEMBER);

        // Duplicate membership check
        assertThatThrownBy(() -> groupService.addMember(
                group.id(),
                new AddGroupMemberRequest(member.id(), GroupRole.ADMIN)
        )).isInstanceOf(DuplicateResourceException.class);

        assertThat(groupService.getGroupsForUser(member.id()))
                .extracting(GroupResponse::id)
                .contains(group.id());
    }

    @Test
    void expensePersistenceAndSplitValidationRules() {
        UserResponse alice = createTestUser("Alice", "alice");
        UserResponse bob = createTestUser("Bob", "bob");
        UserResponse outsider = createTestUser("Outsider", "outsider");

        GroupResponse group = groupService.createGroup(new CreateGroupRequest(
                "Team Offsite",
                "Work lunch",
                GroupCategory.WORK,
                alice.id()
        ));
        groupService.addMember(group.id(), new AddGroupMemberRequest(bob.id(), GroupRole.MEMBER));

        // 1. Splits do not match total -> rejected
        assertThatThrownBy(() -> expenseService.createExpense(new CreateExpenseRequest(
                "Lunch",
                new BigDecimal("100.00"),
                ExpenseCategory.FOOD_DINING,
                alice.id(),
                group.id(),
                SplitType.CUSTOM_AMOUNT,
                LocalDate.of(2026, 12, 10),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("40.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("50.00"))
                )
        ))).isInstanceOf(BusinessRuleException.class);

        // 2. Outsider payer -> rejected
        assertThatThrownBy(() -> expenseService.createExpense(new CreateExpenseRequest(
                "Lunch",
                new BigDecimal("100.00"),
                ExpenseCategory.FOOD_DINING,
                outsider.id(),
                group.id(),
                SplitType.EQUAL,
                LocalDate.of(2026, 12, 10),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("50.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("50.00"))
                )
        ))).isInstanceOf(BusinessRuleException.class);

        // 3. Outsider participant -> rejected
        assertThatThrownBy(() -> expenseService.createExpense(new CreateExpenseRequest(
                "Lunch",
                new BigDecimal("100.00"),
                ExpenseCategory.FOOD_DINING,
                alice.id(),
                group.id(),
                SplitType.EQUAL,
                LocalDate.of(2026, 12, 10),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("50.00")),
                        new ExpenseSplitRequest(outsider.id(), new BigDecimal("50.00"))
                )
        ))).isInstanceOf(BusinessRuleException.class);

        // 4. Valid split -> persisted
        ExpenseResponse saved = expenseService.createExpense(new CreateExpenseRequest(
                "Team Lunch",
                new BigDecimal("100.00"),
                ExpenseCategory.OFFICE_CLIENT,
                alice.id(),
                group.id(),
                SplitType.EQUAL,
                LocalDate.of(2026, 12, 10),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("50.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("50.00"))
                )
        ));

        assertThat(saved.id()).isNotNull();
        assertThat(saved.splits()).hasSize(2);
        assertThat(expenseService.getGroupExpenses(group.id())).hasSize(1);
        assertThat(expenseService.getExpensesPaidByUser(alice.id())).hasSize(1);
    }

    @Test
    void settlementPersistenceAndOutstandingAmountRule() {
        UserResponse alice = createTestUser("Alice S", "alices");
        UserResponse bob = createTestUser("Bob S", "bobs");

        GroupResponse group = groupService.createGroup(new CreateGroupRequest(
                "Mercer Apt 4B",
                "Utilities",
                GroupCategory.HOME,
                alice.id()
        ));
        groupService.addMember(group.id(), new AddGroupMemberRequest(bob.id(), GroupRole.MEMBER));

        expenseService.createExpense(new CreateExpenseRequest(
                "Fiber Internet",
                new BigDecimal("120.00"),
                ExpenseCategory.UTILITIES_RENT,
                alice.id(),
                group.id(),
                SplitType.EQUAL,
                LocalDate.of(2026, 12, 11),
                List.of(
                        new ExpenseSplitRequest(alice.id(), new BigDecimal("60.00")),
                        new ExpenseSplitRequest(bob.id(), new BigDecimal("60.00"))
                )
        ));

        // Exceeds $60.00 owed -> rejected
        assertThatThrownBy(() -> settlementService.createSettlement(new CreateSettlementRequest(
                group.id(),
                bob.id(),
                alice.id(),
                new BigDecimal("65.00"),
                false
        ))).isInstanceOf(BusinessRuleException.class);

        // Partial pending settlement of $40.00 -> accepted
        SettlementResponse pending = settlementService.createSettlement(new CreateSettlementRequest(
                group.id(),
                bob.id(),
                alice.id(),
                new BigDecimal("40.00"),
                false
        ));
        assertThat(pending.status()).isEqualTo(SettlementStatus.PENDING);

        // Completing settlement updates status & settledAt and lowers outstanding balance to $20.00
        SettlementResponse completed = settlementService.completeSettlement(pending.id());
        assertThat(completed.status()).isEqualTo(SettlementStatus.COMPLETED);
        assertThat(completed.settledAt()).isNotNull();

        List<GroupBalanceResponse> balances = settlementService.getGroupBalances(group.id());
        assertThat(balances)
                .anySatisfy(b -> {
                    assertThat(b.userId()).isEqualTo(bob.id());
                    assertThat(b.netBalance()).isEqualByComparingTo("-20.00");
                })
                .anySatisfy(b -> {
                    assertThat(b.userId()).isEqualTo(alice.id());
                    assertThat(b.netBalance()).isEqualByComparingTo("20.00");
                });

        // Remaining $20.00 can be settled; $25.00 cannot
        assertThatThrownBy(() -> settlementService.createSettlement(new CreateSettlementRequest(
                group.id(),
                bob.id(),
                alice.id(),
                new BigDecimal("25.00"),
                true
        ))).isInstanceOf(BusinessRuleException.class);

        assertThat(settlementService.getSettlementsForUser(bob.id())).hasSize(1);
    }

    @Test
    void restControllersValidateInputsAndReturnMeaningfulStatusCodes() {
        RestClient client = RestClient.create("http://localhost:" + port);

        ResponseEntity<String> res = client.post()
                .uri("/api/v1/auth/register")
                .header("Content-Type", "application/json")
                .body("""
                        {"fullName":"Rest User","email":"rest-%s@splitsmart.test","password":"Password123"}
                        """.formatted(UUID.randomUUID()))
                .retrieve()
                .toEntity(String.class);
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        // Invalid DTO triggers 400 BAD_REQUEST from GlobalExceptionHandler
        assertThatThrownBy(() -> client.post()
                .uri("/api/v1/auth/register")
                .header("Content-Type", "application/json")
                .body("{\"fullName\":\"\",\"email\":\"bad\",\"password\":\"123\"}")
                .retrieve()
                .toEntity(String.class))
                .isInstanceOf(HttpClientErrorException.BadRequest.class);
    }
}
