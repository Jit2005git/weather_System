package com.wis.backend.strategy.export;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.NoSuchElementException;

/**
 * FACTORY PATTERN:
 * Decouples client callers from concrete TelemetryExporter implementations.
 */
@Component
public class TelemetryExporterFactory {
    private final JsonTelemetryExporter jsonExporter;
    private final CsvTelemetryExporter csvExporter;

    public TelemetryExporterFactory(JsonTelemetryExporter jsonExporter, CsvTelemetryExporter csvExporter) {
        this.jsonExporter = jsonExporter;
        this.csvExporter = csvExporter;
    }

    public TelemetryExporter getExporter(String format) {
        if (format == null || format.trim().isEmpty() || "json".equalsIgnoreCase(format)) {
            return jsonExporter;
        } else if ("csv".equalsIgnoreCase(format)) {
            return csvExporter;
        }
        throw new NoSuchElementException("Unsupported telemetry export format: " + format + ". Supported: json, csv");
    }
}
