package com.splitsmart.api.dto;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.GroupCategory;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record DashboardResponse(
        BigDecimal totalExpenses,
        BigDecimal amountYouOwe,
        BigDecimal amountOwedToYou,
        BigDecimal netPosition,
        int totalExpensesCount,
        List<ExpenseResponse> recentExpenses,
        List<ActiveGroupSummary> activeGroups,
        List<MonthlySpendingPoint> monthlySpending,
        List<CategorySpendingPoint> categorySpending
) {
    public record ActiveGroupSummary(
            UUID id,
            String name,
            GroupCategory category,
            int memberCount,
            BigDecimal totalSpent,
            BigDecimal yourNetBalance
    ) {
    }

    public record MonthlySpendingPoint(
            String month,
            BigDecimal shared,
            BigDecimal personal
    ) {
    }

    public record CategorySpendingPoint(
            ExpenseCategory category,
            BigDecimal amount
    ) {
    }
}
