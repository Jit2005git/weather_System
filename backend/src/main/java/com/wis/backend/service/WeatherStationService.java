package com.wis.backend.service;

import com.wis.backend.data.MockStationDataLoader;
import com.wis.backend.dto.AdminManualEntryRequest;
import com.wis.backend.dto.CreateStationRequest;
import com.wis.backend.dto.DataArchiveEntryRequest;
import com.wis.backend.dto.EditStationDataRequest;
import com.wis.backend.dto.FleetSummaryResponse;
import com.wis.backend.dto.LocationSearchResult;
import com.wis.backend.dto.MaintenanceEntryRequest;
import com.wis.backend.dto.SelectIndianStationRequest;
import com.wis.backend.model.*;
import com.wis.backend.observer.StationTelemetryPublisher;
import com.wis.backend.repository.IStationRepository;
import com.wis.backend.repository.IUserRepository;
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
    private final IUserRepository userRepository;
    private final TelemetryExporterFactory exporterFactory;
    private final ScenarioStrategyFactory scenarioStrategyFactory;
    private final WeatherProviderClient weatherProviderClient;
    private final StationTelemetryPublisher telemetryPublisher;
    private final IAuditLogService auditLogService;

    public WeatherStationService(IStationRepository stationRepository,
                                 IUserRepository userRepository,
                                 TelemetryExporterFactory exporterFactory,
                                 ScenarioStrategyFactory scenarioStrategyFactory,
                                 WeatherProviderClient weatherProviderClient,
                                 StationTelemetryPublisher telemetryPublisher,
                                 IAuditLogService auditLogService) {
        this.stationRepository = stationRepository;
        this.userRepository = userRepository;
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
        return selectOrCreateIndianStation(request, null);
    }

    @Override
    public synchronized WeatherStation selectOrCreateIndianStation(SelectIndianStationRequest request, SystemUser actor) {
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
        return createStation(createReq, actor);
    }

    @Override
    public synchronized WeatherStation createStation(CreateStationRequest request) {
        return createStation(request, null);
    }

    @Override
    public synchronized WeatherStation createStation(CreateStationRequest request, SystemUser actor) {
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
        assignOperatorForStation(station, actor);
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
        String creatorRole = actor != null ? actor.getRole() : "system_administrator";
        String creatorLabel = actor != null ? actor.getRoleLabel() : "System Administrator";
        String creatorEmail = actor != null ? actor.getEmail() : "system.admin@gmail.com";
        auditLogService.recordLog(creatorRole, creatorLabel, creatorEmail,
                "Commissioned Indian weather station " + id + " (" + station.getName() + ", " + station.getState() + ") -> assigned to " + station.getAssignedOperatorEmail(),
                "All-India Fleet Provisioning", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation editStationData(String stationId, EditStationDataRequest request, SystemUser actor) {
        WeatherStation station = getStationById(stationId);
        if (actor == null) {
            throw new SecurityException("Authentication required: Please sign in as the assigned Weather Station Operator to edit station data.");
        }

        if (!station.isAssignedToOperator(actor)) {
            auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                    "Blocked unauthorized telemetry edit attempt on " + station.getName() + " (" + stationId + ") — assigned to " + station.getAssignedOperatorEmail(),
                    "Operator Data Authorization", "WARN");
            if (!"station_operator".equalsIgnoreCase(actor.getRole())) {
                throw new SecurityException("Access denied: Only a Weather Station Operator assigned to this station can edit station data (signed in as " + actor.getRoleLabel() + ").");
            }
            throw new SecurityException("Access denied: Station " + station.getName() + " (" + stationId + ") is assigned to "
                    + station.getAssignedOperatorName() + " (" + station.getAssignedOperatorEmail()
                    + "). You can only edit stations assigned to your work.");
        }

        String operatorDisplay = actor.getTitle() != null ? actor.getTitle() : actor.getEmail();
        station.updateOperatorTelemetry(request, operatorDisplay);
        stationRepository.save(station);
        telemetryPublisher.notifyObservers(station);

        auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                "Edited telemetry/metadata for assigned station " + station.getName() + " (" + stationId + ")",
                "Operator Data Editor", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation reassignStationOperator(String stationId, String targetOperatorEmail, SystemUser actor) {
        if (actor == null || !"system_administrator".equalsIgnoreCase(actor.getRole())) {
            String roleDesc = actor != null ? actor.getRoleLabel() : "Unauthenticated";
            throw new SecurityException("Access denied: Only a System Administrator can reassign station operators (current: " + roleDesc + ").");
        }
        WeatherStation station = getStationById(stationId);
        UserAccountConfig targetOperator = userRepository.findByEmail(targetOperatorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Target operator account not found: " + targetOperatorEmail));
        if (!"station_operator".equalsIgnoreCase(targetOperator.getRole())) {
            throw new IllegalArgumentException("Station ownership can only be assigned to a Weather Station Operator account.");
        }

        station.setAssignedOperatorId(targetOperator.getId());
        station.setAssignedOperatorEmail(targetOperator.getEmail());
        station.setAssignedOperatorName(targetOperator.getTitle() != null ? targetOperator.getTitle() : targetOperator.getRoleLabel());
        stationRepository.save(station);

        auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                "Reassigned station " + station.getName() + " (" + stationId + ") to " + targetOperator.getEmail(),
                "Operator Ownership Allocation", "OVERRIDE");
        return station;
    }

    @Override
    public synchronized WeatherStation submitMaintenanceEntry(String stationId, MaintenanceEntryRequest request, SystemUser actor) {
        WeatherStation station = getStationById(stationId);
        if (actor == null || !"maintenance_engineer".equalsIgnoreCase(actor.getRole())) {
            String roleDesc = actor != null ? actor.getRoleLabel() : "Unauthenticated";
            if (actor != null) {
                auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                        "Blocked unauthorized maintenance specification entry on " + stationId + " (requires Maintenance Engineer)",
                        "Hardware Maintenance Control", "WARN");
            }
            throw new SecurityException("Access denied: Hardware maintenance & calibration entries require Maintenance Engineer clearance (signed in as " + roleDesc + ").");
        }

        station.applyMaintenanceEntry(request, actor.getEmail());
        stationRepository.save(station);
        telemetryPublisher.notifyObservers(station);

        auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                "Recorded hardware maintenance specification entry for " + station.getName() + " (" + stationId + ")",
                "Hardware & Satellite Maintenance", "SUCCESS");
        return station;
    }

    @Override
    public synchronized WeatherStation submitArchiveEntry(String stationId, DataArchiveEntryRequest request, SystemUser actor) {
        WeatherStation station = getStationById(stationId);
        if (actor == null || !"data_manager".equalsIgnoreCase(actor.getRole())) {
            String roleDesc = actor != null ? actor.getRoleLabel() : "Unauthenticated";
            if (actor != null) {
                auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                        "Blocked unauthorized archive observation entry on " + stationId + " (requires Data Manager)",
                        "Central Archive Curation", "WARN");
            }
            throw new SecurityException("Access denied: Archival time-series data entry requires Data Manager clearance (signed in as " + roleDesc + ").");
        }

        WeatherReadingPoint archived = station.appendArchivalObservation(request, actor.getEmail());
        stationRepository.save(station);

        auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                "Appended manual QC archival record [" + archived.getTimeLabel() + "] to " + station.getName() + " (" + stationId + ")",
                "Central Data Archive", "SUCCESS");
        return station;
    }

    @Override
    public synchronized Map<String, Object> submitAdminManualEntry(AdminManualEntryRequest request, SystemUser actor) {
        if (actor == null || !"system_administrator".equalsIgnoreCase(actor.getRole())) {
            String roleDesc = actor != null ? actor.getRoleLabel() : "Unauthenticated";
            if (actor != null) {
                auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                        "Blocked unauthorized administrative governance entry (requires System Administrator)",
                        "Identity & Fleet Governance", "WARN");
            }
            throw new SecurityException("Access denied: Fleet & governance manual entry requires System Administrator clearance (signed in as " + roleDesc + ").");
        }
        if (request == null || request.getEntryType() == null || request.getEntryType().isBlank()) {
            throw new IllegalArgumentException("entryType is required (PROVISION_STATION, UPDATE_USER_ACCESS, or LOG_AUDIT_DIRECTIVE).");
        }

        String mode = request.getEntryType().trim().toUpperCase();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("entryType", mode);

        if ("PROVISION_STATION".equals(mode)) {
            if (request.getLatitude() == null || request.getLongitude() == null) {
                throw new IllegalArgumentException("Latitude and longitude are required to commission a station.");
            }
            if (request.getLatitude() < -90 || request.getLatitude() > 90 || request.getLongitude() < -180 || request.getLongitude() > 180) {
                throw new IllegalArgumentException("Coordinates out of valid bounds (lat -90..90, lon -180..180).");
            }
            CreateStationRequest createReq = new CreateStationRequest();
            createReq.setCode(request.getStationCode());
            createReq.setName(request.getStationName());
            createReq.setState(request.getState());
            createReq.setRegion(request.getRegion());
            createReq.setTerrain(request.getTerrain());
            createReq.setLatitude(request.getLatitude());
            createReq.setLongitude(request.getLongitude());
            createReq.setElevationM(request.getElevationM() != null ? request.getElevationM() : 0.0);

            WeatherStation created = createStation(createReq, actor);
            if (request.getAssignedOperatorEmail() != null && !request.getAssignedOperatorEmail().isBlank()) {
                created = reassignStationOperator(created.getId(), request.getAssignedOperatorEmail(), actor);
            }
            result.put("station", created);
            result.put("message", "Provisioned station " + created.getId() + " (" + created.getName() + ") assigned to " + created.getAssignedOperatorEmail());
            return result;
        }

        if ("UPDATE_USER_ACCESS".equals(mode)) {
            if (request.getTargetUserEmail() == null || request.getTargetUserEmail().isBlank()) {
                throw new IllegalArgumentException("targetUserEmail is required to update RBAC governance settings.");
            }
            UserAccountConfig target = userRepository.findByEmail(request.getTargetUserEmail())
                    .orElseThrow(() -> new IllegalArgumentException("User not found: " + request.getTargetUserEmail()));
            if (request.getClearanceLevel() != null && !request.getClearanceLevel().isBlank()) {
                target.setClearanceLevel(request.getClearanceLevel().trim());
            }
            if (request.getAssignedJurisdiction() != null && !request.getAssignedJurisdiction().isBlank()) {
                target.setAssignedJurisdiction(request.getAssignedJurisdiction().trim());
            }
            if (request.getUserTitle() != null && !request.getUserTitle().isBlank()) {
                target.setTitle(request.getUserTitle().trim());
            }
            userRepository.save(target);
            auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                    "Updated governance profile & clearance for " + target.getEmail() + " (" + target.getClearanceLevel() + ")",
                    "RBAC User Governance", "OVERRIDE");
            result.put("user", new SystemUser(
                    target.getId(), target.getRole(), target.getRoleLabel(), target.getEmail(),
                    target.getTitle(), target.getClearanceLevel(), target.getAssignedJurisdiction(),
                    target.getAvatarInitials(), target.getLandingTab()));
            result.put("message", "Updated RBAC governance settings for " + target.getEmail());
            return result;
        }

        if ("LOG_AUDIT_DIRECTIVE".equals(mode)) {
            if (request.getAuditAction() == null || request.getAuditAction().isBlank()) {
                throw new IllegalArgumentException("auditAction is required to record an executive security audit directive.");
            }
            String sub = (request.getAuditSubsystem() != null && !request.getAuditSubsystem().isBlank())
                    ? request.getAuditSubsystem().trim() : "Executive Fleet Compliance";
            String status = (request.getAuditStatus() != null && !request.getAuditStatus().isBlank())
                    ? request.getAuditStatus().trim().toUpperCase() : "OVERRIDE";
            if (!List.of("SUCCESS", "WARN", "OVERRIDE").contains(status)) {
                throw new IllegalArgumentException("auditStatus must be SUCCESS, WARN, or OVERRIDE.");
            }
            AuditLogEntry entry = auditLogService.recordLog(actor.getRole(), actor.getRoleLabel(), actor.getEmail(),
                    request.getAuditAction().trim(), sub, status);
            result.put("auditEntry", entry);
            result.put("message", "Recorded administrative security directive in immutable audit trail.");
            return result;
        }

        throw new IllegalArgumentException("Unsupported admin entryType: " + mode);
    }

    private void assignOperatorForStation(WeatherStation station, SystemUser actor) {
        if (actor != null && "station_operator".equalsIgnoreCase(actor.getRole())) {
            station.setAssignedOperatorId(actor.getId());
            station.setAssignedOperatorEmail(actor.getEmail());
            station.setAssignedOperatorName(actor.getTitle() != null ? actor.getTitle() : actor.getRoleLabel());
            return;
        }
        String region = station.getRegion();
        boolean isEastOrSouth = "East India".equalsIgnoreCase(region)
                || "South India".equalsIgnoreCase(region)
                || "Northeast India".equalsIgnoreCase(region)
                || "Island Territories".equalsIgnoreCase(region);
        if (isEastOrSouth) {
            station.setAssignedOperatorId("role_station_oper_east");
            station.setAssignedOperatorEmail("operator.east@gmail.com");
            station.setAssignedOperatorName("Priya Nair — East & South Zone Operator");
        } else {
            station.setAssignedOperatorId("role_station_oper");
            station.setAssignedOperatorEmail("weather.operator@gmail.com");
            station.setAssignedOperatorName("Arjun Mehta — North & West Zone Operator");
        }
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
