package com.wis.backend.repository;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.model.WeatherStation;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * INHERITANCE / INTERFACE IMPLEMENTATION:
 * Implements IStationRepository using thread-safe concurrent in-memory store.
 */
@Repository
public class StationRepository implements IStationRepository {
    private final Map<String, WeatherStation> stations = new ConcurrentHashMap<>();

    public StationRepository() {
        List<WeatherStation> initialStations = MockStationDataLoader.loadInitialStations();
        for (WeatherStation station : initialStations) {
            stations.put(station.getId(), station);
        }
    }

    @Override
    public List<WeatherStation> findAll() {
        return new ArrayList<>(stations.values());
    }

    @Override
    public Optional<WeatherStation> findById(String id) {
        return Optional.ofNullable(stations.get(id));
    }

    @Override
    public WeatherStation save(WeatherStation station) {
        stations.put(station.getId(), station);
        return station;
    }

    @Override
    public boolean existsById(String id) {
        return stations.containsKey(id);
    }
}
