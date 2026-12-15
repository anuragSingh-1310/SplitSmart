package com.splitsmart.api.service;

import com.splitsmart.api.domain.User;
import com.splitsmart.api.dto.AuthResponse;
import com.splitsmart.api.dto.LoginRequest;
import com.splitsmart.api.dto.RegisterRequest;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.security.AuthenticatedUser;
import com.splitsmart.api.security.JwtService;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Coordinates registration, Spring Security credential verification, and JWT issuance.
 */
@Service
public class AuthService {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserService userService,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.userService = userService;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User savedUser = userService.createAndSaveUser(
                request.fullName(),
                request.email(),
                request.password(),
                request.defaultCurrency()
        );
        AuthenticatedUser principal = new AuthenticatedUser(savedUser);
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), userService.toResponse(savedUser));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        AuthenticatedUser principal = (AuthenticatedUser) authentication.getPrincipal();
        String token = jwtService.generateToken(principal);
        UserResponse userDto = userService.getUserById(principal.getId());
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), userDto);
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UUID userId) {
        return userService.getUserById(userId);
    }
}
