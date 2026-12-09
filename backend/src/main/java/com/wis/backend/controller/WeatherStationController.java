package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.CreateStationRequest;
import com.wis.backend.dto.DataArchiveEntryRequest;
import com.wis.backend.dto.DeployModuleRequest;
import com.wis.backend.dto.EditStationDataRequest;
import com.wis.backend.dto.MaintenanceEntryRequest;
import com.wis.backend.dto.ScenarioRequest;
import com.wis.backend.dto.SwitchInstrumentRequest;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.WeatherStation;
import com.wis.backend.service.IAuthService;
import com.wis.backend.service.IWeatherStationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * ABSTRACTION & POLYMORPHISM:
 * REST Controller depending purely on the IWeatherStationService abstraction.
 */
@RestController
@RequestMapping("/api/stations")
@Tag(name = "Weather Station Telemetry & Edge Operations", description = "Real-time sensor telemetry, instrument switching, power microgrid controls, and satellite uplink sync")
public class WeatherStationController {
    private final IWeatherStationService weatherStationService;
    private final IAuthService authService;

    public WeatherStationController(IWeatherStationService weatherStationService, IAuthService authService) {
        this.weatherStationService = weatherStationService;
        this.authService = authService;
    }

    @GetMapping
    @Operation(summary = "Get all weather stations", description = "Retrieves live telemetry and configuration for all active wilderness stations")
    public ResponseEntity<ApiResponse<List<WeatherStation>>> getAllStations() {
        return ResponseEntity.ok(ApiResponse.success(weatherStationService.getAllStations()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get station by ID", description = "Retrieves comprehensive station details, 24h history, active instruments, and faults")
    public ResponseEntity<ApiResponse<WeatherStation>> getStationById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(weatherStationService.getStationById(id)));
    }

    @PostMapping
    @Operation(summary = "Add new weather station", description = "Provisions a new weather station at given GPS coordinates and immediately fetches live weather data")
    public ResponseEntity<ApiResponse<WeatherStation>> createStation(
            @RequestBody CreateStationRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation created = weatherStationService.createStation(request, actor);
        return ResponseEntity.ok(ApiResponse.success("Commissioned weather station " + created.getId() + " (" + created.getName() + ")", created));
    }

    @RequestMapping(value = "/{id}/data", method = {RequestMethod.PATCH, RequestMethod.PUT})
    @Operation(summary = "Edit station telemetry & metadata", description = "Permits editing station meteorological data STRICTLY by the Weather Station Operator assigned to that station")
    public ResponseEntity<ApiResponse<WeatherStation>> editStationData(
            @PathVariable String id,
            @RequestBody EditStationDataRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation updated = weatherStationService.editStationData(id, request, actor);
        return ResponseEntity.ok(ApiResponse.success("Telemetry data updated by assigned operator for " + updated.getName(), updated));
    }

    @PatchMapping("/{id}/operator")
    @Operation(summary = "Reassign station operator ownership", description = "Allows System Administrator to assign which Weather Station Operator owns this station")
    public ResponseEntity<ApiResponse<WeatherStation>> reassignStationOperator(
            @PathVariable String id,
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation updated = weatherStationService.reassignStationOperator(id, payload.get("operatorEmail"), actor);
        return ResponseEntity.ok(ApiResponse.success("Reassigned " + updated.getName() + " to " + updated.getAssignedOperatorEmail(), updated));
    }

    @PostMapping("/{id}/maintenance/entry")
    @Operation(summary = "Manual hardware & calibration entry (Maintenance Engineer only)", description = "Permits a Maintenance Engineer to log instrument calibration specs, power/satellite setpoints, or fault inspection reports")
    public ResponseEntity<ApiResponse<WeatherStation>> submitMaintenanceEntry(
            @PathVariable String id,
            @RequestBody MaintenanceEntryRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation updated = weatherStationService.submitMaintenanceEntry(id, request, actor);
        return ResponseEntity.ok(ApiResponse.success("Hardware maintenance specification recorded for " + updated.getName(), updated));
    }

    @PostMapping("/{id}/archive/entry")
    @Operation(summary = "Manual archival observation entry (Data Manager only)", description = "Permits a Data Manager to ingest a QC-verified historical observation point into the central station archive")
    public ResponseEntity<ApiResponse<WeatherStation>> submitArchiveEntry(
            @PathVariable String id,
            @RequestBody DataArchiveEntryRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        WeatherStation updated = weatherStationService.submitArchiveEntry(id, request, actor);
        return ResponseEntity.ok(ApiResponse.success("Archival observation record appended for " + updated.getName(), updated));
    }

    @PostMapping("/{id}/weather/sync")
    @Operation(summary = "Sync station with live weather API", description = "Fetches real-time Open-Meteo temperature, wind, pressure, solar radiation, and rainfall for this station")
    public ResponseEntity<ApiResponse<WeatherStation>> syncStationWeather(@PathVariable String id) {
        WeatherStation updated = weatherStationService.syncStationWithLiveWeather(id);
        return ResponseEntity.ok(ApiResponse.success("Synchronized live weather telemetry for " + updated.getName(), updated));
    }

    @PostMapping("/{id}/instruments/switch")
    @Operation(summary = "Switch active instrument", description = "Switches between primary and secondary backup instruments with automatic fault mitigation")
    public ResponseEntity<ApiResponse<WeatherStation>> switchInstrument(
            @PathVariable String id,
            @RequestBody SwitchInstrumentRequest request) {
        WeatherStation updated = weatherStationService.switchActiveInstrument(id, request.getInstrumentType(), request.getTargetId());
        return ResponseEntity.ok(ApiResponse.success("Switched active instrument to " + request.getTargetId(), updated));
    }

    @PostMapping("/{id}/software/deploy")
    @Operation(summary = "Deploy software module", description = "Remotely deploys signed patch / update to station subsystem (instrument drivers, power controller, etc.)")
    public ResponseEntity<ApiResponse<WeatherStation>> deploySoftwareModule(
            @PathVariable String id,
            @RequestBody DeployModuleRequest request) {
        WeatherStation updated = weatherStationService.deploySoftwareModule(id, request.getModuleId());
        return ResponseEntity.ok(ApiResponse.success("Successfully deployed module " + request.getModuleId() + " via satellite link", updated));
    }

    @PostMapping("/{id}/power/turbine-brake")
    @Operation(summary = "Toggle wind turbine brake", description = "Manual override or release of wind turbine aerodynamic feathering brake")
    public ResponseEntity<ApiResponse<WeatherStation>> toggleTurbineBrake(@PathVariable String id) {
        WeatherStation updated = weatherStationService.manualTurbineBrakeToggle(id);
        return ResponseEntity.ok(ApiResponse.success("Turbine state toggled to: " + updated.getPower().getWindTurbineState(), updated));
    }

    @PostMapping("/{id}/power/heating")
    @Operation(summary = "Toggle de-icing heating elements", description = "Toggles sub-zero heating elements for instruments and recalculates net power budget")
    public ResponseEntity<ApiResponse<WeatherStation>> toggleHeating(@PathVariable String id) {
        WeatherStation updated = weatherStationService.toggleHeatingElements(id);
        return ResponseEntity.ok(ApiResponse.success("De-icing heating active: " + updated.getPower().isHeatingElementsActive(), updated));
    }

    @PostMapping("/{id}/satellite/sync")
    @Operation(summary = "Force satellite burst telemetry sync", description = "Triggers immediate burst downlink/uplink of queued telemetry packets")
    public ResponseEntity<ApiResponse<WeatherStation>> triggerSatelliteSync(@PathVariable String id) {
        WeatherStation updated = weatherStationService.triggerSatelliteSync(id);
        return ResponseEntity.ok(ApiResponse.success("Burst telemetry downlink complete. All packets acknowledged by ground station.", updated));
    }

    @PostMapping("/{id}/faults/{faultId}/resolve")
    @Operation(summary = "Resolve diagnostic fault", description = "Marks a hardware or software fault report as resolved")
    public ResponseEntity<ApiResponse<WeatherStation>> resolveFault(
            @PathVariable String id,
            @PathVariable String faultId) {
        WeatherStation updated = weatherStationService.resolveFault(id, faultId);
        return ResponseEntity.ok(ApiResponse.success("Fault " + faultId + " marked as resolved.", updated));
    }

    @PostMapping("/{id}/simulate/scenario")
    @Operation(summary = "Inject simulation scenario", description = "Injects weather scenarios: high_wind_gale, sensor_failure, blizzard, heatwave, solar_storm")
    public ResponseEntity<ApiResponse<WeatherStation>> injectScenario(
            @PathVariable String id,
            @RequestBody ScenarioRequest request) {
        WeatherStation updated = weatherStationService.injectScenario(id, request.getScenario());
        return ResponseEntity.ok(ApiResponse.success("Injected scenario: " + request.getScenario(), updated));
    }

    @GetMapping(value = "/{id}/export", produces = {MediaType.APPLICATION_JSON_VALUE, "text/csv"})
    @Operation(summary = "Export 24h station archive", description = "Exports station 24h time-series telemetry in CSV or JSON format via Strategy Pattern")
    public ResponseEntity<String> exportStationArchive(
            @PathVariable String id,
            @RequestParam(defaultValue = "json") String format) {
        String exported = weatherStationService.exportStationData(id, format);
        String filename = "weather_station_" + id + "_24h." + format.toLowerCase();

        HttpHeaders headers = new HttpHeaders();
        if ("csv".equalsIgnoreCase(format)) {
            headers.setContentType(MediaType.parseMediaType("text/csv"));
        } else {
            headers.setContentType(MediaType.APPLICATION_JSON);
        }
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"");

        return ResponseEntity.ok().headers(headers).body(exported);
    }
}
