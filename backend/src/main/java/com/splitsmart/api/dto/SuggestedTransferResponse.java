package com.splitsmart.api.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record SuggestedTransferResponse(
        UUID groupId,
        String groupName,
        UUID fromUserId,
        String fromUserName,
        UUID toUserId,
        String toUserName,
        BigDecimal amount
) {
}
