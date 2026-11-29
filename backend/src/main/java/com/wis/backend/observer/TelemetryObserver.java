package com.wis.backend.observer;

import com.wis.backend.model.WeatherStation;

/**
 * ABSTRACTION & OBSERVER PATTERN:
 * Observer listener interface receiving asynchronous telemetry drift and fault notifications.
 */
public interface TelemetryObserver {
    void onTelemetryUpdated(WeatherStation station);
}
