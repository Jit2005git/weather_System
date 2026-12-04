package com.wis.backend;

import com.wis.backend.dto.LoginRequest;
import com.wis.backend.dto.LoginResponse;
import com.wis.backend.model.InstrumentConfig;
import com.wis.backend.model.WeatherStation;
import com.wis.backend.model.instrument.BaseInstrument;
import com.wis.backend.model.instrument.WindSpeedInstrument;
import com.wis.backend.observer.TelemetryObserver;
import com.wis.backend.observer.StationTelemetryPublisher;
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
        assertEquals("Mount Sentinel High Peak", ws101.getName());
        assertEquals("Alpine Ridge", ws101.getTerrain());
        assertEquals(75.0, ws101.getPower().getHighWindCutoffThresholdKmh());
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
}
