package com.wis.backend;

import com.wis.backend.dto.AdminManualEntryRequest;
import com.wis.backend.dto.DataArchiveEntryRequest;
import com.wis.backend.dto.EditStationDataRequest;
import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.dto.MaintenanceEntryRequest;
import com.wis.backend.model.InstrumentConfig;
import com.wis.backend.model.SatelliteCommunicationState;
import com.wis.backend.model.SystemFaultReport;
import com.wis.backend.model.SystemUser;
import com.wis.backend.model.UserAccountConfig;
import com.wis.backend.model.WeatherStation;
import com.wis.backend.model.instrument.BaseInstrument;
import com.wis.backend.model.instrument.WindSpeedInstrument;
import com.wis.backend.observer.TelemetryObserver;
import com.wis.backend.observer.StationTelemetryPublisher;
import com.wis.backend.service.IAuditLogService;
import com.wis.backend.service.IAuthService;
import com.wis.backend.service.IWeatherStationService;
import com.wis.backend.strategy.export.TelemetryExporter;
import com.wis.backend.strategy.export.TelemetryExporterFactory;
import com.wis.backend.strategy.scenario.ScenarioStrategyFactory;
import com.wis.backend.strategy.scenario.WeatherScenarioStrategy;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = "wis.weather.sync-on-startup=false")
class WeatherBackendApplicationTests {

    // ABSTRACTION: Injected via Interfaces
    @Autowired
    private IWeatherStationService weatherStationService;

    @Autowired
    private IAuthService authService;

    @Autowired
    private IAuditLogService auditLogService;

    @Autowired
    private TelemetryExporterFactory exporterFactory;

    @Autowired
    private ScenarioStrategyFactory scenarioStrategyFactory;

    @Autowired
    private StationTelemetryPublisher telemetryPublisher;

    @Test
    void contextLoads() {
        assertNotNull(weatherStationService);
        assertNotNull(authService);
        assertNotNull(exporterFactory);
        assertNotNull(scenarioStrategyFactory);
        assertNotNull(telemetryPublisher);
    }

    @Test
    void testInitialStationsLoaded() {
        List<WeatherStation> stations = weatherStationService.getAllStations();
        assertFalse(stations.isEmpty(), "Stations should not be empty");
        assertTrue(stations.size() >= 3, "At least 3 wilderness stations should be initialized");

        WeatherStation ws101 = weatherStationService.getStationById("WS-101");
        assertNotNull(ws101);
        assertEquals("New Delhi (Safdarjung)", ws101.getName());
        assertEquals("Delhi", ws101.getState());
        assertEquals("India", ws101.getCountry());
        assertEquals(75.0, ws101.getPower().getHighWindCutoffThresholdKmh());
        assertTrue(stations.size() >= 25, "Pan-India IMD catalog should contain at least 25 stations");
    }

    @Test
    void testAuthentication() {
        LoginResponse response = authService.authenticate(new LoginRequest("system.admin@gmail.com", "Admin@123"));
        assertNotNull(response);
        assertNotNull(response.getToken());
        assertEquals("system_administrator", response.getUser().getRole());

        // Test invalid password
        assertThrows(IllegalArgumentException.class, () ->
                authService.authenticate(new LoginRequest("system.admin@gmail.com", "WrongPassword!")));
    }

    @Test
    void testSwitchActiveInstrument() {
        WeatherStation updated = weatherStationService.switchActiveInstrument("WS-102", "wind_speed", "WS-102-WND-01B");
        assertNotNull(updated);

        boolean backupActive = updated.getInstruments().stream()
                .filter(i -> "WS-102-WND-01B".equals(i.getId()))
                .findFirst()
                .map(InstrumentConfig::isActive)
                .orElse(false);

        assertTrue(backupActive, "Secondary instrument should now be active");
    }

    @Test
    void testTurbineBrakeAndHeatingToggle() {
        WeatherStation station = weatherStationService.getStationById("WS-104");
        String initialState = station.getPower().getWindTurbineState();

        WeatherStation toggled1 = weatherStationService.manualTurbineBrakeToggle("WS-104");
        assertNotEquals(initialState, toggled1.getPower().getWindTurbineState());

        // Toggle back
        WeatherStation toggled2 = weatherStationService.manualTurbineBrakeToggle("WS-104");
        assertEquals(initialState, toggled2.getPower().getWindTurbineState());

        // Heating toggle
        boolean initialHeating = station.getPower().isHeatingElementsActive();
        WeatherStation heatToggled = weatherStationService.toggleHeatingElements("WS-104");
        assertNotEquals(initialHeating, heatToggled.getPower().isHeatingElementsActive());
    }

