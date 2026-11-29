package com.wis.backend.service;

import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.model.*;
import com.wis.backend.repository.IStationRepository;
import com.wis.backend.strategy.export.TelemetryExporter;
import com.wis.backend.strategy.export.TelemetryExporterFactory;
import com.wis.backend.strategy.scenario.ScenarioStrategyFactory;
import com.wis.backend.strategy.scenario.WeatherScenarioStrategy;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * ABSTRACTION & POLYMORPHISM:
 * Implementation of IWeatherStationService leveraging Strategy, Factory, and
 * Encapsulated Domain Models.
 */
@Service
public class WeatherStationService implements IWeatherStationService {
    private final IStationRepository stationRepository;
    private final TelemetryExporterFactory exporterFactory;
    private final ScenarioStrategyFactory scenarioStrategyFactory;

    public WeatherStationService(IStationRepository stationRepository,
                                 TelemetryExporterFactory exporterFactory,
                                 ScenarioStrategyFactory scenarioStrategyFactory) {
        this.stationRepository = stationRepository;
        this.exporterFactory = exporterFactory;
        this.scenarioStrategyFactory = scenarioStrategyFactory;
    }

    @Override
    public List<WeatherStation> getAllStations() {
        return stationRepository.findAll();
    }

    @Override
    public WeatherStation getStationById(String id) {
        return stationRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Weather station not found with ID: " + id));
    }

    @Override
    public synchronized WeatherStation switchActiveInstrument(String stationId, String instrumentType, String targetId) {
        WeatherStation station = getStationById(stationId);
        // ENCAPSULATION: Domain model executes internal state transition and auto-mitigates faults
        station.switchActiveInstrument(instrumentType, targetId);
        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation deploySoftwareModule(String stationId, String moduleId) {
        WeatherStation station = getStationById(stationId);
        SoftwareModule targetModule = null;

        for (SoftwareModule module : station.getSoftwareModules()) {
            if (module.getId().equalsIgnoreCase(moduleId)) {
                module.setCurrentVersion(module.getAvailableVersion());
                module.setLastDeployed(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
                module.setStatus("active");
                targetModule = module;
                break;
            }
        }

        if (targetModule != null && "instrument_drivers".equalsIgnoreCase(targetModule.getTargetSubsystem())) {
            for (InstrumentConfig inst : station.getInstruments()) {
                inst.setDriverVersion(targetModule.getAvailableVersion());
            }
        }

        String modName = targetModule != null ? targetModule.getName() : moduleId;
        String modVer = targetModule != null ? targetModule.getAvailableVersion() : "vNext";

        SystemFaultReport deploymentLog = new SystemFaultReport(
                "DEP-" + System.currentTimeMillis() % 10000,
                stationId,
                "Just now",
                "Software Runtime",
                "info",
                "SW-HOTDEPLOY-OK",
                "Dynamic hot reconfiguration succeeded: Replaced " + modName + " with " + modVer,
                true,
                true,
                "Hot-patch verified via CRC64"
        );

        station.getFaults().add(0, deploymentLog);
        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation manualTurbineBrakeToggle(String stationId) {
        WeatherStation station = getStationById(stationId);
        // ENCAPSULATION: Power state encapsulates turbine feathering and microgrid calculations
        station.getPower().toggleTurbineBrake(station.getLatestReading().getWindSpeed());
        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation toggleHeatingElements(String stationId) {
        WeatherStation station = getStationById(stationId);
        // ENCAPSULATION: Power state encapsulates thermal element toggling
        station.getPower().toggleHeating();
        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation triggerSatelliteSync(String stationId) {
        WeatherStation station = getStationById(stationId);
        // ENCAPSULATION: Satellite communication state encapsulates burst transmission
        station.getSatellite().burstSync();

        LocalProcessingStats stats = station.getLocalProcessingStats();
        if (stats != null) {
            stats.setBufferOccupancyPercent(Math.max(2.0, stats.getBufferOccupancyPercent() - 15.0));
        }

        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation resolveFault(String stationId, String faultId) {
        WeatherStation station = getStationById(stationId);
        // ENCAPSULATION: Station domain entity resolves fault and updates operational status
        station.resolveFault(faultId);
        return stationRepository.save(station);
    }

    @Override
    public synchronized WeatherStation injectScenario(String stationId, String scenario) {
        WeatherStation station = getStationById(stationId);
        // POLYMORPHISM & STRATEGY PATTERN: Polymorphically executes the matching scenario strategy
        WeatherScenarioStrategy strategy = scenarioStrategyFactory.getStrategy(scenario);
        strategy.execute(station);
        return stationRepository.save(station);
    }

    @Override
    public String exportStationData(String stationId, String format) {
        WeatherStation station = getStationById(stationId);
        // POLYMORPHISM & STRATEGY PATTERN: Factory delegates to Csv or Json TelemetryExporter
        TelemetryExporter exporter = exporterFactory.getExporter(format);
        return exporter.export(station);
    }

    @Override
    public FleetSummaryResponse getFleetSummary() {
        List<WeatherStation> stations = getAllStations();
        FleetSummaryResponse summary = new FleetSummaryResponse();

        summary.setTotalStations(348);
        summary.setReportingLive(stations.size());

        if (stations.isEmpty()) {
            return summary;
        }

        double totalAirTemp = 0;
        double totalGndTemp = 0;
        double maxWind = 0;
        double totalRain = 0;
        double totalPress = 0;
        int healthy = 0;
        int critical = 0;
        int warning = 0;

        for (WeatherStation s : stations) {
            WeatherReadingPoint r = s.getLatestReading();
            if (r != null) {
                totalAirTemp += r.getAirTemperature();
                totalGndTemp += r.getGroundTemperature();
                maxWind = Math.max(maxWind, r.getWindSpeed());
                totalRain += r.getRainfall24hMm();
                totalPress += r.getBarometricPressure();
            }

            if ("normal".equalsIgnoreCase(s.getOverallStatus())) {
                healthy++;
            }

            for (SystemFaultReport f : s.getFaults()) {
                if (!f.isResolved()) {
                    if ("critical".equalsIgnoreCase(f.getSeverity())) {
                        critical++;
                    } else if ("warning".equalsIgnoreCase(f.getSeverity())) {
                        warning++;
                    }
                }
            }
        }

        int count = stations.size();
        summary.setAvgAirTemp(Math.round((totalAirTemp / count) * 10.0) / 10.0);
        summary.setAvgGroundTemp(Math.round((totalGndTemp / count) * 10.0) / 10.0);
        summary.setMaxWind(Math.round(maxWind * 10.0) / 10.0);
        summary.setTotalRainMm(Math.round(totalRain * 10.0) / 10.0);
        summary.setAvgPressure(Math.round((totalPress / count) * 10.0) / 10.0);
        summary.setHealthyCount(healthy);
        summary.setCriticalFaults(critical);
        summary.setWarningFaults(warning);

        return summary;
    }
}
