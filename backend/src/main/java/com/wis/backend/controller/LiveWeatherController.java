package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.model.WeatherStation;
import com.wis.backend.service.IWeatherStationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ABSTRACTION:
 * Exposes live Open-Meteo meteorological API synchronization and India-focused geocoding search.
 */
@RestController
@RequestMapping("/api/weather")
@Tag(name = "Live External Weather API Integration", description = "Synchronize stations with real-time Open-Meteo meteorological data and search any location in India")
public class LiveWeatherController {
    private final IWeatherStationService weatherStationService;

    public LiveWeatherController(IWeatherStationService weatherStationService) {
        this.weatherStationService = weatherStationService;
    }

    @PostMapping("/sync")
    @Operation(summary = "Sync all stations with live Open-Meteo API", description = "Fetches real-time meteorological telemetry and 24h history for every station's GPS coordinates")
    public ResponseEntity<ApiResponse<List<WeatherStation>>> syncAllStations() {
        List<WeatherStation> updated = weatherStationService.syncAllStationsWithLiveWeather();
        return ResponseEntity.ok(ApiResponse.success("Synchronized live Open-Meteo telemetry across " + updated.size() + " Indian stations.", updated));
    }

    @GetMapping("/search")
    @Operation(summary = "Search locations in India", description = "Queries Open-Meteo Geocoding API (default countryCode=IN) to resolve any city, hill station, or town in India")
    public ResponseEntity<ApiResponse<List<LocationSearchResult>>> searchLocations(
            @RequestParam String query,
            @RequestParam(defaultValue = "IN") String country) {
        List<LocationSearchResult> results = weatherStationService.searchWeatherLocations(query, country);
        return ResponseEntity.ok(ApiResponse.success("Found " + results.size() + " matching locations.", results));
    }
}
