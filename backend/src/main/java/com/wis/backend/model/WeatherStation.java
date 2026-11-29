package com.wis.backend.model;

import java.util.ArrayList;
import java.util.List;

/**
 * ENCAPSULATION & AGGREGATION:
 * Root domain entity representing an autonomous wilderness weather station.
 * Aggregates instruments, power microgrid controller, satellite transponder,
 * and self-mitigating fault handlers.
 */
public class WeatherStation {
    private String id;
    private String code;
    private String name;
    private String region;
    private String terrain; // Alpine Ridge, Arctic Tundra, Taiga Valley, High Desert, Coastal Fjord, Glacier Pass
    private double latitude;
    private double longitude;
    private double elevationM;
    private String installedDate;
    private String overallStatus; // normal, warning, critical, maintenance

    private List<InstrumentConfig> instruments = new ArrayList<>();
    private PowerSystemState power;
    private SatelliteCommunicationState satellite;
    private WeatherReadingPoint latestReading;
    private List<WeatherReadingPoint> history24h = new ArrayList<>();
    private List<SoftwareModule> softwareModules = new ArrayList<>();
    private List<SystemFaultReport> faults = new ArrayList<>();
    private LocalProcessingStats localProcessingStats;

    public WeatherStation() {}

    /**
     * ENCAPSULATION:
     * Cuts over telemetry sampling to a secondary backup instrument,
     * updates active states, and resolves corresponding instrument hardware faults.
     */
    public synchronized String switchActiveInstrument(String instrumentType, String targetId) {
        String switchedName = "";
        for (InstrumentConfig inst : this.instruments) {
            if (inst.getType().equalsIgnoreCase(instrumentType)) {
                if (inst.getId().equalsIgnoreCase(targetId)) {
                    switchedName = inst.getName();
                    inst.activate("ACTIVATED VIA RECONFIGURATION CONTROLLER");
                } else {
                    inst.deactivate();
                }
            }
        }

        // Auto-mitigate faults for this instrument type
        for (SystemFaultReport fault : this.faults) {
            if (!fault.isResolved() && "Instruments".equalsIgnoreCase(fault.getSubsystem()) &&
                    fault.getRemediationAction() != null &&
                    fault.getRemediationAction().toLowerCase().contains("backup")) {
                fault.setResolved(true);
                fault.setRemediationAction("Resolved: Switched to backup instrument (" + switchedName + ")");
            }
        }

        recomputeOverallStatus();
        return switchedName;
    }

    /**
     * ENCAPSULATION:
     * Resolves diagnostic fault and automatically updates fleet alert hierarchy.
     */
    public synchronized boolean resolveFault(String faultId) {
        boolean found = false;
        for (SystemFaultReport fault : this.faults) {
            if (fault.getId().equalsIgnoreCase(faultId)) {
                fault.setResolved(true);
                found = true;
            }
        }
        recomputeOverallStatus();
        return found;
    }

    /**
     * ENCAPSULATION:
     * Recomputes operational tier (normal, warning, critical) based on unresolved faults.
     */
    public synchronized void recomputeOverallStatus() {
        boolean hasCritical = this.faults.stream().anyMatch(f -> !f.isResolved() && "critical".equalsIgnoreCase(f.getSeverity()));
        boolean hasWarning = this.faults.stream().anyMatch(f -> !f.isResolved() && "warning".equalsIgnoreCase(f.getSeverity()));

        if (hasCritical) {
            this.overallStatus = "critical";
        } else if (hasWarning) {
            this.overallStatus = "warning";
        } else {
            this.overallStatus = "normal";
        }
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getTerrain() { return terrain; }
    public void setTerrain(String terrain) { this.terrain = terrain; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public double getElevationM() { return elevationM; }
    public void setElevationM(double elevationM) { this.elevationM = elevationM; }

    public String getInstalledDate() { return installedDate; }
    public void setInstalledDate(String installedDate) { this.installedDate = installedDate; }

    public String getOverallStatus() { return overallStatus; }
    public void setOverallStatus(String overallStatus) { this.overallStatus = overallStatus; }

    public List<InstrumentConfig> getInstruments() { return instruments; }
    public void setInstruments(List<InstrumentConfig> instruments) { this.instruments = instruments; }

    public PowerSystemState getPower() { return power; }
    public void setPower(PowerSystemState power) { this.power = power; }

    public SatelliteCommunicationState getSatellite() { return satellite; }
    public void setSatellite(SatelliteCommunicationState satellite) { this.satellite = satellite; }

    public WeatherReadingPoint getLatestReading() { return latestReading; }
    public void setLatestReading(WeatherReadingPoint latestReading) { this.latestReading = latestReading; }

    public List<WeatherReadingPoint> getHistory24h() { return history24h; }
    public void setHistory24h(List<WeatherReadingPoint> history24h) { this.history24h = history24h; }

    public List<SoftwareModule> getSoftwareModules() { return softwareModules; }
    public void setSoftwareModules(List<SoftwareModule> softwareModules) { this.softwareModules = softwareModules; }

    public List<SystemFaultReport> getFaults() { return faults; }
    public void setFaults(List<SystemFaultReport> faults) { this.faults = faults; }

    public LocalProcessingStats getLocalProcessingStats() { return localProcessingStats; }
    public void setLocalProcessingStats(LocalProcessingStats localProcessingStats) { this.localProcessingStats = localProcessingStats; }
}
