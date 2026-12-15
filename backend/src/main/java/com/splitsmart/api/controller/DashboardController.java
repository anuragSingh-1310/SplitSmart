package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import com.splitsmart.api.dto.DashboardResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard", description = "Authenticated user spending and balance analytics")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    @Operation(summary = "Get aggregated dashboard statistics for the authenticated user")
    public ApiResponse<DashboardResponse> getDashboard(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ApiResponse.ok(dashboardService.getDashboard(principal.getId()));
    }
}
