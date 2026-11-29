package com.wis.backend.observer;

import com.wis.backend.model.WeatherStation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * OBSERVER PATTERN (Concrete Observer):
 * Listens for critical/warning state shifts and records diagnostic telemetry traces.
 */
@Component
public class DiagnosticsTelemetryObserver implements TelemetryObserver {
    private static final Logger logger = LoggerFactory.getLogger(DiagnosticsTelemetryObserver.class);

    @Override
    public void onTelemetryUpdated(WeatherStation station) {
        if ("critical".equalsIgnoreCase(station.getOverallStatus()) ||
                "warning".equalsIgnoreCase(station.getOverallStatus())) {
            logger.debug("[TELEMETRY ALERT OBSERVER] Station {} ({}): Status {}, Wind {} km/h, Temp {}°C",
                    station.getId(), station.getName(), station.getOverallStatus(),
                    station.getLatestReading().getWindSpeed(), station.getLatestReading().getAirTemperature());
        }
    }
}
