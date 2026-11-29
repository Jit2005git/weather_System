package com.wis.backend.observer;

import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * OBSERVER PATTERN (Subject):
 * Central dispatcher notifying registered observers upon station state changes.
 */
@Component
public class StationTelemetryPublisher implements TelemetrySubject {
    private final List<TelemetryObserver> observers = new CopyOnWriteArrayList<>();

    public StationTelemetryPublisher(List<TelemetryObserver> initialObservers) {
        if (initialObservers != null) {
            this.observers.addAll(initialObservers);
        }
    }

    @Override
    public void registerObserver(TelemetryObserver observer) {
        if (observer != null && !observers.contains(observer)) {
            observers.add(observer);
        }
    }

    @Override
    public void removeObserver(TelemetryObserver observer) {
        observers.remove(observer);
    }

    @Override
    public void notifyObservers(WeatherStation station) {
        for (TelemetryObserver observer : observers) {
            try {
                observer.onTelemetryUpdated(station);
            } catch (Exception ignored) {
                // Keep notification loop resilient
            }
        }
    }
}
