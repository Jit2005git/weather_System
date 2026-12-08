package com.wis.backend.model;

public class UserAccountConfig extends SystemUser {
    private String passwordHash;

    public UserAccountConfig() {
        super();
    }

    public UserAccountConfig(String id, String role, String roleLabel, String email, String passwordHash,
                             String title, String clearanceLevel, String assignedJurisdiction,
                             String avatarInitials, String landingTab) {
        super(id, role, roleLabel, email, title, clearanceLevel, assignedJurisdiction, avatarInitials, landingTab);
        this.passwordHash = passwordHash;
    }

    /**
     * ENCAPSULATION:
     * Verifies a candidate credential against the encapsulated password hash.
     */
    public boolean verifyPassword(String rawPassword) {
        return this.passwordHash != null && rawPassword != null && this.passwordHash.equals(rawPassword);
    }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
}
