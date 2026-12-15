package com.splitsmart.api.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

/**
 * Generates and validates HMAC-SHA256 signed JWT access tokens.
 */
@Service
public class JwtService {

    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(JwtProperties properties) {
        if (properties.secret() == null || properties.secret().isBlank()) {
            throw new IllegalStateException("JWT_SECRET environment variable must be configured");
        }
        byte[] keyBytes = properties.secret().getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes (256 bits)");
        }
        if (properties.expirationMs() <= 0) {
            throw new IllegalStateException("JWT_EXPIRATION must be positive");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = properties.expirationMs();
    }

    public String generateToken(AuthenticatedUser user) {
        return generateTokenWithExpiration(user, expirationMs);
    }

    public String generateTokenWithExpiration(AuthenticatedUser user, long customExpirationMs) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + customExpirationMs);

        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getUsername())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    public Optional<String> extractEmail(String token) {
        return parseClaims(token).map(claims -> claims.get("email", String.class));
    }

    public Optional<UUID> extractUserId(String token) {
        return parseClaims(token).map(claims -> {
            try {
                return UUID.fromString(claims.getSubject());
            } catch (IllegalArgumentException ex) {
                return null;
            }
        });
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        Optional<Claims> claimsOpt = parseClaims(token);
        if (claimsOpt.isEmpty()) {
            return false;
        }
        Claims claims = claimsOpt.get();
        String email = claims.get("email", String.class);
        Date expiration = claims.getExpiration();
        return email != null
                && email.equalsIgnoreCase(userDetails.getUsername())
                && expiration != null
                && expiration.after(new Date());
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    private Optional<Claims> parseClaims(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.of(claims);
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}
