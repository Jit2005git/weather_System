package com.wis.backend.service;

import com.wis.backend.dto.AuditLogRequest;
import com.wis.backend.model.AuditLogEntry;
import com.wis.backend.repository.IAuditLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

/**
 * ABSTRACTION & POLYMORPHISM (Method Overloading):
 * Implements IAuditLogService with compile-time polymorphism for log recordings.
 */
@Service
public class AuditLogService implements IAuditLogService {
    private final IAuditLogRepository auditLogRepository;
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");

    public AuditLogService(IAuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Override
    public List<AuditLogEntry> getLogs() {
        return getAuditLogs("all");
    }

    @Override
    public List<AuditLogEntry> getAuditLogs(String userRoleFilter) {
        return auditLogRepository.findAll(userRoleFilter);
    }

    /**
     * COMPILE-TIME POLYMORPHISM (Overload 1):
     * Records log from DTO request.
     */
    @Override
    public AuditLogEntry recordLog(AuditLogRequest request) {
        return recordLog(
                request.getUserRole(),
                request.getRoleLabel(),
                request.getEmail(),
                request.getAction(),
                request.getSubsystem(),
                request.getStatus()
        );
    }

    /**
     * COMPILE-TIME POLYMORPHISM (Overload 2):
     * Records log directly from operational parameters.
     */
    @Override
    public AuditLogEntry recordLog(String userRole, String roleLabel, String email, String action, String subsystem, String status) {
        String timestamp = "Today, " + LocalDateTime.now().format(TIME_FORMATTER);
        String id = "log-" + UUID.randomUUID().toString().substring(0, 8);

        AuditLogEntry entry = new AuditLogEntry(
                id,
                timestamp,
                userRole != null ? userRole : "system_operator",
                roleLabel != null ? roleLabel : "System Operator",
                email != null ? email : "operator@wis.net",
                action,
                subsystem != null ? subsystem : "Core Platform",
                status != null ? status : "SUCCESS",
                "127.0.0.1"
        );

        return auditLogRepository.save(entry);
    }
}
