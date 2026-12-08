package com.wis.backend.service;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.CreateStationRequest;
import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.dto.SelectIndianStationRequest;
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
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

/**
 * ABSTRACTION & POLYMORPHISM:
 * Implementation of IWeatherStationService leveraging Strategy, Factory, Observer,
 * Live Weather Provider Client, and Encapsulated Domain Models for the All-India Network.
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
    public List<WeatherStation> getIndianStations(String state, String terrain, String query) {
        return stationRepository.findAll().stream()
                .filter(s -> state == null || state.isBlank() || "all".equalsIgnoreCase(state)
                        || (s.getState() != null && s.getState().equalsIgnoreCase(state.trim())))
                .filter(s -> terrain == null || terrain.isBlank() || "all".equalsIgnoreCase(terrain)
                        || (s.getTerrain() != null && s.getTerrain().equalsIgnoreCase(terrain.trim())))
                .filter(s -> {
                    if (query == null || query.isBlank()) return true;
                    String q = query.trim().toLowerCase();
                    return (s.getName() != null && s.getName().toLowerCase().contains(q))
                            || (s.getCode() != null && s.getCode().toLowerCase().contains(q))
                            || (s.getState() != null && s.getState().toLowerCase().contains(q))
                            || (s.getRegion() != null && s.getRegion().toLowerCase().contains(q))
                            || (s.getId() != null && s.getId().toLowerCase().contains(q));
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<String> getIndianStates() {
        return stationRepository.findAll().stream()
                .map(WeatherStation::getState)
                .filter(s -> s != null && !s.isBlank())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    @Override
    public WeatherStation getStationById(String id) {
        return stationRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Weather station not found with ID: " + id));
    }

    @Override
    public synchronized WeatherStation selectOrCreateIndianStation(SelectIndianStationRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Selection request cannot be null.");
        }

        // 1. Direct ID lookup
        if (request.getStationId() != null && !request.getStationId().isBlank()) {
            Optional<WeatherStation> byId = stationRepository.findById(request.getStationId().trim());
            if (byId.isPresent()) {
                WeatherStation existing = byId.get();
                try {
                    return syncStationWithLiveWeather(existing.getId());
                } catch (Exception e) {
                    return existing;
                }
            }
        }

        // 2. Match existing Indian station by coordinates (~5 km) or exact name
        Optional<WeatherStation> matched = stationRepository.findAll().stream()
                .filter(s -> {
                    boolean coordMatch = Math.abs(s.getLatitude() - request.getLatitude()) < 0.05
                            && Math.abs(s.getLongitude() - request.getLongitude()) < 0.05;
                    boolean nameMatch = request.getName() != null && !request.getName().isBlank()
                            && s.getName() != null
                            && s.getName().equalsIgnoreCase(request.getName().trim());
                    return coordMatch || nameMatch;
                })
                .findFirst();

        if (matched.isPresent()) {
            WeatherStation existing = matched.get();
            try {
                return syncStationWithLiveWeather(existing.getId());
            } catch (Exception e) {
                return existing;
            }
        }

        // 3. Provision a new Indian station at the selected city/observatory coordinates
        CreateStationRequest createReq = new CreateStationRequest();
        createReq.setName(request.getName());
        createReq.setState(request.getState() != null && !request.getState().isBlank() ? request.getState() : "India");
        createReq.setRegion(inferIndianRegion(request.getState(), request.getLatitude(), request.getLongitude()));
        createReq.setTerrain(inferIndianTerrain(request.getElevationM(), request.getState()));
        createReq.setLatitude(request.getLatitude());
        createReq.setLongitude(request.getLongitude());
        createReq.setElevationM(request.getElevationM());
        return createStation(createReq);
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

        String cleanPrefix = request.getName().replaceAll("[^A-Za-z]", "").toUpperCase();
        cleanPrefix = cleanPrefix.length() >= 3 ? cleanPrefix.substring(0, 3) : (cleanPrefix + "IND").substring(0, 3);
        String code = (request.getCode() != null && !request.getCode().isBlank())
                ? request.getCode().trim().toUpperCase()
                : "IMD-" + cleanPrefix + "-" + nextNumber;

        WeatherStation station = new WeatherStation();
        station.setId(id);
        station.setCode(code);
        station.setName(request.getName().trim());
        station.setState(request.getState() != null && !request.getState().isBlank() ? request.getState().trim() : "India");
        station.setCountry("India");
        station.setRegion(request.getRegion() != null && !request.getRegion().isBlank()
                ? request.getRegion().trim()
                : inferIndianRegion(station.getState(), request.getLatitude(), request.getLongitude()));
        station.setTerrain(request.getTerrain() != null && !request.getTerrain().isBlank()
                ? request.getTerrain().trim()
                : inferIndianTerrain(request.getElevationM(), station.getState()));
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
        sat.setConstellation("INSAT-3DR MetSat");
        sat.setSignalStrengthDbm(-74.0);
        sat.setSnrDb(19.8);
        sat.setUplinkFrequencyMhz(402.75);
        sat.setDownlinkFrequencyMhz(468.82);
        sat.setLastUplinkTimestamp("Just now");
        sat.setNextPassCountdownSec(240);
        sat.setQueuedPackets(0);
        sat.setPacketsTransmittedTotal(120);
        sat.setTransmissionBitrateKbps(9.6);
        station.setSatellite(sat);

        station.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", 22.0, 20.5, 1012.0, 12.0, 180.0, "S", 250.0, 4.0, 0.0, 120, 0));
        station.setHistory24h(MockStationDataLoader.generate24hHistory(22.0, 1012.0, 12.0, 0.0));
        station.setLocalProcessingStats(new LocalProcessingStats(1440, 2, 6.0, 32.0));

        try {
            WeatherProviderClient.WeatherFetchResult liveData = weatherProviderClient.fetchLiveWeather(
                    station.getLatitude(), station.getLongitude());
            if (request.getElevationM() == 0.0 && liveData.getElevationM() > 0) {
                station.setElevationM(liveData.getElevationM());
            }
            station.applyLiveWeather(liveData.getLatestReading(), liveData.getHistory24h(), liveData.getProviderName());
        } catch (Exception e) {
            logger.warn("Created Indian station {} using baseline telemetry (live weather sync failed: {})", id, e.getMessage());
            station.syncInstrumentReadingsFromLatest();
        }

        stationRepository.save(station);
        auditLogService.recordLog("system_administrator", "System Administrator", "system.admin@gmail.com",
                "Commissioned Indian weather station " + id + " (" + station.getName() + ", " + station.getState() + ")",
                "All-India Fleet Provisioning", "SUCCESS");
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
                "Executed INSAT satellite burst telemetry sync on " + stationId + " (" + flushed + " queued packets flushed)",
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
                "Synchronized live meteorological telemetry for " + station.getName() + " (" + stationId + ") via " + result.getProviderName(),
                "External Weather API", "SUCCESS");
        return station;
    }

    @Override
    public List<WeatherStation> syncAllStationsWithLiveWeather() {
        List<WeatherStation> stations = stationRepository.findAll();
        AtomicInteger syncedCount = new AtomicInteger(0);

        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            List<CompletableFuture<Void>> futures = stations.stream()
                    .map(station -> CompletableFuture.runAsync(() -> {
                        try {
                            WeatherProviderClient.WeatherFetchResult result = weatherProviderClient.fetchLiveWeather(
                                    station.getLatitude(), station.getLongitude());
                            station.applyLiveWeather(result.getLatestReading(), result.getHistory24h(), result.getProviderName());
                            stationRepository.save(station);
                            telemetryPublisher.notifyObservers(station);
                            syncedCount.incrementAndGet();
                        } catch (Exception e) {
                            logger.warn("Live weather sync skipped for {} ({}): {}", station.getId(), station.getName(), e.getMessage());
                        }
                    }, pool))
                    .collect(Collectors.toList());

            CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
        } finally {
            pool.shutdown();
        }

        auditLogService.recordLog("data_manager", "Data Manager", "data.manager@gmail.com",
                "Synchronized live Open-Meteo weather data across " + syncedCount.get() + "/" + stations.size() + " Indian stations",
                "External Weather API", syncedCount.get() > 0 ? "SUCCESS" : "WARN");
        return stationRepository.findAll();
    }

    @Override
    public List<LocationSearchResult> searchWeatherLocations(String query) {
        return searchWeatherLocations(query, "IN");
    }

    @Override
    public List<LocationSearchResult> searchWeatherLocations(String query, String countryCode) {
        return weatherProviderClient.searchLocations(query, countryCode);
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

        summary.setTotalStations(stations.size());
        summary.setReportingLive(stations.size());
        summary.setStatesCovered(getIndianStates().size());
        summary.setLiveSyncedCount((int) stations.stream()
                .filter(s -> s.getDataSource() != null && s.getDataSource().contains("Open-Meteo"))
                .count());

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

    private String inferIndianRegion(String state, double lat, double lon) {
        if (state != null) {
            String s = state.toLowerCase();
            if (s.contains("ladakh") || s.contains("jammu") || s.contains("kashmir") || s.contains("himachal") || s.contains("uttarakhand")) {
                return "Himalayan North";
            }
            if (s.contains("assam") || s.contains("meghalaya") || s.contains("sikkim") || s.contains("arunachal")
                    || s.contains("nagaland") || s.contains("manipur") || s.contains("mizoram") || s.contains("tripura")) {
                return "Northeast India";
            }
            if (s.contains("andaman") || s.contains("lakshadweep")) {
                return "Island Territories";
            }
            if (s.contains("kerala") || s.contains("tamil") || s.contains("karnataka") || s.contains("andhra") || s.contains("telangana") || s.contains("puducherry")) {
                return "South India";
            }
            if (s.contains("maharashtra") || s.contains("gujarat") || s.contains("goa") || s.contains("rajasthan")) {
                return "West India";
            }
            if (s.contains("west bengal") || s.contains("odisha") || s.contains("bihar") || s.contains("jharkhand")) {
                return "East India";
            }
            if (s.contains("madhya") || s.contains("chhattisgarh")) {
                return "Central India";
            }
        }
        if (lat > 28.0) return "North India";
        if (lon > 88.0) return "Northeast India";
        if (lat < 18.0) return "South India";
        return "Central India";
    }

    private String inferIndianTerrain(double elevationM, String state) {
        if (elevationM >= 1200) return "Himalayan";
        if (state != null) {
            String s = state.toLowerCase();
            if (s.contains("andaman") || s.contains("lakshadweep")) return "Island Territory";
            if (s.contains("kerala") || s.contains("goa") || s.contains("odisha") || s.contains("tamil")) return "Coastal";
            if (s.contains("rajasthan")) return "Thar Desert";
            if (s.contains("meghalaya") || s.contains("assam") || s.contains("arunachal") || s.contains("mizoram")) return "Northeast Hills";
            if (s.contains("karnataka") || s.contains("telangana") || s.contains("maharashtra") || s.contains("madhya")) return "Deccan Plateau";
        }
        return "Indo-Gangetic Plain";
    }
}
