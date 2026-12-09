package com.wis.backend.service;

import com.wis.backend.dto.AdminManualEntryRequest;
import com.wis.backend.dto.CreateStationRequest;
import com.wis.backend.dto.DataArchiveEntryRequest;
import com.wis.backend.dto.EditStationDataRequest;
import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.dto.MaintenanceEntryRequest;
import com.wis.backend.dto.SelectIndianStationRequest;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.WeatherStation;

import java.util.List;
import java.util.Map;

/**
 * ABSTRACTION:
 * Core business service interface for Pan-India weather stations, live weather API sync, and edge telemetry operations.
 */
public interface IWeatherStationService {
    List<WeatherStation> getAllStations();
    List<WeatherStation> getIndianStations(String state, String terrain, String query);
    List<String> getIndianStates();
    WeatherStation getStationById(String id);
    WeatherStation createStation(CreateStationRequest request);
    WeatherStation createStation(CreateStationRequest request, SystemUser actor);
    WeatherStation selectOrCreateIndianStation(SelectIndianStationRequest request);
    WeatherStation selectOrCreateIndianStation(SelectIndianStationRequest request, SystemUser actor);
    WeatherStation editStationData(String stationId, EditStationDataRequest request, SystemUser actor);
    WeatherStation submitMaintenanceEntry(String stationId, MaintenanceEntryRequest request, SystemUser actor);
    WeatherStation submitArchiveEntry(String stationId, DataArchiveEntryRequest request, SystemUser actor);
    Map<String, Object> submitAdminManualEntry(AdminManualEntryRequest request, SystemUser actor);
    WeatherStation reassignStationOperator(String stationId, String targetOperatorEmail, SystemUser actor);
    WeatherStation switchActiveInstrument(String stationId, String instrumentType, String targetId);
    WeatherStation deploySoftwareModule(String stationId, String moduleId);
    WeatherStation manualTurbineBrakeToggle(String stationId);
    WeatherStation toggleHeatingElements(String stationId);
    WeatherStation triggerSatelliteSync(String stationId);
    WeatherStation resolveFault(String stationId, String faultId);
    WeatherStation injectScenario(String stationId, String scenario);
    WeatherStation syncStationWithLiveWeather(String stationId);
    List<WeatherStation> syncAllStationsWithLiveWeather();
    List<LocationSearchResult> searchWeatherLocations(String query);
    List<LocationSearchResult> searchWeatherLocations(String query, String countryCode);
    String exportStationData(String stationId, String format);
    FleetSummaryResponse getFleetSummary();
}
