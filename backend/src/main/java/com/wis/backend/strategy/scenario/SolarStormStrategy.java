package com.wis.backend.strategy.scenario;

import com.wis.backend.model.SatelliteCommunicationState;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

/**
 * POLYMORPHISM:
 * Solar geomagnetic storm scenario strategy disrupting satellite SNR.
 */
@Component("solar_storm")
public class SolarStormStrategy implements WeatherScenarioStrategy {

    @Override
    public String getScenarioName() {
        return "solar_storm";
    }

    @Override
    public String describe() {
        return "Simulates geomagnetic RF interference degrading satellite SNR and queuing uplink packets.";
    }

    @Override
    public void execute(WeatherStation station) {
        SatelliteCommunicationState sat = station.getSatellite();
        if (sat != null) {
            sat.setLinkStatus("degraded");
            sat.setSnrDb(6.8);
            sat.setSignalStrengthDbm(-96.0);
            sat.setQueuedPackets(sat.getQueuedPackets() + 8);
        }
    }
}
