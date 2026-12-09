package com.wis.backend.controller;

import com.wis.backend.dto.AdminManualEntryRequest;
import com.wis.backend.dto.ApiResponse;
import com.wis.backend.model.SystemUser;
import com.wis.backend.service.IAuthService;
import com.wis.backend.service.IWeatherStationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ABSTRACTION & RBAC:
 * Administrative manual governance controller (System Administrator only)
 * plus role manual data-entry specifications metadata endpoint.
 */
@RestController
@RequestMapping("/api/admin")
@Tag(name = "System Administration & Role Specifications", description = "System Administrator manual entry for fleet provisioning, RBAC clearance governance, and role specifications")
public class AdminController {
    private final IWeatherStationService weatherStationService;
    private final IAuthService authService;

    public AdminController(IWeatherStationService weatherStationService, IAuthService authService) {
        this.weatherStationService = weatherStationService;
        this.authService = authService;
    }

    @PostMapping("/manual-entry")
    @Operation(summary = "Submit executive governance manual entry (System Administrator only)", description = "Provisions new stations with explicit operator ownership, updates user RBAC clearance/jurisdiction, or records manual security audit directives")
    public ResponseEntity<ApiResponse<Map<String, Object>>> submitManualEntry(
            @RequestBody AdminManualEntryRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        SystemUser actor = authService.resolveActor(authHeader, userEmail);
        Map<String, Object> result = weatherStationService.submitAdminManualEntry(request, actor);
        return ResponseEntity.ok(ApiResponse.success(String.valueOf(result.getOrDefault("message", "Administrative entry committed.")), result));
    }

    @GetMapping("/role-specs")
    @Operation(summary = "Get manual data-entry specifications for all 4 roles", description = "Documents allowed inputs, validation bounds, and ownership rules for each role")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getRoleSpecs() {
        List<Map<String, Object>> specs = List.of(
                buildSpec("station_operator", "Weather Station Operator", "PATCH /api/stations/{id}/data",
                        "Assigned station only (ownership enforced)",
                        List.of("airTemperature (-80..70 C)", "groundTemperature (-80..85 C)", "barometricPressure (500..1100 hPa)",
                                "windSpeed (0..250 km/h)", "windDirection (0..360 deg)", "sunshineWattsM2 (0..1500 W/m2)",
                                "rainfall24hMm (0..1200 mm)", "elevationM (-50..9000 m)", "calibrationNote")),
                buildSpec("maintenance_engineer", "Maintenance Engineer", "POST /api/stations/{id}/maintenance/entry",
                        "Maintenance Engineer clearance (LEVEL-3)",
                        List.of("instrumentHealth (operational/degraded/fault/offline)", "sampleRateHz (0.1..50 Hz)",
                                "highWindCutoffThresholdKmh (30..180 km/h)", "signalStrengthDbm (-140..-30 dBm)",
                                "snrDb (0..40 dB)", "transmissionBitrateKbps (0.3..1000 kbps)", "faultReport (subsystem, severity, code, message, remediationAction)")),
                buildSpec("data_manager", "Data Manager", "POST /api/stations/{id}/archive/entry",
                        "Data Manager clearance (LEVEL-3)",
                        List.of("timeLabel", "qcFlag (QC-1 Verified / QC-2 Interpolated / QC-3 Corrected)",
                                "airTemperature", "groundTemperature", "barometricPressure", "windSpeed", "windDirection",
                                "sunshineWattsM2", "rainfall24hMm", "rawSampleCount (>=1)", "filteredNoiseCount (>=0)", "archiveNote")),
                buildSpec("system_administrator", "System Administrator", "POST /api/admin/manual-entry",
                        "System Administrator executive clearance (LEVEL-4)",
                        List.of("PROVISION_STATION (code, name, state, region, terrain, lat/lon, elevation, assignedOperatorEmail)",
                                "UPDATE_USER_ACCESS (targetUserEmail, clearanceLevel, assignedJurisdiction, title)",
                                "LOG_AUDIT_DIRECTIVE (auditAction, auditSubsystem, auditStatus)"))
        );
        return ResponseEntity.ok(ApiResponse.success(specs));
    }

    private Map<String, Object> buildSpec(String role, String roleLabel, String endpoint, String rule, List<String> fields) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("role", role);
        m.put("roleLabel", roleLabel);
        m.put("endpoint", endpoint);
        m.put("authorizationRule", rule);
        m.put("specifications", fields);
        return m;
    }
}
