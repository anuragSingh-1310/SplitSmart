package com.splitsmart.api.dto;

import com.splitsmart.api.domain.GroupRole;
import java.time.Instant;
import java.util.UUID;

public record GroupMemberResponse(
        UUID id,
        UUID groupId,
        UUID userId,
        String fullName,
        String email,
        GroupRole role,
        Instant joinedAt
) {
}
