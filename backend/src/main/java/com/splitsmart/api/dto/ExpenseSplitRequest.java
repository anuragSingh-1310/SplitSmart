package com.splitsmart.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record ExpenseSplitRequest(
        @NotNull(message = "Participant user ID is required")
        UUID userId,

        @NotNull(message = "Owed amount is required")
        @DecimalMin(value = "0.00", message = "Owed amount cannot be negative")
        BigDecimal owedAmount
) {
}
