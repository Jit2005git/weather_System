package com.wis.backend.model;

public class SoftwareModule {
    private String id;
    private String name;
    private String currentVersion;
    private String availableVersion;
    private String targetSubsystem; // instrument_drivers, local_aggregator, power_controller, satellite_telemetry
    private String description;
    private String lastDeployed;
    private String status; // active, upgrading, rollback_ready

    public SoftwareModule() {}

    public SoftwareModule(String id, String name, String currentVersion, String availableVersion,
                          String targetSubsystem, String description, String lastDeployed, String status) {
        this.id = id;
        this.name = name;
        this.currentVersion = currentVersion;
        this.availableVersion = availableVersion;
        this.targetSubsystem = targetSubsystem;
        this.description = description;
        this.lastDeployed = lastDeployed;
        this.status = status;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCurrentVersion() { return currentVersion; }
    public void setCurrentVersion(String currentVersion) { this.currentVersion = currentVersion; }

    public String getAvailableVersion() { return availableVersion; }
    public void setAvailableVersion(String availableVersion) { this.availableVersion = availableVersion; }

    public String getTargetSubsystem() { return targetSubsystem; }
    public void setTargetSubsystem(String targetSubsystem) { this.targetSubsystem = targetSubsystem; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getLastDeployed() { return lastDeployed; }
    public void setLastDeployed(String lastDeployed) { this.lastDeployed = lastDeployed; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
