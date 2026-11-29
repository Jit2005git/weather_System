package com.wis.backend.strategy.export;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * POLYMORPHISM & STRATEGY PATTERN:
 * Concrete exporter implementation generating structured JSON archives.
 */
@Component("jsonExporter")
public class JsonTelemetryExporter implements TelemetryExporter {
    private final ObjectMapper objectMapper;

    public JsonTelemetryExporter() {
        this.objectMapper = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    }

    @Override
    public String export(WeatherStation station) {
        Map<String, Object> export = new LinkedHashMap<>();
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("id", station.getId());
        meta.put("code", station.getCode());
        meta.put("name", station.getName());
        meta.put("coordinates", Map.of("lat", station.getLatitude(), "lng", station.getLongitude(), "elevation", station.getElevationM()));
        meta.put("terrain", station.getTerrain());
        meta.put("exportTimestamp", Instant.now().toString());

        export.put("stationMetadata", meta);
        export.put("currentReading", station.getLatestReading());
        export.put("history24h", station.getHistory24h());
        export.put("instruments", station.getInstruments());
        export.put("powerStatus", station.getPower());
        export.put("activeFaults", station.getFaults().stream().filter(f -> !f.isResolved()).toList());

        try {
            return objectMapper.writeValueAsString(export);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("JSON serialization error: " + e.getMessage(), e);
        }
    }

    @Override
    public String getContentType() {
        return "application/json";
    }

    @Override
    public String getFileExtension() {
        return "json";
    }
}
