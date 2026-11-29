package com.wis.backend.strategy.export;

import com.wis.backend.model.WeatherStation;

/**
 * ABSTRACTION & STRATEGY PATTERN:
 * Common interface for polymorphic telemetry dataset exporters.
 */
public interface TelemetryExporter {
    String export(WeatherStation station);
    String getContentType();
    String getFileExtension();
}
