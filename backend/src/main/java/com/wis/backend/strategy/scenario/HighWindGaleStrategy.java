package com.wis.backend.strategy.scenario;

import com.wis.backend.model.PowerSystemState;
import com.wis.backend.model.SystemFaultReport;
import com.wis.backend.model.WeatherReadingPoint;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM:
 * High-wind gale scenario strategy.
 */
@Component("high_wind_gale")
public class HighWindGaleStrategy implements WeatherScenarioStrategy {

    @Override
    public String getScenarioName() {
        return "high_wind_gale";
    }

    @Override
    public String describe() {
        return "Injects an 89.4 km/h gale and triggers autonomous wind-turbine feathering cutoff.";
    }

    @Override
    public void execute(WeatherStation station) {
        double galeWind = 89.4;
        WeatherReadingPoint reading = station.getLatestReading();
        PowerSystemState power = station.getPower();

        reading.setWindSpeed(galeWind);
        reading.setWindDirection(290.0);
        reading.setWindDirectionCardinal("WNW");

        power.engageHighWindCutoff();

        SystemFaultReport galeFault = new SystemFaultReport(
                "GALE-" + System.currentTimeMillis() % 10000,
                station.getId(),
                "Just now",
                "Power System",
                "warning",
                "PWR-HIWIND-CUTOFF",
                "Severe Gale Alert (" + galeWind + " km/h > 75 km/h threshold). Wind generator automatically feathered & braked to prevent mechanical destruction.",
                false,
                true,
                "Automatic safety lockout active until wind subsides below 60 km/h"
        );

        station.getFaults().add(0, galeFault);
        station.recomputeOverallStatus();
    }
}
