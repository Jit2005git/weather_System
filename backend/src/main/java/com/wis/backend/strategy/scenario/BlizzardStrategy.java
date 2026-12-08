package com.wis.backend.strategy.scenario;

import com.wis.backend.model.WeatherReadingPoint;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM:
 * Arctic blizzard scenario strategy.
 */
@Component("blizzard")
public class BlizzardStrategy implements WeatherScenarioStrategy {

    @Override
    public String getScenarioName() {
        return "blizzard";
    }

    @Override
    public String describe() {
        return "Simulates an arctic blizzard (-28.4 C, 64 km/h wind) with anti-icing heating load.";
    }

    @Override
    public void execute(WeatherStation station) {
        WeatherReadingPoint reading = station.getLatestReading();
        reading.setAirTemperature(-28.4);
        reading.setGroundTemperature(-21.0);
        reading.setWindSpeed(64.0);
        reading.setBarometricPressure(972.4);
        reading.setRainfall24hMm(Math.round((reading.getRainfall24hMm() + 14.5) * 10.0) / 10.0);
        reading.setSunshineWattsM2(15.0);

        station.getPower().setHeatingElementsActive(true);
        station.getPower().setTotalConsumptionWatts(station.getPower().getTotalConsumptionWatts() + 60.0);
        station.getPower().recalculateNetPower();
    }
}
