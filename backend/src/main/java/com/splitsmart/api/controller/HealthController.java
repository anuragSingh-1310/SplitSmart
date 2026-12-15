package com.splitsmart.api.controller;

import com.splitsmart.api.common.ApiResponse;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service readiness and metadata endpoint.
 */
@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @GetMapping
    public ApiResponse<Map<String, String>> health() {
        return ApiResponse.ok(Map.of(
                "service", "splitsmart-api",
                "status", "UP",
                "phase", "Production-Ready API",
                "java", System.getProperty("java.version")
        ));
    }
}
