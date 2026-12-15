package com.splitsmart.api.dto;

import com.splitsmart.api.domain.SettlementStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record SettlementResponse(
        UUID id,
        UUID groupId,
        String groupName,
        UUID paidById,
        String paidByName,
        UUID paidToId,
        String paidToName,
        BigDecimal amount,
        SettlementStatus status,
        Instant settledAt,
        Instant createdAt
) {
}
