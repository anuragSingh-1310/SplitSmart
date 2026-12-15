package com.splitsmart.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record CreateSettlementRequest(
        @NotNull(message = "Group ID is required")
        UUID groupId,

        @NotNull(message = "Payer user ID is required")
        UUID paidById,

        @NotNull(message = "Recipient user ID is required")
        UUID paidToId,

        @NotNull(message = "Settlement amount is required")
        @DecimalMin(value = "0.01", message = "Settlement amount must be positive")
        BigDecimal amount,

        boolean completeImmediately
) {
}
