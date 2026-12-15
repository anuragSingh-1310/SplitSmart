package com.splitsmart.api.dto;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.SplitType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ExpenseResponse(
        UUID id,
        String description,
        BigDecimal amount,
        ExpenseCategory category,
        UUID paidById,
        String paidByName,
        UUID groupId,
        String groupName,
        SplitType splitType,
        LocalDate expenseDate,
        Instant createdAt,
        List<ExpenseSplitResponse> splits
) {
}