    @Test
    void testScenarioInjection() {
        WeatherStation station = weatherStationService.injectScenario("WS-105", "high_wind_gale");
        assertNotNull(station);
        assertTrue(station.getPower().isHighWindHazard());
        assertEquals("feathered_high_wind", station.getPower().getWindTurbineState());
    }

    @Test
    void testDataExport() {
        String json = weatherStationService.exportStationData("WS-101", "json");
        assertNotNull(json);
        assertTrue(json.contains("stationMetadata"));
        assertTrue(json.contains("WS-101"));

        String csv = weatherStationService.exportStationData("WS-101", "csv");
        assertNotNull(csv);
        assertTrue(csv.contains("timestamp,air_temp_c"));
    }

    // OOP TESTS: Inheritance, Polymorphism, Strategy, Factory, Observer
    @Test
    void testInheritanceAndPolymorphismInInstruments() {
        BaseInstrument sensor = new WindSpeedInstrument("TEST-WND", "Test Sensor", "Ultrasonic", false,
                true, "operational", "v1.0", 1.0, 50.0, "2026-01-01", "Test Notes");

        // Polymorphic range validation
        assertTrue(sensor.validatePhysicalRange(45.0));
        assertFalse(sensor.validatePhysicalRange(-10.0));
        assertFalse(sensor.validatePhysicalRange(350.0));

        // Encapsulation behavior
        sensor.recordNewReading(45.0);
        assertEquals(45.0, sensor.getLastReading());
    }

    @Test
    void testStrategyPatternExport() {
        WeatherStation station = weatherStationService.getStationById("WS-101");

        TelemetryExporter jsonExporter = exporterFactory.getExporter("json");
        assertEquals("application/json", jsonExporter.getContentType());
        assertTrue(jsonExporter.export(station).contains("stationMetadata"));

        TelemetryExporter csvExporter = exporterFactory.getExporter("csv");
        assertEquals("text/csv", csvExporter.getContentType());
        assertTrue(csvExporter.export(station).startsWith("timestamp,air_temp_c"));
    }

    @Test
    void testStrategyPatternScenario() {
        WeatherStation station = weatherStationService.getStationById("WS-102");
        WeatherScenarioStrategy strategy = scenarioStrategyFactory.getStrategy("heatwave");

        strategy.execute(station);
        assertEquals(36.8, station.getLatestReading().getAirTemperature());
        assertEquals(680.0, station.getPower().getSolarInputWatts());
    }

    @Test
    void testObserverPatternNotification() {
        WeatherStation station = weatherStationService.getStationById("WS-101");
        AtomicBoolean observerNotified = new AtomicBoolean(false);

        TelemetryObserver testObserver = s -> {
            if ("WS-101".equals(s.getId())) {
                observerNotified.set(true);
            }
        };

        telemetryPublisher.registerObserver(testObserver);
        telemetryPublisher.notifyObservers(station);
        assertTrue(observerNotified.get(), "Observer should receive notification of station telemetry");

        telemetryPublisher.removeObserver(testObserver);
    }

    @Test
    void testApplyLiveWeatherAndSyncInstruments() {
        WeatherStation station = weatherStationService.getStationById("WS-102");
        com.wis.backend.model.WeatherReadingPoint livePoint = new com.wis.backend.model.WeatherReadingPoint(
                "2026-12-04T18:00:00Z", "Now", 18.5, 14.2, 1015.4, 22.0, 180.0, "S", 500.0, 5.5, 1.2, 120, 0);

        station.applyLiveWeather(livePoint, List.of(livePoint), "Open-Meteo Live API");

        assertEquals("Open-Meteo Live API", station.getDataSource());
        assertNotNull(station.getLastWeatherSync());
        assertEquals(360.0, station.getPower().getSolarInputWatts());

        double windSensorReading = station.getInstruments().stream()
                .filter(i -> "wind_speed".equals(i.getType()) && i.isActive())
                .findFirst()
                .map(InstrumentConfig::getLastReading)
                .orElse(-1.0);
        assertEquals(22.0, windSensorReading);
    }

    @Test
    void testIndiaCatalogFilteringAndStates() {
        List<String> states = weatherStationService.getIndianStates();
        assertTrue(states.contains("Delhi"));
        assertTrue(states.contains("Maharashtra"));
        assertTrue(states.contains("Kerala"));
        assertTrue(states.contains("Ladakh"));

        List<WeatherStation> maharashtraStations = weatherStationService.getIndianStations("Maharashtra", null, null);
        assertTrue(maharashtraStations.size() >= 3, "Maharashtra should have Mumbai, Pune, Nagpur");

        List<WeatherStation> lehSearch = weatherStationService.getIndianStations(null, null, "Leh");
        assertEquals(1, lehSearch.size());
        assertEquals("WS-103", lehSearch.get(0).getId());
    }

