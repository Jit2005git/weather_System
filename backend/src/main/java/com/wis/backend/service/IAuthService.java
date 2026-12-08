package com.wis.backend.service;

import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.model.SystemUser;

import java.util.List;

/**
 * ABSTRACTION:
 * Authentication & role switching contract.
 */
public interface IAuthService {
    LoginResponse authenticate(LoginRequest request);
    List<SystemUser> getAllUsers();
    SystemUser switchRole(String role);
    SystemUser switchAccount(String role, String email);
    SystemUser resolveActor(String authorizationHeader, String userEmailHeader);
}
