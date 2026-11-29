package com.wis.backend.model.instrument;

/**
 * INHERITANCE & POLYMORPHISM:
 * Wind Speed sensor extending BaseInstrument and providing specialized range validation.
 */
public class WindSpeedInstrument extends BaseInstrument {

    public WindSpeedInstrument() {
        super();
        setType("wind_speed");
        setUnit("km/h");
        setMinRange(0.0);
        setMaxRange(250.0);
    }

    public WindSpeedInstrument(String id, String name, String model, boolean isBackup,
                               boolean isActive, String health, String driverVersion,
                               double sampleRateHz, double reading, String calibrated, String notes) {
        super(id, "wind_speed", name, model, isBackup, isActive, health, driverVersion,
                sampleRateHz, reading, "km/h", 0.0, 250.0, 0, calibrated, notes);
    }

    @Override
    public boolean validatePhysicalRange(double value) {
        // Wind speed cannot be negative and rarely exceeds 250 km/h in non-cyclonic conditions
        return value >= 0.0 && value <= getMaxRange();
    }
}
