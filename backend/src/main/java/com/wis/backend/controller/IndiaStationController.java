package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.SelectIndianStationRequest;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.WeatherStation;
import com.wis.backend.service.IAuthService;
import com.wis.backend.service.IWeatherStationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ABSTRACTION:
 * Dedicated REST controller for browsing, filtering by Indian State/UT,
 * and dynamically selecting or commissioning any weather station across India.
 */
@RestController
@RequestMapping("/api/india")
@Tag(name = "All-India Weather Station Directory", description = "Browse IMD/AWS stations across all Indian states and select any city or observatory in India")
public class IndiaStationController {
    private final IWeatherStationService weatherStationService;
    private final IAuthService authService;

    public IndiaStationController(IWeatherStationService weatherStationService, IAuthService authService) {
        this.weatherStationService = weatherStationService;
        this.authService = authService;
    }

    @GetMapping("/stations")
    @Operation(summary = "List or filter Indian weather stations", description = "Filters active Indian stations by state, terrain, or search query")
    public ResponseEntity<ApiResponse<List<WeatherStation>>> getIndianStations(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String terrain,
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(ApiResponse.success(weatherStationService.getIndianStations(state, terrain, query)));
    }

    @GetMapping("/states")
    @Operation(summary = "List covered Indian States & UTs", description = "Returns distinct sorted list of Indian States and Union Territories in the active station directory")
    public ResponseEntity<ApiResponse<List<String>>> getIndianStates() {
        return ResponseEntity.ok(ApiResponse.success(weatherStationService.getIndianStates()));
    }

    @PostMapping("/stations/select")
    @Operation(summary = "Select or commission any Indian weather station", description = "Selects an existing Indian station or provisions a new one at the given Indian coordinates and immediately fetches live weather")
    public ResponseEntity<ApiResponse<WeatherStation>> selectOrCreateStation(
            @RequestBody SelectIndianStationRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation station = weatherStationService.selectOrCreateIndianStation(request, actor);
        return ResponseEntity.ok(ApiResponse.success("Selected Indian weather station: " + station.getName() + " (" + station.getState() + ")", station));
    }
}
