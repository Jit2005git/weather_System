package com.wis.backend.repository;

import com.wis.backend.data.MockUserDataLoader;
import com.wis.backend.model.UserAccountConfig;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * INHERITANCE / INTERFACE IMPLEMENTATION:
 * Implements IUserRepository.
 */
@Repository
public class UserRepository implements IUserRepository {
    private final Map<String, UserAccountConfig> usersByEmail = new ConcurrentHashMap<>();
    private final Map<String, UserAccountConfig> usersByRole = new ConcurrentHashMap<>();

    public UserRepository() {
        List<UserAccountConfig> initialUsers = MockUserDataLoader.loadInitialUsers();
        for (UserAccountConfig user : initialUsers) {
            usersByEmail.put(user.getEmail().toLowerCase(), user);
            usersByRole.putIfAbsent(user.getRole().toLowerCase(), user);
        }
    }

    @Override
    public Optional<UserAccountConfig> findByEmail(String email) {
        if (email == null) return Optional.empty();
        return Optional.ofNullable(usersByEmail.get(email.toLowerCase().trim()));
    }

    @Override
    public Optional<UserAccountConfig> findByRole(String role) {
        if (role == null) return Optional.empty();
        return Optional.ofNullable(usersByRole.get(role.toLowerCase().trim()));
    }

    @Override
    public List<UserAccountConfig> findAll() {
        return new ArrayList<>(usersByEmail.values());
    }

    @Override
    public UserAccountConfig save(UserAccountConfig user) {
        if (user != null && user.getEmail() != null) {
            usersByEmail.put(user.getEmail().toLowerCase(), user);
            if (user.getRole() != null) {
                usersByRole.putIfAbsent(user.getRole().toLowerCase(), user);
            }
        }
        return user;
    }
}
