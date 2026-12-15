package com.splitsmart.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.GroupCategory;
import com.splitsmart.api.domain.GroupRole;
import com.splitsmart.api.domain.SplitType;
import com.splitsmart.api.dto.AddGroupMemberRequest;
import com.splitsmart.api.dto.CreateExpenseRequest;
import com.splitsmart.api.dto.CreateGroupRequest;
import com.splitsmart.api.dto.CreateSettlementRequest;
import com.splitsmart.api.dto.CreateUserRequest;
import com.splitsmart.api.dto.ExpenseResponse;
import com.splitsmart.api.dto.ExpenseSplitRequest;
import com.splitsmart.api.dto.GroupResponse;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.service.DashboardService;
import com.splitsmart.api.service.ExpenseService;
import com.splitsmart.api.service.GroupService;
import com.splitsmart.api.service.SettlementService;
import com.splitsmart.api.service.UserService;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

/**
 * Verifies real PostgreSQL compatibility (not H2): Flyway V1 & V2 migrations,
 * Hibernate ddl-auto=validate, UUID & NUMERIC(12,2) persistence, DB constraints,
 * and data persistence across a backend restart.
 */
class PostgresCompatibilityIntegrationTest {

    @Test
    void realPostgresMigrationsConstraintsAndPersistenceAcrossRestart() throws Exception {
        try (EmbeddedPostgres pg = EmbeddedPostgres.builder().start()) {
            String jdbcUrl = pg.getJdbcUrl("postgres", "postgres");

            UUID aliceId;
            UUID groupId;
            UUID expenseId;

            // Boot #1 — Flyway V1 & V2 run + Hibernate ddl-auto=validate against real PostgreSQL
            try (ConfigurableApplicationContext ctx1 = bootPostgresContext(jdbcUrl)) {
                UserService userService = ctx1.getBean(UserService.class);
                GroupService groupService = ctx1.getBean(GroupService.class);
                ExpenseService expenseService = ctx1.getBean(ExpenseService.class);
                SettlementService settlementService = ctx1.getBean(SettlementService.class);

                UserResponse alice = userService.createUser(new CreateUserRequest(
                        "Alice PG", "alice-pg@splitsmart.in", "StrongPass123", null
                ));
                UserResponse bob = userService.createUser(new CreateUserRequest(
                        "Bob PG", "bob-pg@splitsmart.in", "StrongPass123", null
                ));
                aliceId = alice.id();
                assertThat(alice.defaultCurrency()).isEqualTo("INR");

                GroupResponse group = groupService.createGroup(new CreateGroupRequest(
                        "PG Compatibility Trip",
                        "Real Postgres test",
                        GroupCategory.TRIP,
                        alice.id()
                ));
                groupId = group.id();
                groupService.addMember(groupId, new AddGroupMemberRequest(bob.id(), GroupRole.MEMBER));

                ExpenseResponse expense = expenseService.createExpense(new CreateExpenseRequest(
                        "Konkan Rail & Stay",
                        new BigDecimal("1234.57"),
                        ExpenseCategory.ACCOMMODATION,
                        alice.id(),
                        groupId,
                        SplitType.CUSTOM_AMOUNT,
                        LocalDate.of(2026, 12, 15),
                        List.of(
                                new ExpenseSplitRequest(alice.id(), new BigDecimal("600.00")),
                                new ExpenseSplitRequest(bob.id(), new BigDecimal("634.57"))
                        )
                ));
                expenseId = expense.id();

                settlementService.createSettlement(new CreateSettlementRequest(
                        groupId, bob.id(), alice.id(), new BigDecimal("200.00"), true
                ));

                // Verify Flyway migrations and PostgreSQL native constraints directly via JDBC
                try (Connection conn = pg.getPostgresDatabase().getConnection();
                     Statement stmt = conn.createStatement()) {
                    ResultSet rs = stmt.executeQuery(
                            "SELECT version FROM flyway_schema_history WHERE success = true ORDER BY installed_rank"
                    );
                    List<String> versions = new java.util.ArrayList<>();
                    while (rs.next()) {
                        versions.add(rs.getString("version"));
                    }
                    assertThat(versions).containsExactly("1", "2");

                    // Verify CHECK constraint amount > 0 rejects 0 at PostgreSQL engine level
                    assertThatThrownBy(() -> stmt.executeUpdate(
                            "INSERT INTO expenses (id, description, amount, category, paid_by_id, group_id, split_type, expense_date, created_at) "
                                    + "VALUES (gen_random_uuid(), 'Zero', 0.00, 'OTHER', '" + aliceId + "', '" + groupId
                                    + "', 'EQUAL', '2026-12-15', now())"
                    )).isInstanceOf(SQLException.class);

                    // Verify UNIQUE constraint uk_users_email at PostgreSQL engine level
                    assertThatThrownBy(() -> stmt.executeUpdate(
                            "INSERT INTO users (id, full_name, email, password, default_currency, created_at, updated_at) "
                                    + "VALUES (gen_random_uuid(), 'Dup', 'alice-pg@splitsmart.in', 'x', 'INR', now(), now())"
                    )).isInstanceOf(SQLException.class);
                }
            }

            // Boot #2 — Restart fresh Spring context against same PostgreSQL instance
            try (ConfigurableApplicationContext ctx2 = bootPostgresContext(jdbcUrl)) {
                GroupService groupService = ctx2.getBean(GroupService.class);
                ExpenseService expenseService = ctx2.getBean(ExpenseService.class);
                DashboardService dashboardService = ctx2.getBean(DashboardService.class);

                GroupResponse persistedGroup = groupService.getGroupById(groupId);
                assertThat(persistedGroup.name()).isEqualTo("PG Compatibility Trip");

                List<ExpenseResponse> expenses = expenseService.getGroupExpenses(groupId);
                assertThat(expenses).hasSize(1);
                assertThat(expenses.getFirst().id()).isEqualTo(expenseId);
                assertThat(expenses.getFirst().amount()).isEqualByComparingTo("1234.57");

                var dashboard = dashboardService.getDashboard(aliceId);
                assertThat(dashboard.totalExpenses()).isEqualByComparingTo("1234.57");
                // 634.57 owed - 200.00 completed settlement = 434.57 remaining
                assertThat(dashboard.amountOwedToYou()).isEqualByComparingTo("434.57");
            }
        }
    }

    private ConfigurableApplicationContext bootPostgresContext(String jdbcUrl) {
        return new SpringApplicationBuilder(SplitsmartApiApplication.class)
                .web(WebApplicationType.NONE)
                .profiles("dev")
                .run(
                        "--spring.datasource.url=" + jdbcUrl,
                        "--spring.datasource.username=postgres",
                        "--spring.datasource.password=postgres",
                        "--spring.datasource.driver-class-name=org.postgresql.Driver",
                        "--spring.jpa.hibernate.ddl-auto=validate",
                        "--spring.flyway.enabled=true",
                        "--app.jwt.secret=postgres-compatibility-audit-secret-key-32-bytes"
                );
    }
}
