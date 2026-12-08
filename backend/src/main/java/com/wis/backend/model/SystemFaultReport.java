package com.wis.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;

public class SystemFaultReport {
    private String id;
    private String stationId;
    private String timestamp;
    private String subsystem; // Instruments, Power System, Satellite Comms, Software Runtime
    private String severity; // critical, warning, info
    private String code;
    private String message;
    private boolean resolved;
    private boolean autoMitigated;
    private String remediationAction;

    public SystemFaultReport() {}

    public SystemFaultReport(String id, String stationId, String timestamp, String subsystem,
                             String severity, String code, String message, boolean resolved,
                             boolean autoMitigated, String remediationAction) {
        this.id = id;
        this.stationId = stationId;
        this.timestamp = timestamp;
        this.subsystem = subsystem;
        this.severity = severity;
        this.code = code;
        this.message = message;
        this.resolved = resolved;
        this.autoMitigated = autoMitigated;
        this.remediationAction = remediationAction;
    }

    /**
     * ENCAPSULATION:
     * Marks this diagnostic fault as resolved.
     */
    public synchronized void resolve() {
        this.resolved = true;
    }

    /**
     * ENCAPSULATION:
     * Returns true when this fault is classified as critical severity.
     */
    @JsonIgnore
    public boolean isCritical() {
        return "critical".equalsIgnoreCase(this.severity);
    }

    /**
     * ENCAPSULATION:
     * Returns a structured diagnostic summary of this fault report.
     */
    public String describe() {
        String sev = severity != null ? severity.toUpperCase() : "UNKNOWN";
        return "[" + sev + "] " + code + " (" + subsystem + "): " + message + " [resolved=" + resolved + "]";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getStationId() { return stationId; }
    public void setStationId(String stationId) { this.stationId = stationId; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getSubsystem() { return subsystem; }
    public void setSubsystem(String subsystem) { this.subsystem = subsystem; }

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public boolean isResolved() { return resolved; }
    public void setResolved(boolean resolved) { this.resolved = resolved; }

    public boolean isAutoMitigated() { return autoMitigated; }
    public void setAutoMitigated(boolean autoMitigated) { this.autoMitigated = autoMitigated; }

    public String getRemediationAction() { return remediationAction; }
    public void setRemediationAction(String remediationAction) { this.remediationAction = remediationAction; }
}
