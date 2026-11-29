package com.wis.backend.data;

import com.wis.backend.model.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

public class MockStationDataLoader {

    public static String getCardinalDirection(double degrees) {
        String[] cardinals = {"N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"};
        int index = (int) Math.round(((degrees % 360) / 22.5)) % 16;
        if (index < 0) index += 16;
        return cardinals[index];
    }

    public static List<WeatherReadingPoint> generate24hHistory(double baseTemp, double basePress, double baseWind, double rainTotal) {
        List<WeatherReadingPoint> points = new ArrayList<>();
        Instant now = Instant.now();

        for (int i = 24; i >= 0; i--) {
            Instant pointTime = now.minus(i, ChronoUnit.HOURS);
            int hour = (int) ((pointTime.getEpochSecond() / 3600) % 24);
            String timeLabel = String.format("%02d:00", hour);

            double solarFactor = Math.max(0, Math.sin(((hour - 6.0) / 12.0) * Math.PI));
            double airTemp = Math.round((baseTemp - 3.0 + solarFactor * 7.0 + Math.sin(i * 0.7) * 0.8) * 10.0) / 10.0;
            double groundTemp = Math.round((airTemp - 1.2 + solarFactor * 4.0) * 10.0) / 10.0;
            double pressure = Math.round((basePress + Math.cos(i * 0.25) * 4.5) * 10.0) / 10.0;
            double windSpeed = Math.max(2.0, Math.round((baseWind + Math.sin(i * 0.9) * 12.0) * 10.0) / 10.0);
            double windDirection = (210 + (i * 14) + (int)(Math.sin(i) * 20)) % 360;
            if (windDirection < 0) windDirection += 360;
            double sunshineWatts = Math.round(solarFactor * 850.0);
            double sunshineHours = Math.round((solarFactor * (24.0 - i) * 0.45) * 100.0) / 100.0;
            double rainProgress = Math.min(1.0, (24.0 - i) / 24.0);
            double rain24h = Math.round((rainTotal * Math.pow(rainProgress, 1.3)) * 10.0) / 10.0;

            points.add(new WeatherReadingPoint(
                    pointTime.toString(),
                    timeLabel,
                    airTemp,
                    groundTemp,
                    pressure,
                    windSpeed,
                    windDirection,
                    getCardinalDirection(windDirection),
                    sunshineWatts,
                    Math.min(11.2, sunshineHours),
                    rain24h,
                    120,
                    (int) (Math.random() * 4)
            ));
        }
        return points;
    }

