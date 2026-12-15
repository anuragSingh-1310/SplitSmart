package com.splitsmart.api.dto;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String fullName,
        String email,
        String defaultCurrency,
        Instant createdAt,
        Instant updatedAt
) {
}
