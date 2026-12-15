package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import com.splitsmart.api.domain.GroupRole;
import com.splitsmart.api.dto.AddGroupMemberRequest;
import com.splitsmart.api.dto.CreateGroupRequest;
import com.splitsmart.api.dto.GroupMemberResponse;
import com.splitsmart.api.dto.GroupResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.service.GroupService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/groups")
@Tag(name = "Groups", description = "Expense group and membership management")
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @PostMapping
    @Operation(summary = "Create a group (authenticated creator becomes OWNER)")
    public ResponseEntity<ApiResponse<GroupResponse>> createGroup(
            @Valid @RequestBody CreateGroupRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(groupService.createGroupForUser(principal.getId(), request), "Group created"));
    }

    @GetMapping
    @Operation(summary = "List groups belonging to the authenticated user")
    public ApiResponse<List<GroupResponse>> getMyGroups(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ApiResponse.ok(groupService.getGroupsForUser(principal.getId()));
    }

    @GetMapping("/{groupId}")
    @Operation(summary = "Get group details (members only)")
    public ApiResponse<GroupResponse> getGroup(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(groupService.getGroupByIdForMember(groupId, principal.getId()));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Find groups belonging to the authenticated user")
    public ApiResponse<List<GroupResponse>> getGroupsByUser(
            @PathVariable UUID userId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        if (!userId.equals(principal.getId())) {
            throw new AccessDeniedException("You can only view your own groups");
        }
        return ApiResponse.ok(groupService.getGroupsForUser(principal.getId()));
    }

    @PostMapping("/{groupId}/members")
    @Operation(summary = "Add a member to a group (OWNER or ADMIN only)")
    public ResponseEntity<ApiResponse<GroupMemberResponse>> addMember(
            @PathVariable UUID groupId,
            @Valid @RequestBody AddGroupMemberRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        groupService.addMemberAuthorized(groupId, principal.getId(), request),
                        "Member added"
                ));
    }

    @PatchMapping("/{groupId}/members/{userId}/role")
    @Operation(summary = "Update a group member's role (OWNER or ADMIN only)")
    public ApiResponse<GroupMemberResponse> updateMemberRole(
            @PathVariable UUID groupId,
            @PathVariable UUID userId,
            @RequestParam GroupRole role,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(
                groupService.updateMemberRoleAuthorized(groupId, principal.getId(), userId, role),
                "Member role updated"
        );
    }

    @GetMapping("/{groupId}/members")
    @Operation(summary = "List members of a group (members only)")
    public ApiResponse<List<GroupMemberResponse>> getGroupMembers(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(groupService.getGroupMembersForMember(groupId, principal.getId()));
    }
}
