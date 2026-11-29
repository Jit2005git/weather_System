package com.wis.backend.model;

public class AuditLogEntry {
    private String id;
    private String timestamp;
    private String userRole;
    private String roleLabel;
    private String email;
    private String action;
    private String subsystem;
    private String status; // SUCCESS, WARN, OVERRIDE
    private String ipAddress;

    public AuditLogEntry() {}

    public AuditLogEntry(String id, String timestamp, String userRole, String roleLabel, String email,
                         String action, String subsystem, String status, String ipAddress) {
        this.id = id;
        this.timestamp = timestamp;
        this.userRole = userRole;
        this.roleLabel = roleLabel;
        this.email = email;
        this.action = action;
        this.subsystem = subsystem;
        this.status = status;
        this.ipAddress = ipAddress;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }

    public String getRoleLabel() { return roleLabel; }
    public void setRoleLabel(String roleLabel) { this.roleLabel = roleLabel; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getSubsystem() { return subsystem; }
    public void setSubsystem(String subsystem) { this.subsystem = subsystem; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
}
