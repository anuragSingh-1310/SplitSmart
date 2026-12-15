package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import com.splitsmart.api.dto.CreateSettlementRequest;
import com.splitsmart.api.dto.GroupBalanceResponse;
import com.splitsmart.api.dto.SettlementResponse;
import com.splitsmart.api.dto.SuggestedTransferResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.service.SettlementService;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/settlements")
@Tag(name = "Settlements", description = "Group balances and settlement tracking endpoints")
public class SettlementController {

    private final SettlementService settlementService;

    public SettlementController(SettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @GetMapping
    @Operation(summary = "Get all settlements involving the authenticated user")
    public ApiResponse<List<SettlementResponse>> getMySettlements(
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(settlementService.getSettlementsForUser(principal.getId()));
    }

    @GetMapping("/suggested")
    @Operation(summary = "Get simplified suggested transfers across all groups for the authenticated user")
    public ApiResponse<List<SuggestedTransferResponse>> getSuggestedTransfers(
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(settlementService.getSuggestedTransfersForUser(principal.getId()));
    }

    @GetMapping("/group/{groupId}/suggested")
    @Operation(summary = "Get simplified suggested transfers for a specific group (members only)")
    public ApiResponse<List<SuggestedTransferResponse>> getGroupSuggestedTransfers(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(settlementService.getSuggestedTransfersForGroup(groupId, principal.getId()));
    }

    @PostMapping
    @Operation(summary = "Record a settlement within outstanding balance limits")
    public ResponseEntity<ApiResponse<SettlementResponse>> createSettlement(
            @Valid @RequestBody CreateSettlementRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        settlementService.createSettlementForActor(principal.getId(), request),
                        "Settlement created"
                ));
    }

    @PatchMapping("/{settlementId}/complete")
    @Operation(summary = "Mark a pending settlement as COMPLETED")
    public ApiResponse<SettlementResponse> completeSettlement(
            @PathVariable UUID settlementId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(
                settlementService.completeSettlementForActor(principal.getId(), settlementId),
                "Settlement completed"
        );
    }

    @GetMapping("/group/{groupId}")
    @Operation(summary = "Get settlements for a group (members only)")
    public ApiResponse<List<SettlementResponse>> getGroupSettlements(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(settlementService.getGroupSettlementsForMember(groupId, principal.getId()));
    }

    @GetMapping("/group/{groupId}/balances")
    @Operation(summary = "Get computed member net balances for a group (members only)")
    public ApiResponse<List<GroupBalanceResponse>> getGroupBalances(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(settlementService.getGroupBalancesForMember(groupId, principal.getId()));
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Get settlements involving the authenticated user")
    public ApiResponse<List<SettlementResponse>> getUserSettlements(
            @PathVariable UUID userId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        if (!userId.equals(principal.getId())) {
            throw new AccessDeniedException("You can only view your own settlements");
        }
        return ApiResponse.ok(settlementService.getSettlementsForUser(principal.getId()));
    }
}
