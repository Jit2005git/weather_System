package com.wis.backend.dto;

public class AdminManualEntryRequest {
    // Entry mode: PROVISION_STATION | UPDATE_USER_ACCESS | LOG_AUDIT_DIRECTIVE
    private String entryType;

    // 1. Manual station provisioning fields
    private String stationCode;
    private String stationName;
    private String state;
    private String region;
    private String terrain;
    private Double latitude;
    private Double longitude;
    private Double elevationM;
    private String assignedOperatorEmail;

    // 2. Manual RBAC user governance update fields
    private String targetUserEmail;
    private String clearanceLevel;
    private String assignedJurisdiction;
    private String userTitle;

    // 3. Manual security / executive audit log entry
    private String auditAction;
    private String auditSubsystem;
    private String auditStatus; // SUCCESS, WARN, OVERRIDE

    public AdminManualEntryRequest() {}

    public String getEntryType() { return entryType; }
    public void setEntryType(String entryType) { this.entryType = entryType; }

    public String getStationCode() { return stationCode; }
    public void setStationCode(String stationCode) { this.stationCode = stationCode; }

    public String getStationName() { return stationName; }
    public void setStationName(String stationName) { this.stationName = stationName; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getTerrain() { return terrain; }
    public void setTerrain(String terrain) { this.terrain = terrain; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public Double getElevationM() { return elevationM; }
    public void setElevationM(Double elevationM) { this.elevationM = elevationM; }

    public String getAssignedOperatorEmail() { return assignedOperatorEmail; }
    public void setAssignedOperatorEmail(String assignedOperatorEmail) { this.assignedOperatorEmail = assignedOperatorEmail; }

    public String getTargetUserEmail() { return targetUserEmail; }
    public void setTargetUserEmail(String targetUserEmail) { this.targetUserEmail = targetUserEmail; }

    public String getClearanceLevel() { return clearanceLevel; }
    public void setClearanceLevel(String clearanceLevel) { this.clearanceLevel = clearanceLevel; }

    public String getAssignedJurisdiction() { return assignedJurisdiction; }
    public void setAssignedJurisdiction(String assignedJurisdiction) { this.assignedJurisdiction = assignedJurisdiction; }

    public String getUserTitle() { return userTitle; }
    public void setUserTitle(String userTitle) { this.userTitle = userTitle; }

    public String getAuditAction() { return auditAction; }
    public void setAuditAction(String auditAction) { this.auditAction = auditAction; }

    public String getAuditSubsystem() { return auditSubsystem; }
    public void setAuditSubsystem(String auditSubsystem) { this.auditSubsystem = auditSubsystem; }

    public String getAuditStatus() { return auditStatus; }
    public void setAuditStatus(String auditStatus) { this.auditStatus = auditStatus; }
}
