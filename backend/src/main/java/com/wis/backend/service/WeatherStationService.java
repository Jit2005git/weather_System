package com.wis.backend.service;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.CreateStationRequest;
import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.model.*;
import com.wis.backend.observer.StationTelemetryPublisher;
import com.wis.backend.repository.IStationRepository;
import com.wis.backend.strategy.export.TelemetryExporter;
import com.wis.backend.strategy.export.TelemetryExporterFactory;
import com.wis.backend.strategy.scenario.ScenarioStrategyFactory;
import com.wis.backend.strategy.scenario.WeatherScenarioStrategy;
import com.wis.backend.weather.WeatherProviderClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * ABSTRACTION & POLYMORPHISM:
 * Implementation of IWeatherStationService leveraging Strategy, Factory, Observer,
 * Live Weather Provider Client, and Encapsulated Domain Models.
 */
@Service
public class WeatherStationService implements IWeatherStationService {
    private static final Logger logger = LoggerFactory.getLogger(WeatherStationService.class);

    private final IStationRepository stationRepository;
    private final TelemetryExporterFactory exporterFactory;
    private final ScenarioStrategyFactory scenarioStrategyFactory;
    private final WeatherProviderClient weatherProviderClient;
    private final StationTelemetryPublisher telemetryPublisher;
    private final IAuditLogService auditLogService;

