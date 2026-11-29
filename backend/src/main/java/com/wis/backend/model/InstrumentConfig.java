package com.wis.backend.model;

import com.wis.backend.model.instrument.BaseInstrument;

/**
 * INHERITANCE:
 * InstrumentConfig inherits from BaseInstrument, demonstrating code reuse,
 * polymorphism, and unified state representation.
 */
public class InstrumentConfig extends BaseInstrument {

    public InstrumentConfig() {
        super();
    }

    public InstrumentConfig(String id, String type, String name, String sensorModel, boolean isBackup,
                            boolean isActive, String health, String driverVersion, double sampleRateHz,
                            double lastReading, String unit, double minRange, double maxRange,
                            int errorCount, String lastCalibrated, String notes) {
        super(id, type, name, sensorModel, isBackup, isActive, health, driverVersion, sampleRateHz,
                lastReading, unit, minRange, maxRange, errorCount, lastCalibrated, notes);
    }

    @Override
    public boolean validatePhysicalRange(double value) {
        return value >= getMinRange() && value <= getMaxRange();
    }
}
