package com.wis.backend.repository;

import com.wis.backend.data.MockUserDataLoader;
import com.wis.backend.model.AuditLogEntry;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

/**
 * INHERITANCE / INTERFACE IMPLEMENTATION:
 * Implements IAuditLogRepository.
 */
@Repository
public class AuditLogRepository implements IAuditLogRepository {
    private final List<AuditLogEntry> logs = new CopyOnWriteArrayList<>();

    public AuditLogRepository() {
        logs.addAll(MockUserDataLoader.loadInitialAuditLogs());
    }

    @Override
    public List<AuditLogEntry> findAll(String userRoleFilter) {
        if (userRoleFilter == null || userRoleFilter.trim().isEmpty() || "all".equalsIgnoreCase(userRoleFilter)) {
            return new ArrayList<>(logs);
        }
        return logs.stream()
                .filter(log -> userRoleFilter.equalsIgnoreCase(log.getUserRole()))
                .collect(Collectors.toList());
    }

    @Override
    public AuditLogEntry save(AuditLogEntry entry) {
        logs.add(0, entry);
        return entry;
    }
}
