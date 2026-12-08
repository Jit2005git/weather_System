package com.wis.backend.model;

public class SystemUser {
    private String id;
    private String role; // maintenance_engineer, station_operator, data_manager, system_administrator
    private String roleLabel;
    private String email;
    private String title;
    private String clearanceLevel;
    private String assignedJurisdiction;
    private String avatarInitials;
    private String landingTab;

    public SystemUser() {}

    public SystemUser(String id, String role, String roleLabel, String email, String title,
                      String clearanceLevel, String assignedJurisdiction, String avatarInitials,
                      String landingTab) {
        this.id = id;
        this.role = role;
        this.roleLabel = roleLabel;
        this.email = email;
        this.title = title;
        this.clearanceLevel = clearanceLevel;
        this.assignedJurisdiction = assignedJurisdiction;
        this.avatarInitials = avatarInitials;
        this.landingTab = landingTab;
    }

    /**
     * ENCAPSULATION:
     * Evaluates whether this user's clearance meets or exceeds the required operational level
     * (e.g. LEVEL-3 satisfies LEVEL-2 and LEVEL-1; EXECUTIVE satisfies all numeric tiers).
     */
    public boolean hasClearance(String requiredLevel) {
        if (requiredLevel == null || requiredLevel.isBlank()) {
            return true;
        }
        if (this.clearanceLevel == null || this.clearanceLevel.isBlank()) {
            return false;
        }
        if (this.clearanceLevel.equalsIgnoreCase(requiredLevel)) {
            return true;
        }
        if ("EXECUTIVE".equalsIgnoreCase(this.clearanceLevel) || "ADMIN".equalsIgnoreCase(this.clearanceLevel)) {
            return true;
        }
        Integer currentTier = parseClearanceTier(this.clearanceLevel);
        Integer requiredTier = parseClearanceTier(requiredLevel);
        return currentTier != null && requiredTier != null && currentTier >= requiredTier;
    }

    private Integer parseClearanceTier(String level) {
        String digits = level.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) {
            return null;
        }
        return Integer.parseInt(digits);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getRoleLabel() { return roleLabel; }
    public void setRoleLabel(String roleLabel) { this.roleLabel = roleLabel; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getClearanceLevel() { return clearanceLevel; }
    public void setClearanceLevel(String clearanceLevel) { this.clearanceLevel = clearanceLevel; }

    public String getAssignedJurisdiction() { return assignedJurisdiction; }
    public void setAssignedJurisdiction(String assignedJurisdiction) { this.assignedJurisdiction = assignedJurisdiction; }

    public String getAvatarInitials() { return avatarInitials; }
    public void setAvatarInitials(String avatarInitials) { this.avatarInitials = avatarInitials; }

    public String getLandingTab() { return landingTab; }
    public void setLandingTab(String landingTab) { this.landingTab = landingTab; }
}
