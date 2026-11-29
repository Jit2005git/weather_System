package com.wis.backend.service;

import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.model.WeatherStation;

import java.util.List;

/**
 * ABSTRACTION:
 * Core business service interface for weather stations and edge telemetry operations.
 */
public interface IWeatherStationService {
    List<WeatherStation> getAllStations();
    WeatherStation getStationById(String id);
    WeatherStation switchActiveInstrument(String stationId, String instrumentType, String targetId);
    WeatherStation deploySoftwareModule(String stationId, String moduleId);
    WeatherStation manualTurbineBrakeToggle(String stationId);
    WeatherStation toggleHeatingElements(String stationId);
    WeatherStation triggerSatelliteSync(String stationId);
    WeatherStation resolveFault(String stationId, String faultId);
    WeatherStation injectScenario(String stationId, String scenario);
    String exportStationData(String stationId, String format);
    FleetSummaryResponse getFleetSummary();
}
