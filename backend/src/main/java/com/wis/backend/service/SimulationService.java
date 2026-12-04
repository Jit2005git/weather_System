package com.wis.backend.service;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.model.*;
import com.wis.backend.observer.StationTelemetryPublisher;
import com.wis.backend.repository.IStationRepository;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * ABSTRACTION & OBSERVER PATTERN:
 * Implements ISimulationService, publishes telemetry state changes,
 * and schedules periodic live Open-Meteo weather refreshes.
 */
@Service
public class SimulationService implements ISimulationService {
    private static final Logger logger = LoggerFactory.getLogger(SimulationService.class);

    private final IStationRepository stationRepository;
    private final StationTelemetryPublisher telemetryPublisher;
    private final IWeatherStationService weatherStationService;
    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> scheduledTask;

    private final AtomicBoolean isSimulating;
    private final AtomicInteger simulationSpeed;
    private final boolean liveWeatherSyncOnStartup;

    public SimulationService(IStationRepository stationRepository,
                             StationTelemetryPublisher telemetryPublisher,
                             IWeatherStationService weatherStationService,
                             @Value("${wis.simulation.enabled:true}") boolean enabled,
                             @Value("${wis.simulation.initial-speed:1}") int speed,
                             @Value("${wis.weather.sync-on-startup:true}") boolean liveWeatherSyncOnStartup) {
        this.stationRepository = stationRepository;
        this.telemetryPublisher = telemetryPublisher;
        this.weatherStationService = weatherStationService;
        this.isSimulating = new AtomicBoolean(enabled);
        this.simulationSpeed = new AtomicInteger(Math.max(1, speed));
        this.liveWeatherSyncOnStartup = liveWeatherSyncOnStartup;
    }

    @Override
    @PostConstruct
    public synchronized void start() {
        rescheduleTask();
        logger.info("WIS Autonomous Simulation Engine initialized. Active: {}, Speed: {}x", isSimulating.get(), simulationSpeed.get());

        if (liveWeatherSyncOnStartup) {
            CompletableFuture.runAsync(() -> {
                try {
                    weatherStationService.syncAllStationsWithLiveWeather();
                    logger.info("Initial live Open-Meteo weather API sync completed for all stations.");
                } catch (Exception e) {
                    logger.warn("Initial live weather sync skipped: {}", e.getMessage());
                }
            });
        }
    }

    @Scheduled(fixedDelay = 300000, initialDelay = 300000)
    public void scheduledLiveWeatherRefresh() {
        if (liveWeatherSyncOnStartup) {
            try {
                weatherStationService.syncAllStationsWithLiveWeather();
            } catch (Exception e) {
                logger.warn("Periodic live weather refresh failed: {}", e.getMessage());
            }
        }
    }

    @Override
    @PreDestroy
    public synchronized void shutdown() {
        if (scheduledTask != null) {
            scheduledTask.cancel(true);
        }
        scheduler.shutdown();
    }

    @Override
    public synchronized void setSimulating(boolean simulating) {
        this.isSimulating.set(simulating);
        rescheduleTask();
    }

    @Override
    public synchronized void setSpeed(int speed) {
        this.simulationSpeed.set(Math.max(1, speed));
        rescheduleTask();
    }

    @Override
    public boolean isSimulating() {
        return isSimulating.get();
    }

    @Override
    public int getSpeed() {
        return simulationSpeed.get();
    }

    private synchronized void rescheduleTask() {
        if (scheduledTask != null && !scheduledTask.isCancelled()) {
            scheduledTask.cancel(false);
        }

        if (!isSimulating.get()) {
            return;
        }

        long periodMs = Math.max(200, 2000 / simulationSpeed.get());
        scheduledTask = scheduler.scheduleAtFixedRate(this::tickSimulation, periodMs, periodMs, TimeUnit.MILLISECONDS);
    }

    private void tickSimulation() {
        try {
            List<WeatherStation> stations = stationRepository.findAll();

            for (WeatherStation station : stations) {
                WeatherReadingPoint reading = station.getLatestReading();
                PowerSystemState power = station.getPower();
                SatelliteCommunicationState satellite = station.getSatellite();
                LocalProcessingStats stats = station.getLocalProcessingStats();

                if (reading == null || power == null) continue;

                // Micro-turbulence drift between live API polls
                double windJitter = (Math.random() - 0.49) * 1.4;
                double newWind = Math.max(0.5, Math.round((reading.getWindSpeed() + windJitter) * 10.0) / 10.0);

                if (newWind > power.getHighWindCutoffThresholdKmh()) {
                    power.engageHighWindCutoff();
                } else if (power.isHighWindHazard() && newWind < 58.0) {
                    power.disengageHighWindCutoff(newWind);
                }

                power.updateBatteryState();

                double pressJitter = (Math.random() - 0.5) * 0.1;
                double newPress = Math.round((reading.getBarometricPressure() + pressJitter) * 10.0) / 10.0;
                double tempJitter = (Math.random() - 0.5) * 0.1;
                double newAirTemp = Math.round((reading.getAirTemperature() + tempJitter) * 10.0) / 10.0;
                int dirJitter = (int) Math.round((Math.random() - 0.5) * 4.0);
                double newDir = (reading.getWindDirection() + dirJitter + 360) % 360;

                double rainIncrement = 0.0;
                if (newAirTemp > -5.0 && reading.getRainfall24hMm() > 0.0 && Math.random() > 0.7) {
                    rainIncrement = 0.1;
                }
                double newRain = Math.round((reading.getRainfall24hMm() + rainIncrement) * 10.0) / 10.0;

                reading.setTimestamp(Instant.now().toString());
                reading.setAirTemperature(newAirTemp);
                reading.setBarometricPressure(newPress);
                reading.setWindSpeed(newWind);
                reading.setWindDirection(newDir);
                reading.setWindDirectionCardinal(MockStationDataLoader.getCardinalDirection(newDir));
                reading.setRainfall24hMm(newRain);

                station.syncInstrumentReadingsFromLatest();

                if (satellite != null) {
                    satellite.decrementCountdown();
                }

                if (stats != null) {
                    stats.setSamplesProcessedToday(stats.getSamplesProcessedToday() + 1);
                }

                stationRepository.save(station);
                telemetryPublisher.notifyObservers(station);
            }
        } catch (Exception e) {
            logger.error("Simulation tick error: {}", e.getMessage(), e);
        }
    }
}
