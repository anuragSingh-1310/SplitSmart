package com.splitsmart.api.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly typed JWT configuration properties bound from {@code app.jwt}.
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(
        String secret,
        long expirationMs
) {
}
