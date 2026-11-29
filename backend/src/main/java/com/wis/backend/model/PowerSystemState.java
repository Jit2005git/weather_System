package com.wis.backend.model;

/**
 * ENCAPSULATION & DOMAIN LOGIC:
 * Models the autonomous hybrid microgrid power architecture.
 * Encapsulates internal power budget calculations, automatic hazard cutoffs,
 * and battery state-of-charge invariants.
 */
public class PowerSystemState {
    private double batteryLevel; // 0 - 100%
    private double batteryVoltage; // 24.0V - 28.8V
    private double batteryCapacityAh; // e.g. 200 Ah
    private double solarInputWatts;
    private double windTurbineRpm;
    private double windTurbineWatts;
    private String windTurbineState; // generating, feathered_high_wind, low_wind_idle, manual_shutdown
    private double auxiliaryGeneratorWatts;
    private String auxiliaryGeneratorState; // standby, running, locked_out_hazard, off
    private boolean heatingElementsActive;
    private double totalConsumptionWatts;
    private double netPowerWatts;
    private double highWindCutoffThresholdKmh; // default 75 km/h
    private boolean isHighWindHazard;

    public PowerSystemState() {}

    /**
     * ENCAPSULATION:
     * Autonomous protective cutoff triggered when wind velocity exceeds safe mechanical tolerances (> 75 km/h).
     */
    public synchronized void engageHighWindCutoff() {
        this.windTurbineState = "feathered_high_wind";
        this.windTurbineRpm = 0.0;
        this.windTurbineWatts = 0.0;
        this.isHighWindHazard = true;
        recalculateNetPower();
    }

    /**
     * ENCAPSULATION:
     * Auto-recovery when wind velocity returns below the hysteresis threshold (< 58 km/h).
     */
    public synchronized void disengageHighWindCutoff(double windSpeed) {
        this.windTurbineState = "generating";
        this.isHighWindHazard = false;
        this.windTurbineWatts = Math.min(500.0, Math.round(windSpeed * 6.8));
        this.windTurbineRpm = Math.min(800.0, Math.round(windSpeed * 9.2));
        recalculateNetPower();
    }

    /**
     * ENCAPSULATION:
     * Manual or automated wind turbine safety brake toggle.
     */
    public synchronized boolean toggleTurbineBrake(double currentWindSpeed) {
        boolean isBraked = "feathered_high_wind".equals(this.windTurbineState) ||
                "manual_shutdown".equals(this.windTurbineState);

        if (isBraked) {
            this.windTurbineState = "generating";
            this.windTurbineWatts = Math.round(currentWindSpeed * 7.5);
            this.windTurbineRpm = Math.round(currentWindSpeed * 10.0);
        } else {
            this.windTurbineState = "manual_shutdown";
            this.windTurbineWatts = 0.0;
            this.windTurbineRpm = 0.0;
        }
        recalculateNetPower();
        return !isBraked;
    }

    /**
     * ENCAPSULATION:
     * De-icing heating elements toggle with associated electrical load rebalancing.
     */
    public synchronized boolean toggleHeating() {
        this.heatingElementsActive = !this.heatingElementsActive;
        if (this.heatingElementsActive) {
            this.totalConsumptionWatts += 60.0;
        } else {
            this.totalConsumptionWatts = Math.max(30.0, this.totalConsumptionWatts - 60.0);
        }
        recalculateNetPower();
        return this.heatingElementsActive;
    }

    /**
     * ENCAPSULATION:
     * Recomputes real-time net power budget between renewable generation and station loads.
     */
    public synchronized void recalculateNetPower() {
        this.netPowerWatts = this.solarInputWatts + this.windTurbineWatts - this.totalConsumptionWatts;
    }

    /**
     * ENCAPSULATION:
     * Simulates electrochemical battery charging/discharging with bounded cell voltage curves.
     */
    public synchronized void updateBatteryState() {
        recalculateNetPower();
        double batteryDelta = (this.netPowerWatts / 800.0) * 0.08;
        this.batteryLevel = Math.min(100.0, Math.max(10.0, Math.round((this.batteryLevel + batteryDelta) * 10.0) / 10.0));
        this.batteryVoltage = Math.round((24.0 + (this.batteryLevel / 100.0) * 4.8) * 10.0) / 10.0;
    }

    // Standard Getters and Setters
    public double getBatteryLevel() { return batteryLevel; }
    public void setBatteryLevel(double batteryLevel) { this.batteryLevel = batteryLevel; }

    public double getBatteryVoltage() { return batteryVoltage; }
    public void setBatteryVoltage(double batteryVoltage) { this.batteryVoltage = batteryVoltage; }

    public double getBatteryCapacityAh() { return batteryCapacityAh; }
    public void setBatteryCapacityAh(double batteryCapacityAh) { this.batteryCapacityAh = batteryCapacityAh; }

    public double getSolarInputWatts() { return solarInputWatts; }
    public void setSolarInputWatts(double solarInputWatts) { this.solarInputWatts = solarInputWatts; }

    public double getWindTurbineRpm() { return windTurbineRpm; }
    public void setWindTurbineRpm(double windTurbineRpm) { this.windTurbineRpm = windTurbineRpm; }

    public double getWindTurbineWatts() { return windTurbineWatts; }
    public void setWindTurbineWatts(double windTurbineWatts) { this.windTurbineWatts = windTurbineWatts; }

    public String getWindTurbineState() { return windTurbineState; }
    public void setWindTurbineState(String windTurbineState) { this.windTurbineState = windTurbineState; }

    public double getAuxiliaryGeneratorWatts() { return auxiliaryGeneratorWatts; }
    public void setAuxiliaryGeneratorWatts(double auxiliaryGeneratorWatts) { this.auxiliaryGeneratorWatts = auxiliaryGeneratorWatts; }

    public String getAuxiliaryGeneratorState() { return auxiliaryGeneratorState; }
    public void setAuxiliaryGeneratorState(String auxiliaryGeneratorState) { this.auxiliaryGeneratorState = auxiliaryGeneratorState; }

    public boolean isHeatingElementsActive() { return heatingElementsActive; }
    public void setHeatingElementsActive(boolean heatingElementsActive) { this.heatingElementsActive = heatingElementsActive; }

    public double getTotalConsumptionWatts() { return totalConsumptionWatts; }
    public void setTotalConsumptionWatts(double totalConsumptionWatts) { this.totalConsumptionWatts = totalConsumptionWatts; }

    public double getNetPowerWatts() { return netPowerWatts; }
    public void setNetPowerWatts(double netPowerWatts) { this.netPowerWatts = netPowerWatts; }

    public double getHighWindCutoffThresholdKmh() { return highWindCutoffThresholdKmh; }
    public void setHighWindCutoffThresholdKmh(double highWindCutoffThresholdKmh) { this.highWindCutoffThresholdKmh = highWindCutoffThresholdKmh; }

    public boolean isHighWindHazard() { return isHighWindHazard; }
    public void setHighWindHazard(boolean highWindHazard) { isHighWindHazard = highWindHazard; }
}
