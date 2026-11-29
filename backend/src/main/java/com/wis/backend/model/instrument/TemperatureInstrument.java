package com.wis.backend.model.instrument;

/**
 * INHERITANCE & POLYMORPHISM:
 * Temperature sensor extending BaseInstrument.
 */
public class TemperatureInstrument extends BaseInstrument {

    public TemperatureInstrument() {
        super();
    }

    public TemperatureInstrument(String id, String type, String name, String model, boolean isBackup,
                                 boolean isActive, String health, String driverVersion,
                                 double sampleRateHz, double reading, double minRange, double maxRange,
                                 String calibrated, String notes) {
        super(id, type, name, model, isBackup, isActive, health, driverVersion,
                sampleRateHz, reading, "°C", minRange, maxRange, 0, calibrated, notes);
    }

    @Override
    public boolean validatePhysicalRange(double value) {
        // Valid wilderness atmospheric temperature bounds: -80°C to +70°C
        return value >= getMinRange() && value <= getMaxRange();
    }
}