    public static List<InstrumentConfig> createDefaultInstruments(String stationId) {
        List<InstrumentConfig> list = new ArrayList<>();

        // Wind Speed
        list.add(new InstrumentConfig(stationId + "-WND-01A", "wind_speed", "Primary 2D Ultrasonic Anemometer",
                "Vaisala WMT700 Acoustic", false, true, "operational", "v2.4.1", 4.0, 34.2, "km/h", 0.0, 250.0, 0, "2026-02-10", "No moving parts, heated de-icing head"));
        list.add(new InstrumentConfig(stationId + "-WND-01B", "wind_speed", "Secondary 3-Cup Mechanical Anemometer",
                "Gill WindObserver II", true, false, "operational", "v2.4.1", 1.0, 33.8, "km/h", 0.0, 200.0, 0, "2025-11-18", "Mechanical backup with opto-electronic chopper"));

        // Wind Direction
        list.add(new InstrumentConfig(stationId + "-DIR-01A", "wind_direction", "Primary Optical Wind Vane",
                "MetOne 020C Wind Vane", false, true, "operational", "v2.1.0", 2.0, 275.0, "°", 0.0, 360.0, 0, "2026-02-10", "Optical resolver with sapphire bearings"));
        list.add(new InstrumentConfig(stationId + "-DIR-01B", "wind_direction", "Secondary Potentiometric Wind Vane",
                "RM Young 05103 Vane", true, false, "operational", "v2.1.0", 1.0, 272.0, "°", 0.0, 360.0, 0, "2025-11-18", "Conductive plastic precision potentiometer standby"));

        // Air Temp
        list.add(new InstrumentConfig(stationId + "-TMP-01A", "air_temperature", "Primary Pt100 4-Wire RTD Probe",
                "Rotronic HC2A-S3", false, true, "operational", "v3.0.2", 1.0, -4.8, "°C", -50.0, 60.0, 0, "2026-03-01", "Class 1/10 DIN platinum resistance thermometer in aspirated shield"));
        list.add(new InstrumentConfig(stationId + "-TMP-01B", "air_temperature", "Secondary Thermistor Air Probe",
                "YSI 44006 Precision NTC", true, false, "operational", "v3.0.2", 1.0, -4.9, "°C", -50.0, 50.0, 0, "2025-09-08", "Calibrated thermistor array standby"));

        // Ground Temp
        list.add(new InstrumentConfig(stationId + "-GND-01A", "ground_temperature", "Sub-surface Soil Thermistor Array (-10cm)",
                "Decagon 5TM Soil Probe", false, true, "operational", "v1.9.4", 0.2, -1.2, "°C", -40.0, 50.0, 0, "2025-08-15", "Permafrost interface buried probe"));
        list.add(new InstrumentConfig(stationId + "-GND-01B", "ground_temperature", "Backup Ground Surface Contact Probe",
                "Omega PR-11-2 Surface RTD", true, false, "operational", "v1.9.4", 0.2, -1.4, "°C", -40.0, 50.0, 0, "2025-08-15", "Direct ground thermal contact backup"));

        // Barometric Pressure
        list.add(new InstrumentConfig(stationId + "-BAR-01A", "barometric_pressure", "Primary Silicon Piezoresistive Barometer",
                "Vaisala PTB110 Class A", false, true, "operational", "v2.2.0", 1.0, 1014.2, "hPa", 500.0, 1100.0, 0, "2026-04-12", "Triple transducer internally averaged"));
        list.add(new InstrumentConfig(stationId + "-BAR-01B", "barometric_pressure", "Secondary Resonant Cylinder Barometer",
                "Setra Model 278 Barometric", true, false, "operational", "v2.2.0", 0.5, 1014.5, "hPa", 500.0, 1100.0, 0, "2025-11-04", "High stability pressure reference standby"));

        // Sunshine
        list.add(new InstrumentConfig(stationId + "-SUN-01A", "sunshine", "Thermopile Pyranometer (Global Radiation)",
                "Kipp & Zonen CMP11 ISO 9060", false, true, "operational", "v2.0.1", 1.0, 480.0, "W/m²", 0.0, 1500.0, 0, "2026-01-15", "Secondary standard thermopile, heated dome"));
        list.add(new InstrumentConfig(stationId + "-SUN-01B", "sunshine", "Silicon Photodiode Pyranometer",
                "Apogee SP-110 Pyranometer", true, false, "operational", "v2.0.1", 1.0, 476.0, "W/m²", 0.0, 1500.0, 0, "2025-07-22", "Fast response photodiode backup"));

        // Rainfall
        list.add(new InstrumentConfig(stationId + "-RNF-01A", "rainfall_24h", "Dual Tipping-Bucket Rain Gauge (0.1mm)",
                "Hydrological Services TB3", false, true, "operational", "v1.7.2", 10.0, 12.4, "mm", 0.0, 500.0, 0, "2026-02-28", "Heated funnel anti-snow / anti-clog"));
        list.add(new InstrumentConfig(stationId + "-RNF-01B", "rainfall_24h", "Backup Optical Disdrometer / Rain Sensor",
                "OTT Pluvio2 L Drop Counter", true, false, "operational", "v1.7.2", 2.0, 12.2, "mm", 0.0, 500.0, 0, "2025-10-19", "Optical precipitation detector backup"));

        return list;
    }

    public static List<SoftwareModule> createSoftwareModules() {
        List<SoftwareModule> list = new ArrayList<>();
        list.add(new SoftwareModule("MOD-WND-DRV", "Ultrasonic Anemometer Acoustic DSP Driver", "v2.4.1", "v2.5.0-LTS",
                "instrument_drivers", "Optimized sound velocity temperature compensation & gale turbulence filtering", "2026-01-14 04:00", "active"));
        list.add(new SoftwareModule("MOD-PWR-CTRL", "Adaptive Microgrid & High-Wind Turbine Safety Controller", "v3.1.2", "v3.2.0-PATCH",
                "power_controller", "Dynamic turbine pitch feathering algorithm & battery thermal throttling", "2026-02-01 12:30", "active"));
        list.add(new SoftwareModule("MOD-SAT-UPL", "Orbital Satellite Burst Compressed Telemetry Engine", "v2.0.4", "v2.1.0-EXP",
                "satellite_telemetry", "Zstandard micro-chunking with 64-bit cryptographic CRC verification", "2026-02-20 09:15", "active"));
        list.add(new SoftwareModule("MOD-DATA-AGG", "Local Station Statistical Aggregator & Spike Filter", "v1.9.0", "v2.0.0-MAJOR",
                "local_aggregator", "3-sigma Hampel outlier filter and 24-hour circular rolling buffer", "2025-11-30 18:40", "active"));
        return list;
    }