    @Test
    void testReportAlignedDomainAndServiceBehaviors() {
        WeatherStation station = new WeatherStation();
        InstrumentConfig extraInst = new InstrumentConfig(
                "inst-extra", "air_temperature", "Aux RTD", "PT100", false, true,
                "healthy", "v1.0.0", 1.0, 25.0, "C", -80.0, 70.0, 0, "2026-01-01", "Aux");
        station.addInstrument(extraInst);
        station.addInstrument(extraInst);
        assertEquals(1, station.getInstruments().size());

        SatelliteCommunicationState sat = new SatelliteCommunicationState();
        sat.setLinkStatus("connected");
        sat.setQueuedPackets(2);
        sat.bufferPacket();
        assertEquals(3, sat.getQueuedPackets());
        assertEquals("connected", sat.getLinkStatus());
        int flushed = sat.burstSync();
        assertEquals(3, flushed);
        assertEquals(0, sat.getQueuedPackets());

        SystemFaultReport fault = new SystemFaultReport(
                "FLT-TST", "WS-101", "Now", "Instruments", "critical",
                "INST-01", "Probe timeout", false, false, "Switch to backup");
        assertTrue(fault.isCritical());
        assertFalse(fault.isResolved());
        assertTrue(fault.describe().contains("INST-01"));
        fault.resolve();
        assertTrue(fault.isResolved());

        UserAccountConfig admin = new UserAccountConfig(
                "u1", "system_administrator", "System Admin", "admin@wis.net", "Admin@123",
                "Chief", "LEVEL-3", "All India", "SA", "system_admin");
        assertTrue(admin.verifyPassword("Admin@123"));
        assertFalse(admin.verifyPassword("wrong"));
        assertTrue(admin.hasClearance("LEVEL-2"));
        assertTrue(admin.hasClearance("LEVEL-3"));
        assertFalse(admin.hasClearance("LEVEL-4"));

        WeatherScenarioStrategy strategy = scenarioStrategyFactory.getStrategy("high_wind_gale");
        assertNotNull(strategy.describe());
        assertTrue(strategy.describe().toLowerCase().contains("gale"));

        assertFalse(auditLogService.getLogs().isEmpty());
    }

    @Test
    void testOperatorOwnershipEnforcementAndEditing() {
        SystemUser northWestOp = authService.resolveActor(null, "weather.operator@gmail.com");
        SystemUser eastSouthOp = authService.resolveActor(null, "operator.east@gmail.com");
        SystemUser admin = authService.resolveActor(null, "system.admin@gmail.com");
        SystemUser maintEng = authService.resolveActor(null, "maintenance.engineer@gmail.com");

        assertNotNull(northWestOp);
        assertNotNull(eastSouthOp);
        assertNotNull(admin);
        assertNotNull(maintEng);

        EditStationDataRequest editReq = new EditStationDataRequest();
        editReq.setAirTemperature(27.5);
        editReq.setCalibrationNote("Verified field sensor offset");

        // Unauthenticated edit rejected
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-101", editReq, null));

        // Non-operator role rejected
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-101", editReq, maintEng));
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-101", editReq, admin));

        // Another station's operator (East/South) rejected on North/West station WS-101
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-101", editReq, eastSouthOp));

        // Assigned North/West operator succeeds on WS-101
        WeatherStation editedDelhi = weatherStationService.editStationData("WS-101", editReq, northWestOp);
        assertEquals(27.5, editedDelhi.getLatestReading().getAirTemperature());
        assertTrue(editedDelhi.getDataSource().contains("Operator Edited"));

        // North/West operator rejected on East/South station WS-104 (Kochi), assigned East/South operator succeeds
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-104", editReq, northWestOp));
        WeatherStation editedKochi = weatherStationService.editStationData("WS-104", editReq, eastSouthOp);
        assertEquals(27.5, editedKochi.getLatestReading().getAirTemperature());

        // Only System Administrator can reassign operator ownership
        assertThrows(SecurityException.class,
                () -> weatherStationService.reassignStationOperator("WS-101", "operator.east@gmail.com", northWestOp));
        WeatherStation reassigned = weatherStationService.reassignStationOperator("WS-101", "operator.east@gmail.com", admin);
        assertEquals("operator.east@gmail.com", reassigned.getAssignedOperatorEmail());

        // New assigned operator can now edit WS-101, previous owner cannot
        assertThrows(SecurityException.class, () -> weatherStationService.editStationData("WS-101", editReq, northWestOp));
        WeatherStation editedAfterTransfer = weatherStationService.editStationData("WS-101", editReq, eastSouthOp);
        assertEquals(27.5, editedAfterTransfer.getLatestReading().getAirTemperature());

        // Restore WS-101 back to North/West operator
        weatherStationService.reassignStationOperator("WS-101", "weather.operator@gmail.com", admin);
    }

