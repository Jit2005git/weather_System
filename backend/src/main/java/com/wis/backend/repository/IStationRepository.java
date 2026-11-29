package com.wis.backend.repository;

import com.wis.backend.model.WeatherStation;

import java.util.List;
import java.util.Optional;

/**
 * ABSTRACTION:
 * Interface decoupling persistence details from business service layers.
 */
public interface IStationRepository {
    List<WeatherStation> findAll();
    Optional<WeatherStation> findById(String id);
    WeatherStation save(WeatherStation station);
    boolean existsById(String id);
}
