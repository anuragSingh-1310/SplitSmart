package com.splitsmart.api.dto;

import com.splitsmart.api.domain.GroupRole;
import jakarta.validation.constraints.Email;
import java.util.UUID;

public record AddGroupMemberRequest(
        UUID userId,

        @Email(message = "Email must be valid")
        String email,

        GroupRole role
) {
    public AddGroupMemberRequest(UUID userId, GroupRole role) {
        this(userId, null, role);
    }
}
