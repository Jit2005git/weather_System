package com.wis.backend.strategy.scenario;

import com.wis.backend.model.WeatherStation;

/**
 * ABSTRACTION & STRATEGY PATTERN:
 * Strategy interface for injecting meteorological extreme events and faults into stations.
 */
public interface WeatherScenarioStrategy {
    String getScenarioName();
    String describe();
    void execute(WeatherStation station);
}
