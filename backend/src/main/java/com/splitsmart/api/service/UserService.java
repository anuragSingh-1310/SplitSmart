package com.splitsmart.api.service;

import com.splitsmart.api.domain.User;
import com.splitsmart.api.dto.CreateUserRequest;
import com.splitsmart.api.dto.UserResponse;
import com.splitsmart.api.exception.DuplicateResourceException;
import com.splitsmart.api.exception.ResourceNotFoundException;
import com.splitsmart.api.repository.UserRepository;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User createAndSaveUser(String fullName, String email, String rawPassword, String defaultCurrency) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("A user with email '" + normalizedEmail + "' already exists");
        }

        User user = new User(
                fullName.trim(),
                normalizedEmail,
                passwordEncoder.encode(rawPassword)
        );
        if (defaultCurrency != null && !defaultCurrency.isBlank()) {
            user.setDefaultCurrency(defaultCurrency.trim().toUpperCase(Locale.ROOT));
        }

        return userRepository.save(user);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        User saved = createAndSaveUser(
                request.fullName(),
                request.email(),
                request.password(),
                request.defaultCurrency()
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        return toResponse(getUserEntity(id));
    }

    @Transactional(readOnly = true)
    public User getUserEntity(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getDefaultCurrency(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
