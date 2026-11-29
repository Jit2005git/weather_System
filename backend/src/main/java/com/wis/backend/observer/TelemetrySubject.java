package com.wis.backend.observer;

import com.wis.backend.model.WeatherStation;

/**
 * ABSTRACTION & OBSERVER PATTERN:
 * Subject interface for managing telemetry subscribers.
 */
public interface TelemetrySubject {
    void registerObserver(TelemetryObserver observer);
    void removeObserver(TelemetryObserver observer);
    void notifyObservers(WeatherStation station);
}
