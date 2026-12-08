package com.wis.backend.strategy.scenario;

import com.wis.backend.model.WeatherReadingPoint;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM:
 * Arid heatwave scenario strategy.
 */
@Component("heatwave")
public class HeatwaveStrategy implements WeatherScenarioStrategy {

    @Override
    public String getScenarioName() {
        return "heatwave";
    }

    @Override
    public String describe() {
        return "Simulates an intense heatwave (36.8 C, 980 W/m2 irradiance) with peak solar harvesting.";
    }

    @Override
    public void execute(WeatherStation station) {
        WeatherReadingPoint reading = station.getLatestReading();
        reading.setAirTemperature(36.8);
        reading.setGroundTemperature(44.2);
        reading.setSunshineWattsM2(980.0);
        reading.setBarometricPressure(1022.0);
        reading.setWindSpeed(12.0);

        station.getPower().setSolarInputWatts(680.0);
        station.getPower().setHeatingElementsActive(false);
        station.getPower().setBatteryLevel(Math.min(100.0, station.getPower().getBatteryLevel() + 5.0));
        station.getPower().recalculateNetPower();
    }
}
