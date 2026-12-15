package com.splitsmart.api.dto;

import com.splitsmart.api.domain.GroupCategory;
import java.time.Instant;
import java.util.UUID;

public record GroupResponse(
        UUID id,
        String name,
        String description,
        GroupCategory category,
        UUID createdById,
        String createdByName,
        Instant createdAt
) {
}
