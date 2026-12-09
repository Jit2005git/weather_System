package com.wis.backend.repository;

import com.wis.backend.model.UserAccountConfig;

import java.util.List;
import java.util.Optional;

/**
 * ABSTRACTION:
 * Interface for user repository operations.
 */
public interface IUserRepository {
    Optional<UserAccountConfig> findByEmail(String email);
    Optional<UserAccountConfig> findByRole(String role);
    List<UserAccountConfig> findAll();
    UserAccountConfig save(UserAccountConfig user);
}
