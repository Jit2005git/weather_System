package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.AuditLogRequest;
import com.wis.backend.model.AuditLogEntry;
import com.wis.backend.service.IAuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ABSTRACTION:
 * Depends on IAuditLogService interface.
 */
@RestController
@RequestMapping("/api/audit-logs")
@Tag(name = "System Administration Audit Logs", description = "Audit trail logging and monitoring for security, overrides, and administrative actions")
public class AuditLogController {
    private final IAuditLogService auditLogService;

    public AuditLogController(IAuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @Operation(summary = "Get audit logs", description = "Retrieves audit trail with optional role filter")
    public ResponseEntity<ApiResponse<List<AuditLogEntry>>> getAuditLogs(
            @RequestParam(required = false, defaultValue = "all") String userRole) {
        return ResponseEntity.ok(ApiResponse.success(auditLogService.getAuditLogs(userRole)));
    }

    @PostMapping
    @Operation(summary = "Record audit log event", description = "Appends a new security/action audit log entry")
    public ResponseEntity<ApiResponse<AuditLogEntry>> recordAuditLog(@RequestBody AuditLogRequest request) {
        AuditLogEntry entry = auditLogService.recordLog(request);
        return ResponseEntity.ok(ApiResponse.success("Audit log recorded", entry));
    }
}
