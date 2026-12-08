package com.wis.backend.dto;

public class FleetSummaryResponse {
    private int totalStations;
    private int reportingLive;
    private int statesCovered;
    private int liveSyncedCount;
    private double avgAirTemp;
    private double avgGroundTemp;
    private double maxWind;
    private double totalRainMm;
    private double avgPressure;
    private int healthyCount;
    private int criticalFaults;
    private int warningFaults;

    public FleetSummaryResponse() {}

    public int getTotalStations() { return totalStations; }
    public void setTotalStations(int totalStations) { this.totalStations = totalStations; }

    public int getReportingLive() { return reportingLive; }
    public void setReportingLive(int reportingLive) { this.reportingLive = reportingLive; }

    public int getStatesCovered() { return statesCovered; }
    public void setStatesCovered(int statesCovered) { this.statesCovered = statesCovered; }

    public int getLiveSyncedCount() { return liveSyncedCount; }
    public void setLiveSyncedCount(int liveSyncedCount) { this.liveSyncedCount = liveSyncedCount; }

    public double getAvgAirTemp() { return avgAirTemp; }
    public void setAvgAirTemp(double avgAirTemp) { this.avgAirTemp = avgAirTemp; }

    public double getAvgGroundTemp() { return avgGroundTemp; }
    public void setAvgGroundTemp(double avgGroundTemp) { this.avgGroundTemp = avgGroundTemp; }

    public double getMaxWind() { return maxWind; }
    public void setMaxWind(double maxWind) { this.maxWind = maxWind; }

    public double getTotalRainMm() { return totalRainMm; }
    public void setTotalRainMm(double totalRainMm) { this.totalRainMm = totalRainMm; }

    public double getAvgPressure() { return avgPressure; }
    public void setAvgPressure(double avgPressure) { this.avgPressure = avgPressure; }

    public int getHealthyCount() { return healthyCount; }
    public void setHealthyCount(int healthyCount) { this.healthyCount = healthyCount; }

    public int getCriticalFaults() { return criticalFaults; }
    public void setCriticalFaults(int criticalFaults) { this.criticalFaults = criticalFaults; }

    public int getWarningFaults() { return warningFaults; }
    public void setWarningFaults(int warningFaults) { this.warningFaults = warningFaults; }
}
