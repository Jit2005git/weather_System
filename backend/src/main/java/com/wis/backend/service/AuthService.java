package com.wis.backend.service;

import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.UserAccountConfig;
import com.wis.backend.repository.IUserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * ABSTRACTION & INHERITANCE:
 * Implements IAuthService, validating against UserAccountConfig (which inherits from SystemUser).
 */
@Service
public class AuthService implements IAuthService {
    private final IUserRepository userRepository;

    public AuthService(IUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public LoginResponse authenticate(LoginRequest request) {
        if (request == null || request.getEmail() == null || request.getPassword() == null) {
            throw new IllegalArgumentException("Email and password are required.");
        }

        Optional<UserAccountConfig> userOpt = userRepository.findByEmail(request.getEmail());
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Invalid credentials: User not found.");
        }

        UserAccountConfig user = userOpt.get();
        if (!user.getPasswordHash().equals(request.getPassword())) {
            throw new IllegalArgumentException("Invalid credentials: Incorrect password.");
        }

        String token = "wis-sec-" + UUID.randomUUID().toString();
        SystemUser publicUser = sanitizeUser(user);

        return new LoginResponse(token, publicUser, "Authentication successful. Access granted to " + user.getRoleLabel() + " workspace.");
    }

    @Override
    public List<SystemUser> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::sanitizeUser)
                .collect(Collectors.toList());
    }

    @Override
    public SystemUser switchRole(String role) {
        Optional<UserAccountConfig> userOpt = userRepository.findByRole(role);
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Target role not found: " + role);
        }
        return sanitizeUser(userOpt.get());
    }

    private SystemUser sanitizeUser(UserAccountConfig account) {
        return new SystemUser(
                account.getId(),
                account.getRole(),
                account.getRoleLabel(),
                account.getEmail(),
                account.getTitle(),
                account.getClearanceLevel(),
                account.getAssignedJurisdiction(),
                account.getAvatarInitials(),
                account.getLandingTab()
        );
    }
}
