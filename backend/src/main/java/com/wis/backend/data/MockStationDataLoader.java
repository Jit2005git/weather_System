package com.wis.backend.data;

import com.wis.backend.model.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * Pan-India IMD / Automated Weather Station (AWS) Catalog Loader.
 * Covers major meteorological observatories across every Indian region and state/UT.
 */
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
            int hour = (int) (((pointTime.getEpochSecond() + 19800) / 3600) % 24); // IST (+05:30)
            String timeLabel = String.format("%02d:00", hour);

            double solarFactor = Math.max(0, Math.sin(((hour - 6.0) / 12.0) * Math.PI));
            double airTemp = Math.round((baseTemp - 3.0 + solarFactor * 7.0 + Math.sin(i * 0.7) * 0.8) * 10.0) / 10.0;
            double groundTemp = Math.round((airTemp - 1.2 + solarFactor * 4.0) * 10.0) / 10.0;
            double pressure = Math.round((basePress + Math.cos(i * 0.25) * 4.5) * 10.0) / 10.0;
            double windSpeed = Math.max(2.0, Math.round((baseWind + Math.sin(i * 0.9) * 8.0) * 10.0) / 10.0);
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

        list.add(new InstrumentConfig(stationId + "-WND-01A", "wind_speed", "Primary 2D Ultrasonic Anemometer",
                "Vaisala WMT700 Acoustic", false, true, "operational", "v2.4.1", 4.0, 14.2, "km/h", 0.0, 250.0, 0, "2026-02-10", "No moving parts, heated de-icing head"));
        list.add(new InstrumentConfig(stationId + "-WND-01B", "wind_speed", "Secondary 3-Cup Mechanical Anemometer",
                "Gill WindObserver II", true, false, "operational", "v2.4.1", 1.0, 13.8, "km/h", 0.0, 200.0, 0, "2025-11-18", "Mechanical backup with opto-electronic chopper"));

        list.add(new InstrumentConfig(stationId + "-DIR-01A", "wind_direction", "Primary Optical Wind Vane",
                "MetOne 020C Wind Vane", false, true, "operational", "v2.1.0", 2.0, 275.0, "°", 0.0, 360.0, 0, "2026-02-10", "Optical resolver with sapphire bearings"));
        list.add(new InstrumentConfig(stationId + "-DIR-01B", "wind_direction", "Secondary Potentiometric Wind Vane",
                "RM Young 05103 Vane", true, false, "operational", "v2.1.0", 1.0, 272.0, "°", 0.0, 360.0, 0, "2025-11-18", "Conductive plastic precision potentiometer standby"));

        list.add(new InstrumentConfig(stationId + "-TMP-01A", "air_temperature", "Primary Pt100 4-Wire RTD Probe",
                "Rotronic HC2A-S3", false, true, "operational", "v3.0.2", 1.0, 24.0, "°C", -50.0, 60.0, 0, "2026-03-01", "Class 1/10 DIN platinum resistance thermometer in aspirated shield"));
        list.add(new InstrumentConfig(stationId + "-TMP-01B", "air_temperature", "Secondary Thermistor Air Probe",
                "YSI 44006 Precision NTC", true, false, "operational", "v3.0.2", 1.0, 23.9, "°C", -50.0, 50.0, 0, "2025-09-08", "Calibrated thermistor array standby"));

        list.add(new InstrumentConfig(stationId + "-GND-01A", "ground_temperature", "Sub-surface Soil Thermistor Array (-10cm)",
                "Decagon 5TM Soil Probe", false, true, "operational", "v1.9.4", 0.2, 22.0, "°C", -40.0, 65.0, 0, "2025-08-15", "Sub-surface soil thermal telemetry probe"));
        list.add(new InstrumentConfig(stationId + "-GND-01B", "ground_temperature", "Backup Ground Surface Contact Probe",
                "Omega PR-11-2 Surface RTD", true, false, "operational", "v1.9.4", 0.2, 21.8, "°C", -40.0, 65.0, 0, "2025-08-15", "Direct ground thermal contact backup"));

        list.add(new InstrumentConfig(stationId + "-BAR-01A", "barometric_pressure", "Primary Silicon Piezoresistive Barometer",
                "Vaisala PTB110 Class A", false, true, "operational", "v2.2.0", 1.0, 1012.2, "hPa", 500.0, 1100.0, 0, "2026-04-12", "Triple transducer internally averaged"));
        list.add(new InstrumentConfig(stationId + "-BAR-01B", "barometric_pressure", "Secondary Resonant Cylinder Barometer",
                "Setra Model 278 Barometric", true, false, "operational", "v2.2.0", 0.5, 1012.4, "hPa", 500.0, 1100.0, 0, "2025-11-04", "High stability pressure reference standby"));

        list.add(new InstrumentConfig(stationId + "-SUN-01A", "sunshine", "Thermopile Pyranometer (Global Radiation)",
                "Kipp & Zonen CMP11 ISO 9060", false, true, "operational", "v2.0.1", 1.0, 480.0, "W/m²", 0.0, 1500.0, 0, "2026-01-15", "Secondary standard thermopile, heated dome"));
        list.add(new InstrumentConfig(stationId + "-SUN-01B", "sunshine", "Silicon Photodiode Pyranometer",
                "Apogee SP-110 Pyranometer", true, false, "operational", "v2.0.1", 1.0, 476.0, "W/m²", 0.0, 1500.0, 0, "2025-07-22", "Fast response photodiode backup"));

        list.add(new InstrumentConfig(stationId + "-RNF-01A", "rainfall_24h", "Dual Tipping-Bucket Rain Gauge (0.1mm)",
                "Hydrological Services TB3", false, true, "operational", "v1.7.2", 10.0, 0.0, "mm", 0.0, 1200.0, 0, "2026-02-28", "Heated funnel monsoon-grade gauge"));
        list.add(new InstrumentConfig(stationId + "-RNF-01B", "rainfall_24h", "Backup Optical Disdrometer / Rain Sensor",
                "OTT Pluvio2 L Drop Counter", true, false, "operational", "v1.7.2", 2.0, 0.0, "mm", 0.0, 1200.0, 0, "2025-10-19", "Optical precipitation detector backup"));

        return list;
    }

    public static List<SoftwareModule> createSoftwareModules() {
        List<SoftwareModule> list = new ArrayList<>();
        list.add(new SoftwareModule("MOD-WND-DRV", "Ultrasonic Anemometer Acoustic DSP Driver", "v2.4.1", "v2.5.0-LTS",
                "instrument_drivers", "Optimized sound velocity temperature compensation & cyclone/gale turbulence filtering", "2026-01-14 04:00", "active"));
        list.add(new SoftwareModule("MOD-PWR-CTRL", "Adaptive Microgrid & High-Wind Turbine Safety Controller", "v3.1.2", "v3.2.0-PATCH",
                "power_controller", "Dynamic turbine pitch feathering algorithm & battery thermal throttling", "2026-02-01 12:30", "active"));
        list.add(new SoftwareModule("MOD-SAT-UPL", "INSAT-3DR / Orbital Burst Compressed Telemetry Engine", "v2.0.4", "v2.1.0-EXP",
                "satellite_telemetry", "Zstandard micro-chunking with 64-bit cryptographic CRC verification", "2026-02-20 09:15", "active"));
        list.add(new SoftwareModule("MOD-DATA-AGG", "Local Station Statistical Aggregator & Spike Filter", "v1.9.0", "v2.0.0-MAJOR",
                "local_aggregator", "3-sigma Hampel outlier filter and 24-hour circular rolling buffer", "2025-11-30 18:40", "active"));
        return list;
    }

    private static WeatherStation buildIndianStation(
            String id, String code, String name, String state, String region, String terrain,
            double lat, double lon, double elevM,
            double baseTemp, double basePress, double baseWind, double baseRain,
            String status, boolean heatingActive, String satConstellation) {

        WeatherStation s = new WeatherStation();
        s.setId(id);
        s.setCode(code);
        s.setName(name);
        s.setState(state);
        s.setCountry("India");
        s.setRegion(region);
        s.setTerrain(terrain);
        s.setLatitude(lat);
        s.setLongitude(lon);
        s.setElevationM(elevM);
        s.setInstalledDate("2024-03-15");
        s.setOverallStatus(status);
        s.setDataSource("IMD Baseline (Syncing Live)");
        boolean isEastOrSouthZone = "East India".equalsIgnoreCase(region)
                || "South India".equalsIgnoreCase(region)
                || "Northeast India".equalsIgnoreCase(region)
                || "Island Territories".equalsIgnoreCase(region);
        if (isEastOrSouthZone) {
            s.setAssignedOperatorId("role_station_oper_east");
            s.setAssignedOperatorEmail("operator.east@gmail.com");
            s.setAssignedOperatorName("Priya Nair — East & South Zone Operator");
        } else {
            s.setAssignedOperatorId("role_station_oper");
            s.setAssignedOperatorEmail("weather.operator@gmail.com");
            s.setAssignedOperatorName("Arjun Mehta — North & West Zone Operator");
        }
        s.setInstruments(createDefaultInstruments(id));
        s.setSoftwareModules(createSoftwareModules());

        PowerSystemState p = new PowerSystemState();
        p.setBatteryLevel(status.equals("critical") ? 58.0 : status.equals("warning") ? 72.0 : 92.0);
        p.setBatteryVoltage(status.equals("critical") ? 25.1 : 27.9);
        p.setBatteryCapacityAh(320.0);
        p.setSolarInputWatts(Math.round(Math.max(80.0, 420.0 - Math.abs(lat - 20.0) * 6.0)));
        p.setWindTurbineRpm(Math.round(baseWind * 9.2));
        p.setWindTurbineWatts(Math.min(500.0, Math.round(baseWind * 6.8)));
        p.setWindTurbineState("generating");
        p.setAuxiliaryGeneratorWatts(0.0);
        p.setAuxiliaryGeneratorState("standby");
        p.setHeatingElementsActive(heatingActive);
        p.setTotalConsumptionWatts(heatingActive ? 115.0 : 55.0);
        p.setHighWindCutoffThresholdKmh(75.0);
        p.setHighWindHazard(false);
        p.recalculateNetPower();
        s.setPower(p);

        SatelliteCommunicationState sat = new SatelliteCommunicationState();
        sat.setLinkStatus(status.equals("warning") ? "degraded" : "connected");
        sat.setConstellation(satConstellation);
        sat.setSignalStrengthDbm(status.equals("warning") ? -87.0 : -73.0);
        sat.setSnrDb(status.equals("warning") ? 11.4 : 20.2);
        sat.setUplinkFrequencyMhz(402.75);
        sat.setDownlinkFrequencyMhz(468.82);
        sat.setLastUplinkTimestamp("2 mins ago");
        sat.setNextPassCountdownSec(120 + (id.hashCode() & 0xFF));
        sat.setQueuedPackets(status.equals("warning") ? 3 : 0);
        sat.setPacketsTransmittedTotal(18450);
        sat.setTransmissionBitrateKbps(9.6);
        s.setSatellite(sat);

        s.setLatestReading(new WeatherReadingPoint(
                Instant.now().toString(), "Now",
                baseTemp, Math.round((baseTemp - 1.5) * 10.0) / 10.0,
                basePress, baseWind, 245.0, "WSW",
                460.0, 7.2, baseRain, 120, 1
        ));
        s.setHistory24h(generate24hHistory(baseTemp, basePress, baseWind, baseRain));
        s.setFaults(new ArrayList<>());
        s.setLocalProcessingStats(new LocalProcessingStats(86400, 42, 9.0, 34.0));
        s.syncInstrumentReadingsFromLatest();
        return s;
    }

    public static List<WeatherStation> loadInitialStations() {
        List<WeatherStation> stations = new ArrayList<>();

        // WS-101 to WS-130: Pan-India IMD / Automated Weather Stations
        stations.add(buildIndianStation("WS-101", "IMD-DEL-101", "New Delhi (Safdarjung)", "Delhi", "North India", "Indo-Gangetic Plain", 28.5844, 77.2058, 216, 20.4, 991.0, 11.2, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-102", "IMD-BOM-102", "Mumbai (Santacruz)", "Maharashtra", "West India", "Coastal", 19.0896, 72.8656, 14, 28.2, 1011.5, 16.8, 1.4, "normal", false, "INSAT-3DR MetSat"));

        WeatherStation leh = buildIndianStation("WS-103", "IMD-LEH-103", "Leh High-Altitude Observatory", "Ladakh", "Himalayan North", "Himalayan", 34.1526, 77.5771, 3500, -9.5, 672.0, 32.4, 0.4, "warning", true, "INSAT-3DS Polar");
        for (InstrumentConfig c : leh.getInstruments()) {
            if ("wind_speed".equals(c.getType()) && !c.isBackup()) {
                c.setHealth("degraded");
                c.setErrorCount(14);
                c.setNotes("Acoustic transducer attenuation due to sub-zero rime ice glaze");
            }
        }
        leh.getFaults().add(new SystemFaultReport("FLT-103-01", "WS-103", "Today 08:24", "Instruments", "warning",
                "WND-ATTN-71", "Primary Ultrasonic Anemometer acoustic signal attenuation (rime ice suspected at 3500m)",
                false, false, "Switch to backup 3-cup mechanical anemometer or keep de-icing heater active"));
        stations.add(leh);

        stations.add(buildIndianStation("WS-104", "IMD-COK-104", "Kochi Naval AWS", "Kerala", "South India", "Coastal", 9.9312, 76.2673, 3, 27.6, 1010.8, 14.5, 12.6, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-105", "IMD-JSA-105", "Jaisalmer Thar Observatory", "Rajasthan", "West India", "Thar Desert", 26.9157, 70.9083, 225, 24.8, 988.2, 18.0, 0.0, "normal", false, "INSAT-3DR MetSat"));

        WeatherStation sohra = buildIndianStation("WS-106", "IMD-SOH-106", "Cherrapunji (Sohra) AWS", "Meghalaya", "Northeast India", "Northeast Hills", 25.2702, 91.7323, 1484, 15.2, 855.0, 21.0, 34.8, "critical", false, "INSAT-3DS Polar");
        for (InstrumentConfig c : sohra.getInstruments()) {
            if ("ground_temperature".equals(c.getType()) && !c.isBackup()) {
                c.setHealth("fault");
                c.setErrorCount(48);
                c.setNotes("Soil probe moisture ingress detected during heavy orographic rain");
            }
        }
        sohra.getFaults().add(new SystemFaultReport("FLT-106-01", "WS-106", "Today 06:12", "Instruments", "critical",
                "SOIL-MOIST-04", "Sub-surface soil thermistor channel open-circuit due to monsoon waterlogging.",
                false, false, "Switch to backup Ground Surface Contact Probe via maintenance console"));
        stations.add(sohra);

        stations.add(buildIndianStation("WS-107", "IMD-BLR-107", "Bengaluru (Palace Ground)", "Karnataka", "South India", "Deccan Plateau", 12.9716, 77.5946, 920, 22.8, 912.0, 12.4, 0.8, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-108", "IMD-MAA-108", "Chennai (Nungambakkam)", "Tamil Nadu", "South India", "Coastal", 13.0827, 80.2707, 16, 27.9, 1011.2, 19.2, 6.4, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-109", "IMD-CCU-109", "Kolkata (Alipore)", "West Bengal", "East India", "Indo-Gangetic Plain", 22.5726, 88.3639, 9, 23.4, 1013.4, 9.8, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-110", "IMD-HYD-110", "Hyderabad (Begumpet)", "Telangana", "South India", "Deccan Plateau", 17.3850, 78.4867, 545, 24.5, 954.0, 11.0, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-111", "IMD-PNQ-111", "Pune IMD Observatory", "Maharashtra", "West India", "Deccan Plateau", 18.5204, 73.8567, 559, 23.1, 951.2, 10.6, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-112", "IMD-AMD-112", "Ahmedabad AWS", "Gujarat", "West India", "Indo-Gangetic Plain", 23.0225, 72.5714, 53, 25.0, 1008.5, 13.4, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-113", "IMD-JAI-113", "Jaipur (Sanganer)", "Rajasthan", "North India", "Thar Desert", 26.9124, 75.7873, 390, 21.6, 970.4, 12.1, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-114", "IMD-LKO-114", "Lucknow (Amausi)", "Uttar Pradesh", "North India", "Indo-Gangetic Plain", 26.8467, 80.9462, 128, 19.8, 1000.2, 8.9, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-115", "IMD-BPL-115", "Bhopal (Bairagarh)", "Madhya Pradesh", "Central India", "Deccan Plateau", 23.2599, 77.4126, 523, 21.4, 955.8, 10.2, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-116", "IMD-NAG-116", "Nagpur (Sonegaon)", "Maharashtra", "Central India", "Deccan Plateau", 21.1458, 79.0882, 310, 23.6, 978.4, 9.5, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-117", "IMD-PAT-117", "Patna Airport AWS", "Bihar", "East India", "Indo-Gangetic Plain", 25.5941, 85.1376, 53, 20.8, 1009.0, 8.4, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-118", "IMD-BBI-118", "Bhubaneswar AWS", "Odisha", "East India", "Coastal", 20.2961, 85.8245, 45, 24.9, 1009.8, 14.2, 0.6, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-119", "IMD-GAU-119", "Guwahati (Borjhar)", "Assam", "Northeast India", "Northeast Hills", 26.1445, 91.7362, 54, 21.2, 1008.6, 7.6, 0.4, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-120", "IMD-IXC-120", "Chandigarh Shivalik AWS", "Chandigarh", "North India", "Indo-Gangetic Plain", 30.7333, 76.7794, 321, 17.6, 978.2, 9.4, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-121", "IMD-SXR-121", "Srinagar Observatory", "Jammu and Kashmir", "Himalayan North", "Himalayan", 34.0837, 74.7973, 1585, 4.8, 845.2, 8.2, 1.2, "normal", true, "INSAT-3DS Polar"));
        stations.add(buildIndianStation("WS-122", "IMD-SLV-122", "Shimla Ridge Observatory", "Himachal Pradesh", "Himalayan North", "Himalayan", 31.1048, 77.1734, 2205, 8.4, 784.0, 14.8, 0.0, "normal", true, "INSAT-3DS Polar"));
        stations.add(buildIndianStation("WS-123", "IMD-DED-123", "Dehradun Doon Valley AWS", "Uttarakhand", "Himalayan North", "Himalayan", 30.3165, 78.0322, 640, 15.6, 942.0, 7.8, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-124", "IMD-GOI-124", "Panaji (Altinho) Observatory", "Goa", "West India", "Coastal", 15.4909, 73.8278, 58, 27.4, 1006.8, 15.4, 2.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-125", "IMD-TRV-125", "Thiruvananthapuram Observatory", "Kerala", "South India", "Coastal", 8.5241, 76.9366, 64, 27.2, 1004.5, 13.2, 8.4, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-126", "IMD-VTZ-126", "Visakhapatnam Cyclone Center", "Andhra Pradesh", "South India", "Coastal", 17.6868, 83.2185, 45, 26.8, 1008.9, 20.5, 3.2, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-127", "IMD-IXR-127", "Ranchi (Hinoo) AWS", "Jharkhand", "East India", "Deccan Plateau", 23.3441, 85.3096, 651, 19.6, 940.8, 9.2, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-128", "IMD-RPR-128", "Raipur (Mana) AWS", "Chhattisgarh", "Central India", "Deccan Plateau", 21.2514, 81.6296, 298, 22.8, 980.4, 8.6, 0.0, "normal", false, "INSAT-3DR MetSat"));
        stations.add(buildIndianStation("WS-129", "IMD-GTK-129", "Gangtok Himalayan AWS", "Sikkim", "Northeast India", "Himalayan", 27.3389, 88.6065, 1812, 9.8, 821.4, 11.4, 1.8, "normal", true, "INSAT-3DS Polar"));
        stations.add(buildIndianStation("WS-130", "IMD-IXZ-130", "Port Blair Bay Observatory", "Andaman and Nicobar Islands", "Island Territories", "Island Territory", 11.6234, 92.7265, 79, 28.4, 1003.2, 22.6, 14.2, "normal", false, "INSAT-3DR MetSat"));

        return stations;
    }
}
