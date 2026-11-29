package com.wis.backend.strategy.export;

import com.wis.backend.model.WeatherStation;

/**
 * TEMPLATE METHOD PATTERN & ABSTRACTION:
 * Defines the skeleton of the export algorithm while allowing concrete exporters
 * to implement specific header, data row, and footer formatting.
 */
public abstract class AbstractTelemetryExporter implements TelemetryExporter {

    @Override
    public final String export(WeatherStation station) {
        if (station == null) {
            throw new IllegalArgumentException("Cannot export null station");
        }
        StringBuilder builder = new StringBuilder();
        appendHeader(builder, station);
        appendBody(builder, station);
        appendFooter(builder, station);
        return builder.toString();
    }

    protected abstract void appendHeader(StringBuilder builder, WeatherStation station);
    protected abstract void appendBody(StringBuilder builder, WeatherStation station);
    protected void appendFooter(StringBuilder builder, WeatherStation station) {
        // Default empty footer hook (can be overridden by subclasses)
    }
}
