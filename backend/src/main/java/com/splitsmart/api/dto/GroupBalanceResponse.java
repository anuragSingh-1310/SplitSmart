package com.splitsmart.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record GroupBalanceResponse(
        UUID userId,
        String fullName,
        BigDecimal netBalance
) {
}
