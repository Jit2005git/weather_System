package com.wis.backend.model.instrument;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

/**
 * ABSTRACTION & ENCAPSULATION:
 * Abstract base class modeling core meteorological instrument state and behaviors.
 * Demonstrates data encapsulation via protected fields with validated mutators.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public abstract class BaseInstrument {
    private String id;
    private String type;
    private String name;
    private String sensorModel;
    private boolean isBackup;
    private boolean isActive;
    private String health; // operational, degraded, fault, offline
    private String driverVersion;
    private double sampleRateHz;
    private double lastReading;
    private String unit;
    private double minRange;
    private double maxRange;
    private int errorCount;
    private String lastCalibrated;
    private String notes;

    public BaseInstrument() {}

    public BaseInstrument(String id, String type, String name, String sensorModel, boolean isBackup,
                          boolean isActive, String health, String driverVersion, double sampleRateHz,
                          double lastReading, String unit, double minRange, double maxRange,
                          int errorCount, String lastCalibrated, String notes) {
        this.id = id;
        this.type = type;
        this.name = name;
        this.sensorModel = sensorModel;
        this.isBackup = isBackup;
        this.isActive = isActive;
        this.health = health;
        this.driverVersion = driverVersion;
        this.sampleRateHz = sampleRateHz;
        this.lastReading = lastReading;
        this.unit = unit;
        this.minRange = minRange;
        this.maxRange = maxRange;
        this.errorCount = errorCount;
        this.lastCalibrated = lastCalibrated;
        this.notes = notes;
    }

    /**
     * POLYMORPHISM (Abstract Method):
     * Each concrete instrument subclass defines its physics validation rule.
     */
    public abstract boolean validatePhysicalRange(double value);

    /**
     * ENCAPSULATION:
     * Domain logic encapsulates reading updates, physical bound checking,
     * and error telemetry recording.
     */
    public synchronized void recordNewReading(double value) {
        if (!validatePhysicalRange(value)) {
            this.errorCount++;
            if (this.errorCount > 10) {
                this.health = "degraded";
            }
        }
        this.lastReading = value;
    }

    public synchronized void activate(String reason) {
        this.isActive = true;
        if (reason != null && !reason.isEmpty()) {
            this.notes = (this.notes != null ? this.notes + " " : "") + "[" + reason + "]";
        }
    }

    public synchronized void deactivate() {
        this.isActive = false;
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSensorModel() { return sensorModel; }
    public void setSensorModel(String sensorModel) { this.sensorModel = sensorModel; }

    public boolean isBackup() { return isBackup; }
    public void setBackup(boolean backup) { isBackup = backup; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

    public String getHealth() { return health; }
    public void setHealth(String health) { this.health = health; }

    public String getDriverVersion() { return driverVersion; }
    public void setDriverVersion(String driverVersion) { this.driverVersion = driverVersion; }

    public double getSampleRateHz() { return sampleRateHz; }
    public void setSampleRateHz(double sampleRateHz) { this.sampleRateHz = sampleRateHz; }

    public double getLastReading() { return lastReading; }
    public void setLastReading(double lastReading) { this.lastReading = lastReading; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public double getMinRange() { return minRange; }
    public void setMinRange(double minRange) { this.minRange = minRange; }

    public double getMaxRange() { return maxRange; }
    public void setMaxRange(double maxRange) { this.maxRange = maxRange; }

    public int getErrorCount() { return errorCount; }
    public void setErrorCount(int errorCount) { this.errorCount = errorCount; }

    public String getLastCalibrated() { return lastCalibrated; }
    public void setLastCalibrated(String lastCalibrated) { this.lastCalibrated = lastCalibrated; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