    public static List<WeatherStation> loadInitialStations() {
        List<WeatherStation> stations = new ArrayList<>();

        // Station WS-101
        WeatherStation s1 = new WeatherStation();
        s1.setId("WS-101");
        s1.setCode("ALPN-101");
        s1.setName("Mount Sentinel High Peak");
        s1.setRegion("Northern Continental Divide");
        s1.setTerrain("Alpine Ridge");
        s1.setLatitude(52.8712);
        s1.setLongitude(-118.2341);
        s1.setElevationM(2840.0);
        s1.setInstalledDate("2023-06-15");
        s1.setOverallStatus("normal");
        s1.setInstruments(createDefaultInstruments("WS-101"));

        PowerSystemState p1 = new PowerSystemState();
        p1.setBatteryLevel(88.0);
        p1.setBatteryVoltage(27.2);
        p1.setBatteryCapacityAh(320.0);
        p1.setSolarInputWatts(340.0);
        p1.setWindTurbineRpm(420.0);
        p1.setWindTurbineWatts(280.0);
        p1.setWindTurbineState("generating");
        p1.setAuxiliaryGeneratorWatts(0.0);
        p1.setAuxiliaryGeneratorState("standby");
        p1.setHeatingElementsActive(true);
        p1.setTotalConsumptionWatts(85.0);
        p1.setNetPowerWatts(535.0);
        p1.setHighWindCutoffThresholdKmh(75.0);
        p1.setHighWindHazard(false);
        s1.setPower(p1);

        SatelliteCommunicationState sat1 = new SatelliteCommunicationState();
        sat1.setLinkStatus("connected");
        sat1.setConstellation("Orbital-MetSat 4B");
        sat1.setSignalStrengthDbm(-76.0);
        sat1.setSnrDb(18.4);
        sat1.setUplinkFrequencyMhz(401.65);
        sat1.setDownlinkFrequencyMhz(468.82);
        sat1.setLastUplinkTimestamp("2 mins ago");
        sat1.setNextPassCountdownSec(142);
        sat1.setQueuedPackets(0);
        sat1.setPacketsTransmittedTotal(18450);
        sat1.setTransmissionBitrateKbps(9.6);
        s1.setSatellite(sat1);

        s1.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", -8.4, -3.8, 714.2, 44.6, 275.0, "W", 520.0, 6.8, 18.2, 120, 2));
        s1.setHistory24h(generate24hHistory(-8.4, 714, 42, 18.2));
        s1.setSoftwareModules(createSoftwareModules());
        s1.setFaults(new ArrayList<>());
        s1.setLocalProcessingStats(new LocalProcessingStats(86400, 214, 12.0, 42.0));
        stations.add(s1);

        // Station WS-102
        WeatherStation s2 = new WeatherStation();
        s2.setId("WS-102");
        s2.setCode("TAIG-102");
        s2.setName("Aurora Boreal Basin");
        s2.setRegion("Subarctic Shield");
        s2.setTerrain("Taiga Valley");
        s2.setLatitude(61.4128);
        s2.setLongitude(-121.7891);
        s2.setElevationM(380.0);
        s2.setInstalledDate("2023-08-20");
        s2.setOverallStatus("normal");
        s2.setInstruments(createDefaultInstruments("WS-102"));

        PowerSystemState p2 = new PowerSystemState();
        p2.setBatteryLevel(94.0);
        p2.setBatteryVoltage(28.1);
        p2.setBatteryCapacityAh(400.0);
        p2.setSolarInputWatts(420.0);
        p2.setWindTurbineRpm(210.0);
        p2.setWindTurbineWatts(95.0);
        p2.setWindTurbineState("generating");
        p2.setAuxiliaryGeneratorWatts(0.0);
        p2.setAuxiliaryGeneratorState("standby");
        p2.setHeatingElementsActive(false);
        p2.setTotalConsumptionWatts(45.0);
        p2.setNetPowerWatts(470.0);
        p2.setHighWindCutoffThresholdKmh(75.0);
        p2.setHighWindHazard(false);
        s2.setPower(p2);

        SatelliteCommunicationState sat2 = new SatelliteCommunicationState();
        sat2.setLinkStatus("connected");
        sat2.setConstellation("Orbital-MetSat 4B");
        sat2.setSignalStrengthDbm(-72.0);
        sat2.setSnrDb(21.0);
        sat2.setUplinkFrequencyMhz(401.65);
        sat2.setDownlinkFrequencyMhz(468.82);
        sat2.setLastUplinkTimestamp("4 mins ago");
        sat2.setNextPassCountdownSec(280);
        sat2.setQueuedPackets(0);
        sat2.setPacketsTransmittedTotal(22100);
        sat2.setTransmissionBitrateKbps(9.6);
        s2.setSatellite(sat2);

        s2.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", 3.2, 1.8, 1018.4, 14.5, 140.0, "SE", 680.0, 8.5, 4.1, 120, 1));
        s2.setHistory24h(generate24hHistory(3.2, 1018, 14, 4.1));
        s2.setSoftwareModules(createSoftwareModules());
        s2.setFaults(new ArrayList<>());
        s2.setLocalProcessingStats(new LocalProcessingStats(86400, 89, 8.0, 38.0));
        stations.add(s2);

        // Station WS-103
        WeatherStation s3 = new WeatherStation();
        s3.setId("WS-103");
        s3.setCode("GLAC-103");
        s3.setName("Glacier Gap North Pass");
        s3.setRegion("St. Elias Massif");
        s3.setTerrain("Glacier Pass");
        s3.setLatitude(60.1284);
        s3.setLongitude(-139.4421);
        s3.setElevationM(1950.0);
        s3.setInstalledDate("2024-05-11");
        s3.setOverallStatus("warning");

        List<InstrumentConfig> insts3 = createDefaultInstruments("WS-103");
        for (InstrumentConfig c : insts3) {
            if ("wind_speed".equals(c.getType()) && !c.isBackup()) {
                c.setHealth("degraded");
                c.setErrorCount(14);
                c.setNotes("Acoustic transducer attenuation due to rime ice glaze");
            }
        }
        s3.setInstruments(insts3);

        PowerSystemState p3 = new PowerSystemState();
        p3.setBatteryLevel(62.0);
        p3.setBatteryVoltage(25.4);
        p3.setBatteryCapacityAh(400.0);
        p3.setSolarInputWatts(90.0);
        p3.setWindTurbineRpm(680.0);
        p3.setWindTurbineWatts(420.0);
        p3.setWindTurbineState("generating");
        p3.setAuxiliaryGeneratorWatts(0.0);
        p3.setAuxiliaryGeneratorState("standby");
        p3.setHeatingElementsActive(true);
        p3.setTotalConsumptionWatts(140.0);
        p3.setNetPowerWatts(370.0);
        p3.setHighWindCutoffThresholdKmh(75.0);
        p3.setHighWindHazard(false);
        s3.setPower(p3);

        SatelliteCommunicationState sat3 = new SatelliteCommunicationState();
        sat3.setLinkStatus("degraded");
        sat3.setConstellation("Orbital-MetSat 2A");
        sat3.setSignalStrengthDbm(-89.0);
        sat3.setSnrDb(10.2);
        sat3.setUplinkFrequencyMhz(401.65);
        sat3.setDownlinkFrequencyMhz(468.82);
        sat3.setLastUplinkTimestamp("11 mins ago");
        sat3.setNextPassCountdownSec(54);
        sat3.setQueuedPackets(4);
        sat3.setPacketsTransmittedTotal(15320);
        sat3.setTransmissionBitrateKbps(4.8);
        s3.setSatellite(sat3);

        s3.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", -16.8, -12.4, 802.1, 58.2, 310.0, "NW", 120.0, 2.1, 29.8, 120, 12));
        s3.setHistory24h(generate24hHistory(-16.8, 802, 55, 29.8));
        s3.setSoftwareModules(createSoftwareModules());

        List<SystemFaultReport> faults3 = new ArrayList<>();
        faults3.add(new SystemFaultReport("FLT-103-01", "WS-103", "Today 08:24", "Instruments", "warning",
                "WND-ATTN-71", "Primary Ultrasonic Anemometer acoustic signal attenuation (82% rime ice suspected)",
                false, false, "Switch to backup 3-cup mechanical anemometer or cycle de-icing heater"));
        s3.setFaults(faults3);
        s3.setLocalProcessingStats(new LocalProcessingStats(86400, 480, 28.0, 65.0));
        stations.add(s3);

        // Station WS-104
        WeatherStation s4 = new WeatherStation();
        s4.setId("WS-104");
        s4.setCode("COAST-104");
        s4.setName("Mist Fjord Cape");
        s4.setRegion("Pacific Archipelago");
        s4.setTerrain("Coastal Fjord");
        s4.setLatitude(54.3129);
        s4.setLongitude(-130.4502);
        s4.setElevationM(65.0);
        s4.setInstalledDate("2023-04-10");
        s4.setOverallStatus("normal");
        s4.setInstruments(createDefaultInstruments("WS-104"));

        PowerSystemState p4 = new PowerSystemState();
        p4.setBatteryLevel(98.0);
        p4.setBatteryVoltage(28.6);
        p4.setBatteryCapacityAh(320.0);
        p4.setSolarInputWatts(180.0);
        p4.setWindTurbineRpm(540.0);
        p4.setWindTurbineWatts(360.0);
        p4.setWindTurbineState("generating");
        p4.setAuxiliaryGeneratorWatts(0.0);
        p4.setAuxiliaryGeneratorState("standby");
        p4.setHeatingElementsActive(false);
        p4.setTotalConsumptionWatts(50.0);
        p4.setNetPowerWatts(490.0);
        p4.setHighWindCutoffThresholdKmh(75.0);
        p4.setHighWindHazard(false);
        s4.setPower(p4);

        SatelliteCommunicationState sat4 = new SatelliteCommunicationState();
        sat4.setLinkStatus("connected");
        sat4.setConstellation("Orbital-MetSat 4B");
        sat4.setSignalStrengthDbm(-74.0);
        sat4.setSnrDb(19.5);
        sat4.setUplinkFrequencyMhz(401.65);
        sat4.setDownlinkFrequencyMhz(468.82);
        sat4.setLastUplinkTimestamp("1 min ago");
        sat4.setNextPassCountdownSec(320);
        sat4.setQueuedPackets(0);
        sat4.setPacketsTransmittedTotal(29400);
        sat4.setTransmissionBitrateKbps(9.6);
        s4.setSatellite(sat4);

        s4.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", 9.1, 8.4, 994.0, 38.0, 195.0, "SSW", 240.0, 3.4, 46.5, 120, 3));
        s4.setHistory24h(generate24hHistory(9.1, 994, 38, 46.5));
        s4.setSoftwareModules(createSoftwareModules());
        s4.setFaults(new ArrayList<>());
        s4.setLocalProcessingStats(new LocalProcessingStats(86400, 130, 10.0, 34.0));
        stations.add(s4);

        // Station WS-105
        WeatherStation s5 = new WeatherStation();
        s5.setId("WS-105");
        s5.setCode("DES-105");
        s5.setName("Red Plateau Basin");
        s5.setRegion("Arid High Wilderness");
        s5.setTerrain("High Desert");
        s5.setLatitude(49.1204);
        s5.setLongitude(-114.8821);
        s5.setElevationM(1420.0);
        s5.setInstalledDate("2024-01-09");
        s5.setOverallStatus("normal");
        s5.setInstruments(createDefaultInstruments("WS-105"));

        PowerSystemState p5 = new PowerSystemState();
        p5.setBatteryLevel(100.0);
        p5.setBatteryVoltage(28.8);
        p5.setBatteryCapacityAh(320.0);
        p5.setSolarInputWatts(720.0);
        p5.setWindTurbineRpm(140.0);
        p5.setWindTurbineWatts(45.0);
        p5.setWindTurbineState("generating");
        p5.setAuxiliaryGeneratorWatts(0.0);
        p5.setAuxiliaryGeneratorState("standby");
        p5.setHeatingElementsActive(false);
        p5.setTotalConsumptionWatts(40.0);
        p5.setNetPowerWatts(725.0);
        p5.setHighWindCutoffThresholdKmh(75.0);
        p5.setHighWindHazard(false);
        s5.setPower(p5);

        SatelliteCommunicationState sat5 = new SatelliteCommunicationState();
        sat5.setLinkStatus("connected");
        sat5.setConstellation("Orbital-MetSat 4B");
        sat5.setSignalStrengthDbm(-68.0);
        sat5.setSnrDb(24.2);
        sat5.setUplinkFrequencyMhz(401.65);
        sat5.setDownlinkFrequencyMhz(468.82);
        sat5.setLastUplinkTimestamp("Just now");
        sat5.setNextPassCountdownSec(410);
        sat5.setQueuedPackets(0);
        sat5.setPacketsTransmittedTotal(17200);
        sat5.setTransmissionBitrateKbps(9.6);
        s5.setSatellite(sat5);

        s5.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", 24.6, 31.2, 864.5, 18.2, 80.0, "E", 940.0, 10.8, 0.0, 120, 0));
        s5.setHistory24h(generate24hHistory(24.6, 864, 18, 0.0));
        s5.setSoftwareModules(createSoftwareModules());
        s5.setFaults(new ArrayList<>());
        s5.setLocalProcessingStats(new LocalProcessingStats(86400, 42, 5.0, 31.0));
        stations.add(s5);

        // Station WS-106
        WeatherStation s6 = new WeatherStation();
        s6.setId("WS-106");
        s6.setCode("TUND-106");
        s6.setName("Barren Grounds Permafrost");
        s6.setRegion("Keewatin Barrens");
        s6.setTerrain("Arctic Tundra");
        s6.setLatitude(64.2981);
        s6.setLongitude(-102.1904);
        s6.setElevationM(210.0);
        s6.setInstalledDate("2023-09-02");
        s6.setOverallStatus("critical");

        List<InstrumentConfig> insts6 = createDefaultInstruments("WS-106");
        for (InstrumentConfig c : insts6) {
            if ("ground_temperature".equals(c.getType()) && !c.isBackup()) {
                c.setHealth("fault");
                c.setErrorCount(68);
                c.setNotes("Soil probe open-circuit; permafrost frost-heave shear detected");
            }
        }
        s6.setInstruments(insts6);

        PowerSystemState p6 = new PowerSystemState();
        p6.setBatteryLevel(54.0);
        p6.setBatteryVoltage(24.8);
        p6.setBatteryCapacityAh(400.0);
        p6.setSolarInputWatts(20.0);
        p6.setWindTurbineRpm(520.0);
        p6.setWindTurbineWatts(310.0);
        p6.setWindTurbineState("generating");
        p6.setAuxiliaryGeneratorWatts(0.0);
        p6.setAuxiliaryGeneratorState("standby");
        p6.setHeatingElementsActive(true);
        p6.setTotalConsumptionWatts(130.0);
        p6.setNetPowerWatts(200.0);
        p6.setHighWindCutoffThresholdKmh(75.0);
        p6.setHighWindHazard(false);
        s6.setPower(p6);

        SatelliteCommunicationState sat6 = new SatelliteCommunicationState();
        sat6.setLinkStatus("connected");
        sat6.setConstellation("Orbital-MetSat 2A");
        sat6.setSignalStrengthDbm(-82.0);
        sat6.setSnrDb(14.8);
        sat6.setUplinkFrequencyMhz(401.65);
        sat6.setDownlinkFrequencyMhz(468.82);
        sat6.setLastUplinkTimestamp("7 mins ago");
        sat6.setNextPassCountdownSec(180);
        sat6.setQueuedPackets(2);
        sat6.setPacketsTransmittedTotal(11900);
        sat6.setTransmissionBitrateKbps(9.6);
        s6.setSatellite(sat6);

        s6.setLatestReading(new WeatherReadingPoint(Instant.now().toString(), "Now", -22.4, -18.2, 1024.0, 36.4, 340.0, "NNW", 45.0, 1.2, 3.8, 120, 5));
        s6.setHistory24h(generate24hHistory(-22.4, 1024, 34, 3.8));
        s6.setSoftwareModules(createSoftwareModules());

        List<SystemFaultReport> faults6 = new ArrayList<>();
        faults6.add(new SystemFaultReport("FLT-106-01", "WS-106", "Today 06:12", "Instruments", "critical",
                "SOIL-SHEAR-04", "Sub-surface soil thermistor wire shear detected. Telemetry channel disconnected.",
                false, false, "Switch to backup Ground Surface Contact Probe via maintenance console"));
        s6.setFaults(faults6);
        s6.setLocalProcessingStats(new LocalProcessingStats(86400, 320, 15.0, 48.0));
        stations.add(s6);

        return stations;
    }
}
