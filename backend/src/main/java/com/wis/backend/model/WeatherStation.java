package com.wis.backend.model;

import java.time.Instant;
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
    private String state;
    private String country = "India";
    private String region;
    private String terrain; // Coastal, Himalayan, Deccan Plateau, Indo-Gangetic Plain, Thar Desert, Northeast Hills, Island Territory
    private double latitude;
    private double longitude;
    private double elevationM;
    private String installedDate;
    private String overallStatus; // normal, warning, critical, maintenance
    private String dataSource = "Simulated Edge";
    private String lastWeatherSync;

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
     * Registers a meteorological instrument on this station if non-null and not already present.
     */
    public synchronized void addInstrument(InstrumentConfig instrument) {
        if (instrument == null) {
            return;
        }
        boolean exists = instrument.getId() != null && this.instruments.stream()
                .anyMatch(existing -> instrument.getId().equalsIgnoreCase(existing.getId()));
        if (!exists) {
            this.instruments.add(instrument);
        }
    }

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

        for (SystemFaultReport fault : this.faults) {
            if (!fault.isResolved() && "Instruments".equalsIgnoreCase(fault.getSubsystem()) &&
                    fault.getRemediationAction() != null &&
                    fault.getRemediationAction().toLowerCase().contains("backup")) {
                fault.resolve();
                fault.setRemediationAction("Resolved: Switched to backup instrument (" + switchedName + ")");
            }
        }

        recomputeOverallStatus();
        return switchedName;
    }

    /**
     * ENCAPSULATION:
     * Applies live meteorological telemetry from an external weather provider
     * and synchronizes microgrid power and active instrument channels.
     */
    public synchronized void applyLiveWeather(WeatherReadingPoint latest,
                                              List<WeatherReadingPoint> history,
                                              String providerName) {
        if (latest != null) {
            this.latestReading = latest;
        }
        if (history != null && !history.isEmpty()) {
            this.history24h = history;
        }
        this.dataSource = providerName != null ? providerName : "Open-Meteo Live API";
        this.lastWeatherSync = Instant.now().toString();

        if (this.power != null && this.latestReading != null) {
            double solarWatts = Math.min(850.0, Math.round(this.latestReading.getSunshineWattsM2() * 0.72));
            this.power.setSolarInputWatts(solarWatts);

            double windSpeed = this.latestReading.getWindSpeed();
            if (windSpeed > this.power.getHighWindCutoffThresholdKmh()) {
                this.power.engageHighWindCutoff();
            } else if (!"manual_shutdown".equals(this.power.getWindTurbineState())) {
                this.power.disengageHighWindCutoff(windSpeed);
            }

            if (this.latestReading.getAirTemperature() <= 0.0 && !this.power.isHeatingElementsActive()) {
                this.power.toggleHeating();
            }
            this.power.recalculateNetPower();
        }

        syncInstrumentReadingsFromLatest();
        recomputeOverallStatus();
    }

    /**
     * ENCAPSULATION:
     * Keeps each instrument's lastReading synchronized with the station's latest reading.
     */
    public synchronized void syncInstrumentReadingsFromLatest() {
        if (this.latestReading == null || this.instruments == null) {
            return;
        }
        for (InstrumentConfig inst : this.instruments) {
            String type = inst.getType();
            if ("wind_speed".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getWindSpeed());
            } else if ("wind_direction".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getWindDirection());
            } else if ("air_temperature".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getAirTemperature());
            } else if ("ground_temperature".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getGroundTemperature());
            } else if ("barometric_pressure".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getBarometricPressure());
            } else if ("sunshine".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getSunshineWattsM2());
            } else if ("rainfall_24h".equalsIgnoreCase(type)) {
                inst.recordNewReading(this.latestReading.getRainfall24hMm());
            }
        }
    }

    /**
     * ENCAPSULATION:
     * Resolves diagnostic fault and automatically updates fleet alert hierarchy.
     */
    public synchronized boolean resolveFault(String faultId) {
        boolean found = false;
        for (SystemFaultReport fault : this.faults) {
            if (fault.getId().equalsIgnoreCase(faultId)) {
                fault.resolve();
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

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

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

    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }

    public String getLastWeatherSync() { return lastWeatherSync; }
    public void setLastWeatherSync(String lastWeatherSync) { this.lastWeatherSync = lastWeatherSync; }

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