    @Test
    void testAllFourRolesManualEntrySpecsAndAuthorization() {
        SystemUser operator = authService.resolveActor(null, "weather.operator@gmail.com");
        SystemUser maintEng = authService.resolveActor(null, "maintenance.engineer@gmail.com");
        SystemUser dataMgr = authService.resolveActor(null, "data.manager@gmail.com");
        SystemUser sysAdmin = authService.resolveActor(null, "system.admin@gmail.com");

        // Role 2: Maintenance Engineer manual calibration, setpoints & fault log
        MaintenanceEntryRequest maintReq = new MaintenanceEntryRequest();
        maintReq.setInstrumentId("WS-101-WND-01A");
        maintReq.setInstrumentHealth("operational");
        maintReq.setSampleRateHz(8.0);
        maintReq.setHighWindCutoffThresholdKmh(85.0);
        maintReq.setSnrDb(22.5);
        maintReq.setFaultSubsystem("Instruments");
        maintReq.setFaultSeverity("info");
        maintReq.setFaultCode("CAL-OK");
        maintReq.setFaultMessage("Annual acoustic bench verification completed.");

        // Non-maintenance roles rejected
        assertThrows(SecurityException.class,
                () -> weatherStationService.submitMaintenanceEntry("WS-101", maintReq, operator));
        assertThrows(SecurityException.class,
                () -> weatherStationService.submitMaintenanceEntry("WS-101", maintReq, dataMgr));

        WeatherStation afterMaint = weatherStationService.submitMaintenanceEntry("WS-101", maintReq, maintEng);
        assertEquals(85.0, afterMaint.getPower().getHighWindCutoffThresholdKmh());
        assertEquals(22.5, afterMaint.getSatellite().getSnrDb());
        assertEquals("CAL-OK", afterMaint.getFaults().get(0).getCode());

        // Range validation enforced
        MaintenanceEntryRequest badMaint = new MaintenanceEntryRequest();
        badMaint.setHighWindCutoffThresholdKmh(500.0);
        assertThrows(IllegalArgumentException.class,
                () -> weatherStationService.submitMaintenanceEntry("WS-101", badMaint, maintEng));

        // Role 3: Data Manager manual archival observation entry & QC flag
        DataArchiveEntryRequest archReq = new DataArchiveEntryRequest();
        archReq.setTimeLabel("19:00 IST");
        archReq.setQcFlag("QC-1");
        archReq.setAirTemperature(24.3);
        archReq.setBarometricPressure(1008.2);
        archReq.setWindSpeed(15.5);
        archReq.setRawSampleCount(240);
        archReq.setFilteredNoiseCount(3);
        archReq.setArchiveNote("Reviewed archive epoch");

        assertThrows(SecurityException.class,
                () -> weatherStationService.submitArchiveEntry("WS-101", archReq, maintEng));
        int beforeCount = afterMaint.getHistory24h().size();
        WeatherStation afterArch = weatherStationService.submitArchiveEntry("WS-101", archReq, dataMgr);
        assertTrue(afterArch.getHistory24h().size() >= beforeCount);
        assertTrue(afterArch.getDataSource().contains("QC-1"));

        // Role 4: System Administrator manual governance entry
        AdminManualEntryRequest adminDirective = new AdminManualEntryRequest();
        adminDirective.setEntryType("LOG_AUDIT_DIRECTIVE");
        adminDirective.setAuditAction("Mandated monsoon preparedness audit across coastal AWS fleet");
        adminDirective.setAuditSubsystem("Executive Compliance");
        adminDirective.setAuditStatus("OVERRIDE");

        assertThrows(SecurityException.class,
                () -> weatherStationService.submitAdminManualEntry(adminDirective, dataMgr));
        assertNotNull(weatherStationService.submitAdminManualEntry(adminDirective, sysAdmin).get("auditEntry"));

        AdminManualEntryRequest accessUpdate = new AdminManualEntryRequest();
        accessUpdate.setEntryType("UPDATE_USER_ACCESS");
        accessUpdate.setTargetUserEmail("operator.east@gmail.com");
        accessUpdate.setAssignedJurisdiction("East, NE, South & Andaman Islands");
        assertNotNull(weatherStationService.submitAdminManualEntry(accessUpdate, sysAdmin).get("user"));
    }
}



