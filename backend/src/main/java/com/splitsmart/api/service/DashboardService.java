package com.splitsmart.api.service;

import com.splitsmart.api.domain.Expense;
import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.ExpenseGroup;
import com.splitsmart.api.dto.DashboardResponse;
import com.splitsmart.api.dto.DashboardResponse.ActiveGroupSummary;
import com.splitsmart.api.dto.DashboardResponse.CategorySpendingPoint;
import com.splitsmart.api.dto.DashboardResponse.MonthlySpendingPoint;
import com.splitsmart.api.dto.ExpenseResponse;
import com.splitsmart.api.repository.ExpenseGroupRepository;
import com.splitsmart.api.repository.ExpenseRepository;
import com.splitsmart.api.repository.GroupMemberRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Computes authenticated user dashboard analytics strictly from persisted PostgreSQL records.
 */
@Service
public class DashboardService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH);

    private final ExpenseRepository expenseRepository;
    private final ExpenseGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final ExpenseService expenseService;
    private final SettlementService settlementService;

    public DashboardService(
            ExpenseRepository expenseRepository,
            ExpenseGroupRepository groupRepository,
            GroupMemberRepository memberRepository,
            ExpenseService expenseService,
            SettlementService settlementService
    ) {
        this.expenseRepository = expenseRepository;
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.expenseService = expenseService;
        this.settlementService = settlementService;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(UUID userId) {
        List<Expense> visibleExpenses = expenseRepository.findVisibleExpensesForUser(userId);
        List<ExpenseResponse> visibleExpenseDtos = expenseService.getVisibleExpensesForUser(userId);
        List<ExpenseGroup> userGroups = groupRepository.findGroupsByUserId(userId);

        BigDecimal totalExpenses = ZERO;
        Map<YearMonth, BigDecimal> sharedByMonth = new TreeMap<>();
        Map<YearMonth, BigDecimal> personalByMonth = new TreeMap<>();
        Map<ExpenseCategory, BigDecimal> byCategory = new EnumMap<>(ExpenseCategory.class);
        Map<UUID, BigDecimal> groupSpentTotals = new java.util.HashMap<>();

        for (Expense expense : visibleExpenses) {
            BigDecimal amt = expense.getAmount().setScale(2, RoundingMode.HALF_UP);
            totalExpenses = totalExpenses.add(amt);

            YearMonth ym = YearMonth.from(expense.getExpenseDate());
            if (expense.getGroup() != null) {
                sharedByMonth.merge(ym, amt, BigDecimal::add);
                groupSpentTotals.merge(expense.getGroup().getId(), amt, BigDecimal::add);
            } else {
                personalByMonth.merge(ym, amt, BigDecimal::add);
            }

            byCategory.merge(expense.getCategory(), amt, BigDecimal::add);
        }

        BigDecimal amountYouOwe = ZERO;
        BigDecimal amountOwedToYou = ZERO;
        List<ActiveGroupSummary> activeGroups = new java.util.ArrayList<>();

        for (ExpenseGroup group : userGroups) {
            Map<UUID, BigDecimal> netMap = settlementService.computeNetBalancesMap(group.getId(), false);
            BigDecimal userNet = netMap.getOrDefault(userId, ZERO).setScale(2, RoundingMode.HALF_UP);
            if (userNet.compareTo(ZERO) < 0) {
                amountYouOwe = amountYouOwe.add(userNet.abs());
            } else if (userNet.compareTo(ZERO) > 0) {
                amountOwedToYou = amountOwedToYou.add(userNet);
            }

            int memberCount = memberRepository.findByGroupIdWithUser(group.getId()).size();
            activeGroups.add(new ActiveGroupSummary(
                    group.getId(),
                    group.getName(),
                    group.getCategory(),
                    memberCount,
                    groupSpentTotals.getOrDefault(group.getId(), ZERO).setScale(2, RoundingMode.HALF_UP),
                    userNet
            ));
        }

        BigDecimal netPosition = amountOwedToYou.subtract(amountYouOwe).setScale(2, RoundingMode.HALF_UP);

        Map<YearMonth, MonthlySpendingPoint> monthMap = new TreeMap<>();
        for (YearMonth ym : sharedByMonth.keySet()) {
            monthMap.put(ym, new MonthlySpendingPoint(
                    ym.format(MONTH_LABEL),
                    sharedByMonth.getOrDefault(ym, ZERO).setScale(2, RoundingMode.HALF_UP),
                    personalByMonth.getOrDefault(ym, ZERO).setScale(2, RoundingMode.HALF_UP)
            ));
        }
        for (YearMonth ym : personalByMonth.keySet()) {
            monthMap.putIfAbsent(ym, new MonthlySpendingPoint(
                    ym.format(MONTH_LABEL),
                    sharedByMonth.getOrDefault(ym, ZERO).setScale(2, RoundingMode.HALF_UP),
                    personalByMonth.getOrDefault(ym, ZERO).setScale(2, RoundingMode.HALF_UP)
            ));
        }

        List<CategorySpendingPoint> categoryPoints = byCategory.entrySet().stream()
                .map(e -> new CategorySpendingPoint(e.getKey(), e.getValue().setScale(2, RoundingMode.HALF_UP)))
                .sorted(Comparator.comparing(CategorySpendingPoint::amount).reversed())
                .toList();

        List<ExpenseResponse> recentExpenses = visibleExpenseDtos.stream().limit(5).toList();

        return new DashboardResponse(
                totalExpenses,
                amountYouOwe,
                amountOwedToYou,
                netPosition,
                visibleExpenses.size(),
                recentExpenses,
                activeGroups,
                List.copyOf(monthMap.values()),
                categoryPoints
        );
    }
}
