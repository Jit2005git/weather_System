package com.wis.backend.model;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.DataArchiveEntryRequest;
import com.wis.backend.dto.EditStationDataRequest;
import com.wis.backend.dto.MaintenanceEntryRequest;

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
     * Applies Maintenance Engineer manual calibration, hardware setpoints, and fault log entries
     * according to hardware maintenance engineering specifications.
     */
    public synchronized void applyMaintenanceEntry(MaintenanceEntryRequest req, String engineerLabel) {
        if (req == null) {
            throw new IllegalArgumentException("Maintenance entry payload is required.");
        }

        if (req.getInstrumentId() != null && !req.getInstrumentId().isBlank()) {
            InstrumentConfig targetInst = this.instruments.stream()
                    .filter(i -> i.getId().equalsIgnoreCase(req.getInstrumentId().trim()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Instrument not found on station: " + req.getInstrumentId()));

            if (req.getInstrumentHealth() != null && !req.getInstrumentHealth().isBlank()) {
                String h = req.getInstrumentHealth().trim().toLowerCase();
                if (!List.of("operational", "degraded", "fault", "offline").contains(h)) {
                    throw new IllegalArgumentException("Instrument health must be operational, degraded, fault, or offline.");
                }
                targetInst.setHealth(h);
                if ("operational".equals(h)) {
                    targetInst.setErrorCount(0);
                }
            }
            if (req.getSampleRateHz() != null) {
                if (req.getSampleRateHz() < 0.1 || req.getSampleRateHz() > 50.0) {
                    throw new IllegalArgumentException("Sample rate must be within [0.1, 50.0] Hz.");
                }
                targetInst.setSampleRateHz(req.getSampleRateHz());
            }
            if (req.getMinRange() != null) {
                targetInst.setMinRange(req.getMinRange());
            }
            if (req.getMaxRange() != null) {
                if (targetInst.getMinRange() >= req.getMaxRange()) {
                    throw new IllegalArgumentException("Instrument maxRange must exceed minRange.");
                }
                targetInst.setMaxRange(req.getMaxRange());
            }
            if (req.getLastCalibrated() != null && !req.getLastCalibrated().isBlank()) {
                targetInst.setLastCalibrated(req.getLastCalibrated().trim());
            }
            if (req.getInstrumentNotes() != null && !req.getInstrumentNotes().isBlank()) {
                targetInst.setNotes(req.getInstrumentNotes().trim());
            }
        }

        if (this.power != null && req.getHighWindCutoffThresholdKmh() != null) {
            double cutoff = req.getHighWindCutoffThresholdKmh();
            if (cutoff < 30.0 || cutoff > 180.0) {
                throw new IllegalArgumentException("High-wind turbine cutoff threshold must be within [30.0, 180.0] km/h.");
            }
            this.power.setHighWindCutoffThresholdKmh(cutoff);
        }

        if (this.satellite != null) {
            if (req.getConstellation() != null && !req.getConstellation().isBlank()) {
                this.satellite.setConstellation(req.getConstellation().trim());
            }
            if (req.getSignalStrengthDbm() != null) {
                if (req.getSignalStrengthDbm() < -140.0 || req.getSignalStrengthDbm() > -30.0) {
                    throw new IllegalArgumentException("Satellite signal strength must be within [-140, -30] dBm.");
                }
                this.satellite.setSignalStrengthDbm(req.getSignalStrengthDbm());
            }
            if (req.getSnrDb() != null) {
                if (req.getSnrDb() < 0.0 || req.getSnrDb() > 40.0) {
                    throw new IllegalArgumentException("Satellite SNR must be within [0.0, 40.0] dB.");
                }
                this.satellite.setSnrDb(req.getSnrDb());
                this.satellite.setLinkStatus(req.getSnrDb() < 10.0 ? "degraded" : "connected");
            }
            if (req.getTransmissionBitrateKbps() != null) {
                if (req.getTransmissionBitrateKbps() < 0.3 || req.getTransmissionBitrateKbps() > 1000.0) {
                    throw new IllegalArgumentException("Transmission bitrate must be within [0.3, 1000.0] kbps.");
                }
                this.satellite.setTransmissionBitrateKbps(req.getTransmissionBitrateKbps());
            }
        }

        if (req.getFaultMessage() != null && !req.getFaultMessage().isBlank()) {
            String sub = (req.getFaultSubsystem() != null && !req.getFaultSubsystem().isBlank())
                    ? req.getFaultSubsystem().trim()
                    : "Instruments";
            String sev = (req.getFaultSeverity() != null && !req.getFaultSeverity().isBlank())
                    ? req.getFaultSeverity().trim().toLowerCase()
                    : "warning";
            if (!List.of("info", "warning", "critical").contains(sev)) {
                throw new IllegalArgumentException("Fault severity must be info, warning, or critical.");
            }
            String code = (req.getFaultCode() != null && !req.getFaultCode().isBlank())
                    ? req.getFaultCode().trim().toUpperCase()
                    : "MNT-" + (System.currentTimeMillis() % 10000);
            String remediation = (req.getRemediationAction() != null && !req.getRemediationAction().isBlank())
                    ? req.getRemediationAction().trim()
                    : "Inspect hardware calibration record by " + engineerLabel;

            SystemFaultReport report = new SystemFaultReport(
                    "MNT-" + (System.currentTimeMillis() % 100000),
                    this.id,
                    "Just now",
                    sub,
                    sev,
                    code,
                    req.getFaultMessage().trim(),
                    false,
                    false,
                    remediation
            );
            this.faults.add(0, report);
        }

        recomputeOverallStatus();
    }

    /**
     * ENCAPSULATION:
     * Appends a quality-controlled archival observation record authored by a Data Manager.
     */
    public synchronized WeatherReadingPoint appendArchivalObservation(DataArchiveEntryRequest req, String dataManagerLabel) {
        if (req == null) {
            throw new IllegalArgumentException("Archive entry payload is required.");
        }
        WeatherReadingPoint base = this.latestReading != null
                ? this.latestReading
                : new WeatherReadingPoint(Instant.now().toString(), "00:00", 20.0, 18.5, 1013.0, 10.0, 180.0, "S", 250.0, 4.0, 0.0, 120, 0);

        double airTemp = req.getAirTemperature() != null ? req.getAirTemperature() : base.getAirTemperature();
        double gndTemp = req.getGroundTemperature() != null ? req.getGroundTemperature() : base.getGroundTemperature();
        double pressure = req.getBarometricPressure() != null ? req.getBarometricPressure() : base.getBarometricPressure();
        double wind = req.getWindSpeed() != null ? req.getWindSpeed() : base.getWindSpeed();
        double dir = req.getWindDirection() != null ? ((req.getWindDirection() % 360.0) + 360.0) % 360.0 : base.getWindDirection();
        double sun = req.getSunshineWattsM2() != null ? req.getSunshineWattsM2() : base.getSunshineWattsM2();
        double sunHrs = req.getSunshineHoursAccumulated() != null ? req.getSunshineHoursAccumulated() : base.getSunshineHoursAccumulated();
        double rain = req.getRainfall24hMm() != null ? req.getRainfall24hMm() : base.getRainfall24hMm();
        int rawSamples = req.getRawSampleCount() != null ? req.getRawSampleCount() : base.getRawSampleCount();
        int noiseFiltered = req.getFilteredNoiseCount() != null ? req.getFilteredNoiseCount() : base.getFilteredNoiseCount();

        if (airTemp < -80.0 || airTemp > 70.0) throw new IllegalArgumentException("Archive airTemperature out of [-80, 70] C.");
        if (gndTemp < -80.0 || gndTemp > 85.0) throw new IllegalArgumentException("Archive groundTemperature out of [-80, 85] C.");
        if (pressure < 500.0 || pressure > 1100.0) throw new IllegalArgumentException("Archive barometricPressure out of [500, 1100] hPa.");
        if (wind < 0.0 || wind > 250.0) throw new IllegalArgumentException("Archive windSpeed out of [0, 250] km/h.");
        if (sun < 0.0 || sun > 1500.0) throw new IllegalArgumentException("Archive sunshineWattsM2 out of [0, 1500] W/m2.");
        if (rain < 0.0 || rain > 1200.0) throw new IllegalArgumentException("Archive rainfall24hMm out of [0, 1200] mm.");
        if (rawSamples < 1) throw new IllegalArgumentException("rawSampleCount must be >= 1.");
        if (noiseFiltered < 0) throw new IllegalArgumentException("filteredNoiseCount must be >= 0.");

        String qcTag = (req.getQcFlag() != null && !req.getQcFlag().isBlank()) ? req.getQcFlag().trim() : "QC-1";
        String label = (req.getTimeLabel() != null && !req.getTimeLabel().isBlank())
                ? req.getTimeLabel().trim() + " [" + qcTag + "]"
                : "Manual [" + qcTag + "]";

        WeatherReadingPoint archived = new WeatherReadingPoint(
                Instant.now().toString(),
                label,
                Math.round(airTemp * 10.0) / 10.0,
                Math.round(gndTemp * 10.0) / 10.0,
                Math.round(pressure * 10.0) / 10.0,
                Math.round(wind * 10.0) / 10.0,
                Math.round(dir),
                MockStationDataLoader.getCardinalDirection(dir),
                Math.round(sun),
                Math.round(sunHrs * 100.0) / 100.0,
                Math.round(rain * 10.0) / 10.0,
                rawSamples,
                noiseFiltered
        );

        if (this.history24h == null) {
            this.history24h = new ArrayList<>();
        }
        this.history24h.add(archived);
        if (this.history24h.size() > 48) {
            this.history24h.remove(0);
        }

        if (this.localProcessingStats != null) {
            this.localProcessingStats.setSamplesProcessedToday(this.localProcessingStats.getSamplesProcessedToday() + rawSamples);
            this.localProcessingStats.setOutliersFilteredToday(this.localProcessingStats.getOutliersFilteredToday() + noiseFiltered);
        }

        String note = (req.getArchiveNote() != null && !req.getArchiveNote().isBlank())
                ? " - " + req.getArchiveNote().trim()
                : "";
        this.dataSource = "Archive Entry (" + qcTag + " by " + dataManagerLabel + note + ")";
        this.lastWeatherSync = Instant.now().toString();
        return archived;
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
