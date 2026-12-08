package com.wis.backend.service;

import com.wis.backend.dto.AuditLogRequest;
import com.wis.backend.model.AuditLogEntry;

import java.util.List;

/**
 * ABSTRACTION:
 * Audit logging service contract.
 */
public interface IAuditLogService {
    List<AuditLogEntry> getLogs();
    List<AuditLogEntry> getAuditLogs(String userRoleFilter);
    AuditLogEntry recordLog(AuditLogRequest request);
    AuditLogEntry recordLog(String userRole, String roleLabel, String email, String action, String subsystem, String status);
}
