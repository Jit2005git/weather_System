package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.service.IWeatherStationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * ABSTRACTION:
 * Depends on IWeatherStationService interface.
 */
@RestController
@RequestMapping("/api/fleet")
@Tag(name = "Fleet Analytics & Overview", description = "Aggregated national wilderness weather network metrics and health indicators")
public class FleetController {
    private final IWeatherStationService weatherStationService;

    public FleetController(IWeatherStationService weatherStationService) {
        this.weatherStationService = weatherStationService;
    }

    @GetMapping("/summary")
    @Operation(summary = "Get fleet summary metrics", description = "Returns aggregated statistics including total stations (348), active reporting, average temperatures, max wind, and fault counts")
    public ResponseEntity<ApiResponse<FleetSummaryResponse>> getFleetSummary() {
        return ResponseEntity.ok(ApiResponse.success(weatherStationService.getFleetSummary()));
    }
}
