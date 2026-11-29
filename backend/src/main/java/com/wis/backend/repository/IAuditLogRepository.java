package com.wis.backend.repository;

import com.wis.backend.model.AuditLogEntry;

import java.util.List;

/**
 * ABSTRACTION:
 * Interface for security audit log persistence.
 */
public interface IAuditLogRepository {
    List<AuditLogEntry> findAll(String userRoleFilter);
    AuditLogEntry save(AuditLogEntry entry);
}
