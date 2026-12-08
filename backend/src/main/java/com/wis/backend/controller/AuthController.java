package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.model.SystemUser;
import com.wis.backend.service.IAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * ABSTRACTION:
 * Depends on IAuthService interface.
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication & Access Control", description = "Endpoints for Role-Based Access Control (RBAC), login, and profile switching")
public class AuthController {
    private final IAuthService authService;

    public AuthController(IAuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user", description = "Verifies credentials for Maintenance Engineer, Station Operator, Data Manager, or System Administrator")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@RequestBody LoginRequest request) {
        LoginResponse response = authService.authenticate(request);
        return ResponseEntity.ok(ApiResponse.success(response.getMessage(), response));
    }

    @GetMapping("/users")
    @Operation(summary = "Get available system users", description = "Returns list of pre-configured roles and clearance profiles")
    public ResponseEntity<ApiResponse<List<SystemUser>>> getUsers() {
        return ResponseEntity.ok(ApiResponse.success(authService.getAllUsers()));
    }

    @PostMapping("/switch-role")
    @Operation(summary = "Switch active operational role or operator account", description = "Quick role/account switch for console operators")
    public ResponseEntity<ApiResponse<SystemUser>> switchRole(@RequestBody Map<String, String> payload) {
        String role = payload.get("role");
        String email = payload.get("email");
        SystemUser user = authService.switchAccount(role, email);
        return ResponseEntity.ok(ApiResponse.success("Switched to role " + user.getRoleLabel(), user));
    }
}
