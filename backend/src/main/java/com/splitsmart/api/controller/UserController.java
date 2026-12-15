package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "Authenticated user profile endpoints")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{userId}")
    @Operation(summary = "Get own user profile by ID")
    public ApiResponse<UserResponse> getUser(
            @PathVariable UUID userId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        if (!userId.equals(principal.getId())) {
            throw new AccessDeniedException("You can only access your own profile");
        }
        return ApiResponse.ok(userService.getUserById(principal.getId()));
    }
}
