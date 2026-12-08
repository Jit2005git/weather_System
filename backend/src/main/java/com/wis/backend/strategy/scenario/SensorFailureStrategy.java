package com.wis.backend.strategy.scenario;

import com.wis.backend.model.InstrumentConfig;
import com.wis.backend.model.SystemFaultReport;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM:
 * Primary sensor transducer failure scenario strategy.
 */
@Component("sensor_failure")
public class SensorFailureStrategy implements WeatherScenarioStrategy {

    @Override
    public String getScenarioName() {
        return "sensor_failure";
    }

    @Override
    public String describe() {
        return "Injects a primary anemometer transducer fault requiring standby instrument cutover.";
    }

    @Override
    public void execute(WeatherStation station) {
        for (InstrumentConfig inst : station.getInstruments()) {
            if ("wind_speed".equalsIgnoreCase(inst.getType()) && !inst.isBackup()) {
                inst.setHealth("fault");
                inst.setErrorCount(inst.getErrorCount() + 5);
                inst.setNotes("Transducer failure: signal loss on channel A/B");
            }
        }

        SystemFaultReport sensorFault = new SystemFaultReport(
                "FLT-FAIL-" + System.currentTimeMillis() % 10000,
                station.getId(),
                "Just now",
                "Instruments",
                "critical",
                "INST-ANEMO-LOST",
                "Primary Ultrasonic Anemometer unresponsive. Missing periodic sample frames.",
                false,
                false,
                "Use Maintenance System to switch to secondary mechanical cup anemometer"
        );

        station.getFaults().add(0, sensorFault);
        station.setOverallStatus("critical");
    }
}
