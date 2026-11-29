package com.wis.backend.dto;

public class ScenarioRequest {
    private String scenario; // high_wind_gale, sensor_failure, blizzard, heatwave, solar_storm

    public ScenarioRequest() {}

    public ScenarioRequest(String scenario) {
        this.scenario = scenario;
    }

    public String getScenario() { return scenario; }
    public void setScenario(String scenario) { this.scenario = scenario; }
}
