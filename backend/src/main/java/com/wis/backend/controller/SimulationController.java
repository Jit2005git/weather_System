package com.wis.backend.controller;

import com.wis.backend.dto.ApiResponse;
import com.wis.backend.dto.SimulationSpeedRequest;
import com.wis.backend.service.ISimulationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * ABSTRACTION:
 * Depends on ISimulationService interface.
 */
@RestController
@RequestMapping("/api/simulation")
@Tag(name = "Simulation Engine Controls", description = "Control real-time sensor sampling, physics drift, and clock multipliers")
public class SimulationController {
    private final ISimulationService simulationService;

    public SimulationController(ISimulationService simulationService) {
        this.simulationService = simulationService;
    }

    @GetMapping("/status")
    @Operation(summary = "Get simulation status", description = "Returns whether sensor sampling is running and current speed multiplier")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus() {
        Map<String, Object> status = Map.of(
                "isSimulating", simulationService.isSimulating(),
                "simulationSpeed", simulationService.getSpeed()
        );
        return ResponseEntity.ok(ApiResponse.success(status));
    }

    @PostMapping("/toggle")
    @Operation(summary = "Toggle simulation sampling", description = "Pauses or resumes real-time sensor sampling and environmental drift")
    public ResponseEntity<ApiResponse<Boolean>> toggleSimulation(@RequestBody(required = false) Map<String, Boolean> payload) {
        boolean target;
        if (payload != null && payload.containsKey("enabled")) {
            target = payload.get("enabled");
        } else {
            target = !simulationService.isSimulating();
        }
        simulationService.setSimulating(target);
        return ResponseEntity.ok(ApiResponse.success("Simulation " + (target ? "resumed" : "paused"), target));
    }

    @PostMapping("/speed")
    @Operation(summary = "Set simulation speed", description = "Changes simulation rate multiplier (1x, 2x, 5x)")
    public ResponseEntity<ApiResponse<Integer>> setSpeed(@RequestBody SimulationSpeedRequest request) {
        simulationService.setSpeed(request.getSpeed());
        return ResponseEntity.ok(ApiResponse.success("Simulation speed set to " + request.getSpeed() + "x", request.getSpeed()));
    }
}
