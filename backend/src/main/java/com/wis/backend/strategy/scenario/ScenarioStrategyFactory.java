package com.wis.backend.strategy.scenario;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * FACTORY PATTERN:
 * Encapsulates the discovery and instantiation of WeatherScenarioStrategy handlers.
 */
@Component
public class ScenarioStrategyFactory {
    private final Map<String, WeatherScenarioStrategy> strategyMap;

    public ScenarioStrategyFactory(List<WeatherScenarioStrategy> strategies) {
        this.strategyMap = strategies.stream()
                .collect(Collectors.toMap(
                        s -> s.getScenarioName().toLowerCase(),
                        Function.identity()
                ));
    }

    public WeatherScenarioStrategy getStrategy(String scenario) {
        if (scenario == null) {
            throw new IllegalArgumentException("Scenario name cannot be null");
        }
        WeatherScenarioStrategy strategy = strategyMap.get(scenario.toLowerCase().trim());
        if (strategy == null) {
            throw new NoSuchElementException("Unknown scenario: " + scenario + ". Available: " + strategyMap.keySet());
        }
        return strategy;
    }
}
