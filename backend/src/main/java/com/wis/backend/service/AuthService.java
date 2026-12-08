package com.wis.backend.service;

import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.UserAccountConfig;
import com.wis.backend.repository.IUserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * ABSTRACTION & INHERITANCE:
 * Implements IAuthService, validating against UserAccountConfig (which inherits from SystemUser)
 * and recording login/role-switch events in the audit trail.
 */
@Service
public class AuthService implements IAuthService {
    private final IUserRepository userRepository;
    private final IAuditLogService auditLogService;
    private final Map<String, String> activeSessions = new ConcurrentHashMap<>();

    public AuthService(IUserRepository userRepository, IAuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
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
        if (!user.verifyPassword(request.getPassword())) {
            throw new IllegalArgumentException("Invalid credentials: Incorrect password.");
        }

        String token = "wis-sec-" + UUID.randomUUID().toString();
        activeSessions.put(token, user.getEmail().toLowerCase());
        SystemUser publicUser = sanitizeUser(user);

        auditLogService.recordLog(user.getRole(), user.getRoleLabel(), user.getEmail(),
                "Authenticated operator session via RBAC gateway", "Identity & Access Control", "SUCCESS");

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
        return switchAccount(role, null);
    }

    @Override
    public SystemUser switchAccount(String role, String email) {
        Optional<UserAccountConfig> userOpt = (email != null && !email.isBlank())
                ? userRepository.findByEmail(email)
                : userRepository.findByRole(role);
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Target user/role not found: " + (email != null ? email : role));
        }
        UserAccountConfig user = userOpt.get();
        auditLogService.recordLog(user.getRole(), user.getRoleLabel(), user.getEmail(),
                "Switched active operational console clearance to " + user.getRoleLabel(),
                "Executive Role Switchboard", "OVERRIDE");
        return sanitizeUser(user);
    }

    @Override
    public SystemUser resolveActor(String authorizationHeader, String userEmailHeader) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String token = authorizationHeader.substring(7).trim();
            String mappedEmail = activeSessions.get(token);
            if (mappedEmail != null) {
                Optional<UserAccountConfig> byToken = userRepository.findByEmail(mappedEmail);
                if (byToken.isPresent()) {
                    return sanitizeUser(byToken.get());
                }
            }
        }
        if (userEmailHeader != null && !userEmailHeader.isBlank()) {
            Optional<UserAccountConfig> byEmail = userRepository.findByEmail(userEmailHeader);
            if (byEmail.isPresent()) {
                return sanitizeUser(byEmail.get());
            }
        }
        return null;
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
