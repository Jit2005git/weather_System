package com.wis.backend.model;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.EditStationDataRequest;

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
    private String assignedOperatorId;
    private String assignedOperatorEmail;
    private String assignedOperatorName;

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
     * ENCAPSULATION & ACCESS CONTROL:
     * Returns true ONLY if the supplied user is a Weather Station Operator AND explicitly
     * assigned to this weather station ("the operator whose work this is").
     */
    public boolean isAssignedToOperator(SystemUser user) {
        if (user == null || !"station_operator".equalsIgnoreCase(user.getRole())) {
            return false;
        }
        boolean emailMatch = this.assignedOperatorEmail != null && user.getEmail() != null
                && this.assignedOperatorEmail.equalsIgnoreCase(user.getEmail().trim());
        boolean idMatch = this.assignedOperatorId != null && user.getId() != null
                && this.assignedOperatorId.equalsIgnoreCase(user.getId().trim());
        return emailMatch || idMatch;
    }

    /**
     * ENCAPSULATION:
     * Applies operator-verified manual telemetry & metadata edits with physical range validation.
     */
    public synchronized void updateOperatorTelemetry(EditStationDataRequest req, String operatorLabel) {
        if (req == null) {
            throw new IllegalArgumentException("Edit request payload is required.");
        }
        if (this.latestReading == null) {
            this.latestReading = new WeatherReadingPoint(Instant.now().toString(), "Now",
                    20.0, 18.0, 1013.0, 10.0, 180.0, "S", 250.0, 4.0, 0.0, 120, 0);
        }

        if (req.getName() != null && !req.getName().trim().isEmpty()) {
            this.name = req.getName().trim();
        }
        if (req.getTerrain() != null && !req.getTerrain().trim().isEmpty()) {
            this.terrain = req.getTerrain().trim();
        }
        if (req.getElevationM() != null) {
            if (req.getElevationM() < -50 || req.getElevationM() > 9000) {
                throw new IllegalArgumentException("Elevation must be between -50 m and 9000 m.");
            }
            this.elevationM = req.getElevationM();
        }

        if (req.getAirTemperature() != null) {
            double val = req.getAirTemperature();
            if (val < -80.0 || val > 70.0) {
                throw new IllegalArgumentException("Air temperature must be within [-80.0, 70.0] C.");
            }
            this.latestReading.setAirTemperature(Math.round(val * 10.0) / 10.0);
        }
        if (req.getGroundTemperature() != null) {
            double val = req.getGroundTemperature();
            if (val < -80.0 || val > 85.0) {
                throw new IllegalArgumentException("Ground temperature must be within [-80.0, 85.0] C.");
            }
            this.latestReading.setGroundTemperature(Math.round(val * 10.0) / 10.0);
        }
        if (req.getBarometricPressure() != null) {
            double val = req.getBarometricPressure();
            if (val < 500.0 || val > 1100.0) {
                throw new IllegalArgumentException("Barometric pressure must be within [500.0, 1100.0] hPa.");
            }
            this.latestReading.setBarometricPressure(Math.round(val * 10.0) / 10.0);
        }
        if (req.getWindSpeed() != null) {
            double val = req.getWindSpeed();
            if (val < 0.0 || val > 250.0) {
                throw new IllegalArgumentException("Wind speed must be within [0.0, 250.0] km/h.");
            }
            this.latestReading.setWindSpeed(Math.round(val * 10.0) / 10.0);
        }
        if (req.getWindDirection() != null) {
            double dir = ((req.getWindDirection() % 360.0) + 360.0) % 360.0;
            this.latestReading.setWindDirection(Math.round(dir));
            this.latestReading.setWindDirectionCardinal(MockStationDataLoader.getCardinalDirection(dir));
        }
        if (req.getSunshineWattsM2() != null) {
            double val = req.getSunshineWattsM2();
            if (val < 0.0 || val > 1500.0) {
                throw new IllegalArgumentException("Solar irradiance must be within [0.0, 1500.0] W/m2.");
            }
            this.latestReading.setSunshineWattsM2(Math.round(val));
        }
        if (req.getRainfall24hMm() != null) {
            double val = req.getRainfall24hMm();
            if (val < 0.0 || val > 1200.0) {
                throw new IllegalArgumentException("24h rainfall must be within [0.0, 1200.0] mm.");
            }
            this.latestReading.setRainfall24hMm(Math.round(val * 10.0) / 10.0);
        }

        String nowIso = Instant.now().toString();
        this.latestReading.setTimestamp(nowIso);
        this.latestReading.setTimeLabel("Edited");
        this.lastWeatherSync = nowIso;
        String suffix = (req.getCalibrationNote() != null && !req.getCalibrationNote().isBlank())
                ? " - " + req.getCalibrationNote().trim()
                : "";
        this.dataSource = "Operator Edited (" + operatorLabel + suffix + ")";

        if (this.history24h != null && !this.history24h.isEmpty()) {
            this.history24h.set(this.history24h.size() - 1, this.latestReading);
        }

        if (this.power != null) {
            double solarWatts = Math.min(850.0, Math.round(this.latestReading.getSunshineWattsM2() * 0.72));
            this.power.setSolarInputWatts(solarWatts);
            double windSpeed = this.latestReading.getWindSpeed();
            if (windSpeed > this.power.getHighWindCutoffThresholdKmh()) {
                this.power.engageHighWindCutoff();
            } else if (!"manual_shutdown".equals(this.power.getWindTurbineState())) {
                this.power.disengageHighWindCutoff(windSpeed);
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

    public String getAssignedOperatorId() { return assignedOperatorId; }
    public void setAssignedOperatorId(String assignedOperatorId) { this.assignedOperatorId = assignedOperatorId; }

    public String getAssignedOperatorEmail() { return assignedOperatorEmail; }
    public void setAssignedOperatorEmail(String assignedOperatorEmail) { this.assignedOperatorEmail = assignedOperatorEmail; }

    public String getAssignedOperatorName() { return assignedOperatorName; }
    public void setAssignedOperatorName(String assignedOperatorName) { this.assignedOperatorName = assignedOperatorName; }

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