    public WeatherStationService(IStationRepository stationRepository,
                                 TelemetryExporterFactory exporterFactory,
                                 ScenarioStrategyFactory scenarioStrategyFactory,
                                 WeatherProviderClient weatherProviderClient,
                                 StationTelemetryPublisher telemetryPublisher,
                                 IAuditLogService auditLogService) {
        this.stationRepository = stationRepository;
        this.exporterFactory = exporterFactory;
        this.scenarioStrategyFactory = scenarioStrategyFactory;
        this.weatherProviderClient = weatherProviderClient;
        this.telemetryPublisher = telemetryPublisher;
        this.auditLogService = auditLogService;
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
    public synchronized WeatherStation createStation(CreateStationRequest request) {
        if (request == null || request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Station name is required.");
        }

        int nextNumber = 101 + stationRepository.findAll().size();
        String id = "WS-" + nextNumber;
        while (stationRepository.existsById(id)) {
            nextNumber++;
            id = "WS-" + nextNumber;
        }

        String codePrefix = request.getName().replaceAll("[^A-Za-z]", "").toUpperCase();
        codePrefix = codePrefix.length() >= 4 ? codePrefix.substring(0, 4) : (codePrefix + "STN").substring(0, 4);
        String code = (request.getCode() != null && !request.getCode().isBlank())
                ? request.getCode().trim().toUpperCase()
                : codePrefix + "-" + nextNumber;

        WeatherStation station = new WeatherStation();
        station.setId(id);
        station.setCode(code);
        station.setName(request.getName().trim());
        station.setRegion(request.getRegion() != null && !request.getRegion().isBlank() ? request.getRegion().trim() : "Live Telemetry Network");
        station.setTerrain(request.getTerrain() != null && !request.getTerrain().isBlank() ? request.getTerrain().trim() : "Alpine Ridge");
        station.setLatitude(request.getLatitude());
        station.setLongitude(request.getLongitude());
        station.setElevationM(request.getElevationM());
        station.setInstalledDate(LocalDate.now().toString());
        station.setOverallStatus("normal");
        station.setInstruments(MockStationDataLoader.createDefaultInstruments(id));
        station.setSoftwareModules(MockStationDataLoader.createSoftwareModules());

        PowerSystemState power = new PowerSystemState();
        power.setBatteryLevel(92.0);
        power.setBatteryVoltage(28.4);
        power.setBatteryCapacityAh(320.0);
        power.setSolarInputWatts(320.0);
        power.setWindTurbineRpm(180.0);
        power.setWindTurbineWatts(110.0);
        power.setWindTurbineState("generating");
        power.setAuxiliaryGeneratorWatts(0.0);
        power.setAuxiliaryGeneratorState("standby");
        power.setHeatingElementsActive(false);
        power.setTotalConsumptionWatts(55.0);
        power.setHighWindCutoffThresholdKmh(75.0);
        power.setHighWindHazard(false);
        power.recalculateNetPower();
        station.setPower(power);

        SatelliteCommunicationState sat = new SatelliteCommunicationState();
        sat.setLinkStatus("connected");
        sat.setConstellation("Orbital-MetSat 4B");
        sat.setSignalStrengthDbm(-74.0);
        sat.setSnrDb(19.8);
        sat.setUplinkFrequencyMhz(401.65);
        sat.setDownlinkFrequencyMhz(468.82);
        sat.setLastUplinkTimestamp("Just now");
        sat.setNextPassCountdownSec(240);
        sat.setQueuedPackets(0);
        sat.setPacketsTransmittedTotal(120);
        sat.setTransmissionBitrateKbps(9.6);
        station.setSatellite(sat);

        station.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", 12.0, 10.5, 1013.2, 12.0, 180.0, "S", 250.0, 4.0, 0.0, 120, 0));
        station.setHistory24h(MockStationDataLoader.generate24hHistory(12.0, 1013.2, 12.0, 0.0));
        station.setLocalProcessingStats(new LocalProcessingStats(1440, 2, 6.0, 32.0));

        // Attempt immediate live weather sync from Open-Meteo
        try {
            WeatherProviderClient.WeatherFetchResult liveData = weatherProviderClient.fetchLiveWeather(
                    station.getLatitude(), station.getLongitude());
            if (request.getElevationM() == 0.0 && liveData.getElevationM() > 0) {
                station.setElevationM(liveData.getElevationM());
            }
            station.applyLiveWeather(liveData.getLatestReading(), liveData.getHistory24h(), liveData.getProviderName());
        } catch (Exception e) {
            logger.warn("Created station {} using baseline telemetry (live weather sync failed: {})", id, e.getMessage());
            station.syncInstrumentReadingsFromLatest();
        }

        stationRepository.save(station);
        auditLogService.recordLog("system_administrator", "System Administrator", "system.admin@gmail.com",
                "Commissioned live weather station " + id + " (" + station.getName() + ")", "Fleet Provisioning", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation switchActiveInstrument(String stationId, String instrumentType, String targetId) {
        WeatherStation station = getStationById(stationId);
        String switchedName = station.switchActiveInstrument(instrumentType, targetId);
        stationRepository.save(station);
        auditLogService.recordLog("maintenance_engineer", "Maintenance Engineer", "maintenance.engineer@gmail.com",
                "Switched " + instrumentType + " on " + stationId + " to " + (switchedName.isEmpty() ? targetId : switchedName),
                "Instrumentation Switchboard", "WARN");
        return station;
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
        stationRepository.save(station);
        auditLogService.recordLog("maintenance_engineer", "Maintenance Engineer", "maintenance.engineer@gmail.com",
                "Deployed OTA firmware patch " + moduleId + " (" + modVer + ") on " + stationId,
                "OTA Software Reconfiguration", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation manualTurbineBrakeToggle(String stationId) {
        WeatherStation station = getStationById(stationId);
        boolean braked = station.getPower().toggleTurbineBrake(station.getLatestReading().getWindSpeed());
        stationRepository.save(station);
        auditLogService.recordLog("station_operator", "Weather Station Operator", "weather.operator@gmail.com",
                (braked ? "Engaged" : "Released") + " aerodynamic turbine safety brake on " + stationId,
                "Edge Power Microgrid", "OVERRIDE");
        return station;
    }

    @Override
    public synchronized WeatherStation toggleHeatingElements(String stationId) {
        WeatherStation station = getStationById(stationId);
        boolean active = station.getPower().toggleHeating();
        stationRepository.save(station);
        auditLogService.recordLog("station_operator", "Weather Station Operator", "weather.operator@gmail.com",
                (active ? "Activated" : "Deactivated") + " instrument de-icing heaters on " + stationId,
                "Edge Power Microgrid", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation triggerSatelliteSync(String stationId) {
        WeatherStation station = getStationById(stationId);
        int flushed = station.getSatellite().burstSync();

        LocalProcessingStats stats = station.getLocalProcessingStats();
        if (stats != null) {
            stats.setBufferOccupancyPercent(Math.max(2.0, stats.getBufferOccupancyPercent() - 15.0));
        }

        stationRepository.save(station);
        auditLogService.recordLog("maintenance_engineer", "Maintenance Engineer", "maintenance.engineer@gmail.com",
                "Executed satellite burst telemetry sync on " + stationId + " (" + flushed + " queued packets flushed)",
                "Satellite Ground Uplink", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation resolveFault(String stationId, String faultId) {
        WeatherStation station = getStationById(stationId);
        station.resolveFault(faultId);
        stationRepository.save(station);
        auditLogService.recordLog("maintenance_engineer", "Maintenance Engineer", "maintenance.engineer@gmail.com",
                "Acknowledged and resolved fault " + faultId + " on station " + stationId,
                "Fault Diagnostics", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation injectScenario(String stationId, String scenario) {
        WeatherStation station = getStationById(stationId);
        WeatherScenarioStrategy strategy = scenarioStrategyFactory.getStrategy(scenario);
        strategy.execute(station);
        station.syncInstrumentReadingsFromLatest();
        stationRepository.save(station);
        telemetryPublisher.notifyObservers(station);
        auditLogService.recordLog("station_operator", "Weather Station Operator", "weather.operator@gmail.com",
                "Injected edge simulation scenario '" + scenario + "' on " + stationId,
                "Simulation Sandbox", "OVERRIDE");
        return station;
    }

    @Override
    public synchronized WeatherStation syncStationWithLiveWeather(String stationId) {
        WeatherStation station = getStationById(stationId);
        WeatherProviderClient.WeatherFetchResult result = weatherProviderClient.fetchLiveWeather(
                station.getLatitude(), station.getLongitude());
        station.applyLiveWeather(result.getLatestReading(), result.getHistory24h(), result.getProviderName());
        stationRepository.save(station);
        telemetryPublisher.notifyObservers(station);
        auditLogService.recordLog("data_manager", "Data Manager", "data.manager@gmail.com",
                "Synchronized live meteorological telemetry for " + stationId + " via " + result.getProviderName(),
                "External Weather API", "SUCCESS");
        return station;
    }

    @Override
    public synchronized List<WeatherStation> syncAllStationsWithLiveWeather() {
        List<WeatherStation> stations = stationRepository.findAll();
        int syncedCount = 0;
        for (WeatherStation station : stations) {
            try {
                WeatherProviderClient.WeatherFetchResult result = weatherProviderClient.fetchLiveWeather(
                        station.getLatitude(), station.getLongitude());
                station.applyLiveWeather(result.getLatestReading(), result.getHistory24h(), result.getProviderName());
                stationRepository.save(station);
                telemetryPublisher.notifyObservers(station);
                syncedCount++;
            } catch (Exception e) {
                logger.warn("Live weather sync skipped for {} ({}): {}", station.getId(), station.getName(), e.getMessage());
            }
        }
        auditLogService.recordLog("data_manager", "Data Manager", "data.manager@gmail.com",
                "Synchronized live Open-Meteo weather data across " + syncedCount + "/" + stations.size() + " stations",
                "External Weather API", syncedCount > 0 ? "SUCCESS" : "WARN");
        return stationRepository.findAll();
    }

    @Override
    public List<LocationSearchResult> searchWeatherLocations(String query) {
        return weatherProviderClient.searchLocations(query);
    }

    @Override
    public String exportStationData(String stationId, String format) {
        WeatherStation station = getStationById(stationId);
        TelemetryExporter exporter = exporterFactory.getExporter(format);
        auditLogService.recordLog("data_manager", "Data Manager", "data.manager@gmail.com",
                "Exported 24h telemetry archive for " + stationId + " in " + exporter.getFileExtension().toUpperCase() + " format",
                "Central Data Archive", "SUCCESS");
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
