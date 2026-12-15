package com.splitsmart.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record ExpenseSplitResponse(
        UUID id,
        UUID userId,
        String userName,
        BigDecimal owedAmount
) {
}
