package com.splitsmart.api.dto;

import com.splitsmart.api.domain.ExpenseCategory;
import com.splitsmart.api.domain.SplitType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record CreateExpenseRequest(
        @NotBlank(message = "Description is required")
        @Size(max = 200, message = "Description must not exceed 200 characters")
        String description,

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Expense amount must be positive")
        BigDecimal amount,

        @NotNull(message = "Expense category is required")
        ExpenseCategory category,

        @NotNull(message = "Payer user ID is required")
        UUID paidById,

        UUID groupId,

        @NotNull(message = "Split type is required")
        SplitType splitType,

        @NotNull(message = "Expense date is required")
        LocalDate expenseDate,

        @NotEmpty(message = "At least one expense split is required")
        @Valid
        List<ExpenseSplitRequest> splits
) {
}
