package com.splitsmart.api.dto;

import com.splitsmart.api.domain.GroupCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreateGroupRequest(
        @NotBlank(message = "Group name is required")
        @Size(min = 2, max = 140, message = "Group name must be between 2 and 140 characters")
        String name,

        @Size(max = 400, message = "Description must not exceed 400 characters")
        String description,

        @NotNull(message = "Group category is required")
        GroupCategory category,

        UUID createdById
) {
}
