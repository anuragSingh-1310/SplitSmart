package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import com.splitsmart.api.dto.CreateExpenseRequest;
import com.splitsmart.api.dto.ExpenseResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.service.ExpenseService;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/expenses")
@Tag(name = "Expenses", description = "Expense recording and split validation endpoints")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PostMapping
    @Operation(summary = "Create an expense with validated participant splits (group members only)")
    public ResponseEntity<ApiResponse<ExpenseResponse>> createExpense(
            @Valid @RequestBody CreateExpenseRequest request,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        expenseService.createExpenseForActor(principal.getId(), request),
                        "Expense recorded"
                ));
    }

    @GetMapping
    @Operation(summary = "Retrieve all group and personal expenses visible to the authenticated user")
    public ApiResponse<List<ExpenseResponse>> getMyExpenses(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ApiResponse.ok(expenseService.getVisibleExpensesForUser(principal.getId()));
    }

    @GetMapping("/group/{groupId}")
    @Operation(summary = "Retrieve expenses for a group (members only)")
    public ApiResponse<List<ExpenseResponse>> getGroupExpenses(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ApiResponse.ok(expenseService.getGroupExpensesForMember(groupId, principal.getId()));
    }

    @GetMapping("/paid-by/{userId}")
    @Operation(summary = "Retrieve expenses paid by the authenticated user")
    public ApiResponse<List<ExpenseResponse>> getExpensesPaidBy(
            @PathVariable UUID userId,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        if (!userId.equals(principal.getId())) {
            throw new AccessDeniedException("You can only access your own paid expenses");
        }
        return ApiResponse.ok(expenseService.getExpensesPaidByUser(principal.getId()));
    }
}
