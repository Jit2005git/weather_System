import { WeatherStation, WeatherReadingPoint, InstrumentConfig, SoftwareModule, SystemFaultReport } from '../types/weather';

export function getCardinalDirection(degrees: number): string {
  const cardinals = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(((degrees % 360) / 22.5)) % 16;
  return cardinals[index];
}

function generate24hHistory(baseTemp: number, basePress: number, baseWind: number, rainTotal: number): WeatherReadingPoint[] {
  const points: WeatherReadingPoint[] = [];
  const now = new Date();
  
  for (let i = 24; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 60 * 60 * 1000);
    const hour = d.getHours();
    const timeLabel = `${hour.toString().padStart(2, '0')}:00`;
    
    // Diurnal cycle for temp and sun
    const solarFactor = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
    const airTemp = +(baseTemp - 3 + solarFactor * 7 + (Math.sin(i * 0.7) * 0.8)).toFixed(1);
    const groundTemp = +(airTemp - 1.2 + (solarFactor * 4)).toFixed(1);
    const pressure = +(basePress + Math.cos(i * 0.25) * 4.5).toFixed(1);
    const windSpeed = Math.max(2, +(baseWind + Math.sin(i * 0.9) * 12).toFixed(1));
    const windDirection = Math.round((210 + (i * 14) + Math.sin(i) * 20) % 360);
    const sunshineWatts = Math.round(solarFactor * 850);
    const sunshineHours = +(solarFactor * (24 - i) * 0.45).toFixed(2);
    // Cumulative rainfall over 24h
    const rainProgress = Math.min(1, (24 - i) / 24);
    const rain24h = +(rainTotal * Math.pow(rainProgress, 1.3)).toFixed(1);

    points.push({
      timestamp: d.toISOString(),
      timeLabel,
      airTemperature: airTemp,
      groundTemperature: groundTemp,
      barometricPressure: pressure,
      windSpeed,
      windDirection,
      windDirectionCardinal: getCardinalDirection(windDirection),
      sunshineWattsM2: sunshineWatts,
      sunshineHoursAccumulated: Math.min(11.2, sunshineHours),
      rainfall24hMm: rain24h,
      rawSampleCount: 120,
      filteredNoiseCount: Math.floor(Math.random() * 4)
    });
  }
  return points;
}

function createDefaultInstruments(stationId: string, overrides?: Partial<Record<string, Partial<InstrumentConfig>>>): InstrumentConfig[] {
  const defaults: InstrumentConfig[] = [
    // Wind Speed - Primary Ultrasonic & Backup Cup
    {
      id: `${stationId}-WND-01A`,
      type: 'wind_speed',
      name: 'Primary 2D Ultrasonic Anemometer',
      sensorModel: 'Vaisala WMT700 Acoustic',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v2.4.1',
      sampleRateHz: 4,
      lastReading: 34.2,
      unit: 'km/h',
      minRange: 0,
      maxRange: 250,
      errorCount: 0,
      lastCalibrated: '2026-02-10',
      notes: 'No moving parts, heated de-icing head'
    },
    {
      id: `${stationId}-WND-01B`,
      type: 'wind_speed',
      name: 'Secondary 3-Cup Mechanical Anemometer',
      sensorModel: 'Gill WindObserver II',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v2.4.1',
      sampleRateHz: 1,
      lastReading: 33.8,
      unit: 'km/h',
      minRange: 0,
      maxRange: 200,
      errorCount: 0,
      lastCalibrated: '2025-11-18',
      notes: 'Mechanical backup with opto-electronic chopper'
    },

    // Wind Direction
    {
      id: `${stationId}-DIR-01A`,
      type: 'wind_direction',
      name: 'Primary Optical Wind Vane',
      sensorModel: 'MetOne 020C Wind Vane',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v2.1.0',
      sampleRateHz: 2,
      lastReading: 245,
      unit: '°',
      minRange: 0,
      maxRange: 360,
      errorCount: 0,
      lastCalibrated: '2026-03-01',
      notes: 'Optical shaft encoder with 1° precision'
    },
    {
      id: `${stationId}-DIR-01B`,
      type: 'wind_direction',
      name: 'Secondary Magnetoresistive Vane',
      sensorModel: 'Rotronic MR-Vane',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v2.1.0',
      sampleRateHz: 1,
      lastReading: 242,
      unit: '°',
      minRange: 0,
      maxRange: 360,
      errorCount: 0,
      lastCalibrated: '2025-10-14',
      notes: 'Solid-state magnetic resolver backup'
    },

    // Air Temperature
    {
      id: `${stationId}-TMP-01A`,
      type: 'air_temperature',
      name: 'Primary Platinum RTD Air Temp Probe',
      sensorModel: 'Campbell Scientific 107-L (Pt100)',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v3.0.2',
      sampleRateHz: 1,
      lastReading: -4.8,
      unit: '°C',
      minRange: -60,
      maxRange: 60,
      errorCount: 0,
      lastCalibrated: '2026-01-20',
      notes: 'Mounted in 10-plate solar radiation shield'
    },
    {
      id: `${stationId}-TMP-01B`,
      type: 'air_temperature',
      name: 'Secondary Thermistor Air Probe',
      sensorModel: 'YSI 44006 Precision NTC',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v3.0.2',
      sampleRateHz: 1,
      lastReading: -4.9,
      unit: '°C',
      minRange: -50,
      maxRange: 50,
      errorCount: 0,
      lastCalibrated: '2025-09-08',
      notes: 'Calibrated thermistor array standby'
    },

    // Ground Temperature
    {
      id: `${stationId}-GND-01A`,
      type: 'ground_temperature',
      name: 'Sub-surface Soil Thermistor Array (-10cm)',
      sensorModel: 'Decagon 5TM Soil Probe',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v1.9.4',
      sampleRateHz: 0.2,
      lastReading: -1.2,
      unit: '°C',
      minRange: -40,
      maxRange: 50,
      errorCount: 0,
      lastCalibrated: '2025-08-15',
      notes: 'Permafrost interface buried probe'
    },
    {
      id: `${stationId}-GND-01B`,
      type: 'ground_temperature',
      name: 'Backup Ground Surface Contact Probe',
      sensorModel: 'Omega PR-11-2 Surface RTD',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v1.9.4',
      sampleRateHz: 0.2,
      lastReading: -1.4,
      unit: '°C',
      minRange: -40,
      maxRange: 50,
      errorCount: 0,
      lastCalibrated: '2025-08-15',
      notes: 'Direct ground thermal contact backup'
    },

    // Barometric Pressure
    {
      id: `${stationId}-BAR-01A`,
      type: 'barometric_pressure',
      name: 'Primary Silicon Piezoresistive Barometer',
      sensorModel: 'Vaisala PTB110 Class A',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v2.2.0',
      sampleRateHz: 1,
      lastReading: 1014.2,
      unit: 'hPa',
      minRange: 500,
      maxRange: 1100,
      errorCount: 0,
      lastCalibrated: '2026-04-12',
      notes: 'Triple transducer internally averaged'
    },
    {
      id: `${stationId}-BAR-01B`,
      type: 'barometric_pressure',
      name: 'Secondary Resonant Cylinder Barometer',
      sensorModel: 'Setra Model 278 Barometric',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v2.2.0',
      sampleRateHz: 0.5,
      lastReading: 1014.5,
      unit: 'hPa',
      minRange: 500,
      maxRange: 1100,
      errorCount: 0,
      lastCalibrated: '2025-11-04',
      notes: 'High stability pressure reference standby'
    },

    // Sunshine
    {
      id: `${stationId}-SUN-01A`,
      type: 'sunshine',
      name: 'Thermopile Pyranometer (Global Radiation)',
      sensorModel: 'Kipp & Zonen CMP11 ISO 9060',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v2.0.1',
      sampleRateHz: 1,
      lastReading: 480,
      unit: 'W/m²',
      minRange: 0,
      maxRange: 1500,
      errorCount: 0,
      lastCalibrated: '2026-01-15',
      notes: 'Secondary standard thermopile, heated dome'
    },
    {
      id: `${stationId}-SUN-01B`,
      type: 'sunshine',
      name: 'Silicon Photodiode Pyranometer',
      sensorModel: 'Apogee SP-110 Pyranometer',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v2.0.1',
      sampleRateHz: 1,
      lastReading: 476,
      unit: 'W/m²',
      minRange: 0,
      maxRange: 1500,
      errorCount: 0,
      lastCalibrated: '2025-07-22',
      notes: 'Fast response photodiode backup'
    },

    // Rainfall 24h
    {
      id: `${stationId}-RNF-01A`,
      type: 'rainfall_24h',
      name: 'Dual Tipping-Bucket Rain Gauge (0.1mm)',
      sensorModel: 'Hydrological Services TB3',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v1.7.2',
      sampleRateHz: 10,
      lastReading: 12.4,
      unit: 'mm',
      minRange: 0,
      maxRange: 500,
      errorCount: 0,
      lastCalibrated: '2026-02-28',
      notes: 'Heated funnel anti-snow / anti-clog'
    },
    {
      id: `${stationId}-RNF-01B`,
      type: 'rainfall_24h',
      name: 'Backup Optical Disdrometer / Rain Sensor',
      sensorModel: 'OTT Pluvio2 L Drop Counter',
      isBackup: true,
      isActive: false,
      health: 'operational',
      driverVersion: 'v1.7.2',
      sampleRateHz: 2,
      lastReading: 12.2,
      unit: 'mm',
      minRange: 0,
      maxRange: 500,
      errorCount: 0,
      lastCalibrated: '2025-10-19',
      notes: 'Optical precipitation detector backup'
    }
  ];

  if (overrides) {
    return defaults.map((item) => {
      const override = overrides[item.type];
      if (override) {
        return { ...item, ...override };
      }
      return item;
    });
  }

  return defaults;
}

function createSoftwareModules(): SoftwareModule[] {
  return [
    {
      id: 'MOD-WND-DRV',
      name: 'Ultrasonic Anemometer Acoustic DSP Driver',
      currentVersion: 'v2.4.1',
      availableVersion: 'v2.5.0-LTS',
      targetSubsystem: 'instrument_drivers',
      description: 'Optimized sound velocity temperature compensation & gale turbulence filtering',
      lastDeployed: '2026-01-14 04:00',
      status: 'active'
    },
    {
      id: 'MOD-PWR-CTRL',
      name: 'Adaptive Microgrid & High-Wind Turbine Safety Controller',
      currentVersion: 'v3.1.2',
      availableVersion: 'v3.2.0-PATCH',
      targetSubsystem: 'power_controller',
      description: 'Dynamic turbine pitch feathering algorithm & battery thermal throttling',
      lastDeployed: '2026-02-01 12:30',
      status: 'active'
    },
    {
      id: 'MOD-SAT-UPL',
      name: 'Orbital Satellite Burst Compressed Telemetry Engine',
      currentVersion: 'v2.0.4',
      availableVersion: 'v2.1.0-EXP',
      targetSubsystem: 'satellite_telemetry',
      description: 'Zstandard micro-chunking with 64-bit cryptographic CRC verification',
      lastDeployed: '2026-02-20 09:15',
      status: 'active'
    },
    {
      id: 'MOD-DATA-AGG',
      name: 'Local Station Statistical Aggregator & Spike Filter',
      currentVersion: 'v1.9.0',
      availableVersion: 'v2.0.0-MAJOR',
      targetSubsystem: 'local_aggregator',
      description: '3-sigma Hampel outlier filter and 24-hour circular rolling buffer',
      lastDeployed: '2025-11-30 18:40',
      status: 'active'
    }
  ];
}

export const INITIAL_WEATHER_STATIONS: WeatherStation[] = [
  {
    id: 'WS-101',
    code: 'ALPN-101',
    name: 'Mount Sentinel High Peak',
    region: 'Northern Continental Divide',
    terrain: 'Alpine Ridge',
    latitude: 52.8712,
    longitude: -118.2341,
    elevationM: 2840,
    installedDate: '2023-06-15',
    overallStatus: 'normal',
    instruments: createDefaultInstruments('WS-101'),
    power: {
      batteryLevel: 88,
      batteryVoltage: 27.2,
      batteryCapacityAh: 320,
      solarInputWatts: 340,
      windTurbineRpm: 420,
      windTurbineWatts: 280,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: true,
      totalConsumptionWatts: 85,
      netPowerWatts: 535,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: 'connected',
      constellation: 'Orbital-MetSat 4B',
      signalStrengthDbm: -76,
      snrDb: 18.4,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '2 mins ago',
      nextPassCountdownSec: 142,
      queuedPackets: 0,
      packetsTransmittedTotal: 18450,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: -8.4,
      groundTemperature: -3.8,
      barometricPressure: 714.2,
      windSpeed: 44.6,
      windDirection: 275,
      windDirectionCardinal: 'W',
      sunshineWattsM2: 520,
      sunshineHoursAccumulated: 6.8,
      rainfall24hMm: 18.2,
      rawSampleCount: 120,
      filteredNoiseCount: 2
    },
    history24h: generate24hHistory(-8.4, 714, 42, 18.2),
    softwareModules: createSoftwareModules(),
    faults: [],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 214,
      bufferOccupancyPercent: 12,
      averageLatencyMs: 42
    }
  },

  {
    id: 'WS-102',
    code: 'TAIG-102',
    name: 'Aurora Boreal Basin',
    region: 'Subarctic Shield',
    terrain: 'Taiga Valley',
    latitude: 61.4128,
    longitude: -121.7891,
    elevationM: 380,
    installedDate: '2023-08-20',
    overallStatus: 'normal',
    instruments: createDefaultInstruments('WS-102'),
    power: {
      batteryLevel: 94,
      batteryVoltage: 28.1,
      batteryCapacityAh: 400,
      solarInputWatts: 420,
      windTurbineRpm: 210,
      windTurbineWatts: 95,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: false,
      totalConsumptionWatts: 45,
      netPowerWatts: 470,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: 'connected',
      constellation: 'Orbital-MetSat 4B',
      signalStrengthDbm: -72,
      snrDb: 21.0,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '4 mins ago',
      nextPassCountdownSec: 280,
      queuedPackets: 0,
      packetsTransmittedTotal: 22100,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: 3.2,
      groundTemperature: 1.8,
      barometricPressure: 1018.4,
      windSpeed: 14.5,
      windDirection: 140,
      windDirectionCardinal: 'SE',
      sunshineWattsM2: 680,
      sunshineHoursAccumulated: 8.5,
      rainfall24hMm: 4.1,
      rawSampleCount: 120,
      filteredNoiseCount: 1
    },
    history24h: generate24hHistory(3.2, 1018, 14, 4.1),
    softwareModules: createSoftwareModules(),
    faults: [],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 89,
      bufferOccupancyPercent: 8,
      averageLatencyMs: 38
    }
  },

  {
    id: 'WS-103',
    code: 'GLAC-103',
    name: 'Glacier Gap North Pass',
    region: 'St. Elias Massif',
    terrain: 'Glacier Pass',
    latitude: 60.1284,
    longitude: -139.4421,
    elevationM: 1950,
    installedDate: '2024-05-11',
    overallStatus: 'warning',
    instruments: createDefaultInstruments('WS-103', {
      // Primary anemometer degraded due to riming ice
      wind_speed: {
        health: 'degraded',
        errorCount: 14,
        notes: 'Acoustic transducer attenuation due to rime ice glaze'
      }
    }),
    power: {
      batteryLevel: 62,
      batteryVoltage: 25.4,
      batteryCapacityAh: 400,
      solarInputWatts: 90,
      windTurbineRpm: 680,
      windTurbineWatts: 420,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: true,
      totalConsumptionWatts: 140,
      netPowerWatts: 370,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: 'degraded',
      constellation: 'Orbital-MetSat 2A',
      signalStrengthDbm: -89,
      snrDb: 10.2,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '11 mins ago',
      nextPassCountdownSec: 54,
      queuedPackets: 4,
      packetsTransmittedTotal: 15320,
      transmissionBitrateKbps: 4.8
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: -16.8,
      groundTemperature: -12.4,
      barometricPressure: 802.1,
      windSpeed: 58.2,
      windDirection: 310,
      windDirectionCardinal: 'NW',
      sunshineWattsM2: 120,
      sunshineHoursAccumulated: 2.1,
      rainfall24hMm: 29.8,
      rawSampleCount: 120,
      filteredNoiseCount: 12
    },
    history24h: generate24hHistory(-16.8, 802, 55, 29.8),
    softwareModules: createSoftwareModules(),
    faults: [
      {
        id: 'FLT-103-01',
        stationId: 'WS-103',
        timestamp: 'Today 08:24',
        subsystem: 'Instruments',
        severity: 'warning',
        code: 'WND-ATTN-71',
        message: 'Primary Ultrasonic Anemometer acoustic signal attenuation (82% rime ice suspected)',
        resolved: false,
        autoMitigated: false,
        remediationAction: 'Switch to backup 3-cup mechanical anemometer or cycle de-icing heater'
      }
    ],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 480,
      bufferOccupancyPercent: 28,
      averageLatencyMs: 65
    }
  },

  {
    id: 'WS-104',
    code: 'COAST-104',
    name: 'Mist Fjord Cape',
    region: 'Pacific Archipelago',
    terrain: 'Coastal Fjord',
    latitude: 54.3129,
    longitude: -130.4502,
    elevationM: 65,
    installedDate: '2023-04-10',
    overallStatus: 'normal',
    instruments: createDefaultInstruments('WS-104'),
    power: {
      batteryLevel: 98,
      batteryVoltage: 28.6,
      batteryCapacityAh: 320,
      solarInputWatts: 180,
      windTurbineRpm: 540,
      windTurbineWatts: 360,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: false,
      totalConsumptionWatts: 50,
      netPowerWatts: 490,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: 'connected',
      constellation: 'Orbital-MetSat 4B',
      signalStrengthDbm: -74,
      snrDb: 19.5,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '1 min ago',
      nextPassCountdownSec: 320,
      queuedPackets: 0,
      packetsTransmittedTotal: 29400,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: 9.1,
      groundTemperature: 8.4,
      barometricPressure: 994.0,
      windSpeed: 38.0,
      windDirection: 195,
      windDirectionCardinal: 'SSW',
      sunshineWattsM2: 240,
      sunshineHoursAccumulated: 3.4,
      rainfall24hMm: 46.5,
      rawSampleCount: 120,
      filteredNoiseCount: 3
    },
    history24h: generate24hHistory(9.1, 994, 38, 46.5),
    softwareModules: createSoftwareModules(),
    faults: [],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 130,
      bufferOccupancyPercent: 10,
      averageLatencyMs: 34
    }
  },

  {
    id: 'WS-105',
    code: 'DES-105',
    name: 'Red Plateau Basin',
    region: 'Arid High Wilderness',
    terrain: 'High Desert',
    latitude: 49.1204,
    longitude: -114.8821,
    elevationM: 1420,
    installedDate: '2024-01-09',
    overallStatus: 'normal',
    instruments: createDefaultInstruments('WS-105'),
    power: {
      batteryLevel: 100,
      batteryVoltage: 28.8,
      batteryCapacityAh: 320,
      solarInputWatts: 720,
      windTurbineRpm: 140,
      windTurbineWatts: 45,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: false,
      totalConsumptionWatts: 40,
      netPowerWatts: 725,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: 'connected',
      constellation: 'Orbital-MetSat 4B',
      signalStrengthDbm: -68,
      snrDb: 24.2,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: 'Just now',
      nextPassCountdownSec: 410,
      queuedPackets: 0,
      packetsTransmittedTotal: 17200,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: 24.6,
      groundTemperature: 31.2,
      barometricPressure: 864.5,
      windSpeed: 18.2,
      windDirection: 80,
      windDirectionCardinal: 'E',
      sunshineWattsM2: 940,
      sunshineHoursAccumulated: 10.8,
      rainfall24hMm: 0.0,
      rawSampleCount: 120,
      filteredNoiseCount: 0
    },
    history24h: generate24hHistory(24.6, 864, 18, 0.0),
    softwareModules: createSoftwareModules(),
    faults: [],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 42,
      bufferOccupancyPercent: 5,
      averageLatencyMs: 31
    }
  },

  {
    id: 'WS-106',
    code: 'TUND-106',
    name: 'Barren Grounds Permafrost',
    region: 'Keewatin Barrens',
    terrain: 'Arctic Tundra',
    latitude: 64.2981,
    longitude: -102.1904,
    elevationM: 210,
    installedDate: '2023-09-02',
    overallStatus: 'critical',
    instruments: createDefaultInstruments('WS-106', {
      // Fault on primary ground temperature probe
      ground_temperature: {
        health: 'fault',
        errorCount: 68,
        notes: 'Soil probe open-circuit; permafrost frost-heave shear detected'
      },
      // Backup cup anemometer calibration alert
      wind_speed: {
        isBackup: false,
        isActive: true,
        health: 'operational',
        lastReading: 82.5
      }
    }),
    power: {
      batteryLevel: 41,
      batteryVoltage: 24.3,
      batteryCapacityAh: 400,
      solarInputWatts: 45,
      windTurbineRpm: 0,
      windTurbineWatts: 0,
      windTurbineState: 'feathered_high_wind', // Shut down due to damaging wind!
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'locked_out_hazard',
      heatingElementsActive: false,
      totalConsumptionWatts: 35,
      netPowerWatts: 10,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: true
    },
    satellite: {
      linkStatus: 'connected',
      constellation: 'Orbital-MetSat 4B',
      signalStrengthDbm: -81,
      snrDb: 14.8,
      uplinkFrequencyMhz: 401.65,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '3 mins ago',
      nextPassCountdownSec: 92,
      queuedPackets: 2,
      packetsTransmittedTotal: 19800,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: -22.4,
      groundTemperature: -18.2,
      barometricPressure: 981.3,
      windSpeed: 82.5, // > 75 km/h threshold!
      windDirection: 350,
      windDirectionCardinal: 'N',
      sunshineWattsM2: 40,
      sunshineHoursAccumulated: 1.2,
      rainfall24hMm: 8.5,
      rawSampleCount: 120,
      filteredNoiseCount: 22
    },
    history24h: generate24hHistory(-22.4, 981, 78, 8.5),
    softwareModules: createSoftwareModules(),
    faults: [
      {
        id: 'FLT-106-01',
        stationId: 'WS-106',
        timestamp: 'Today 06:12',
        subsystem: 'Instruments',
        severity: 'critical',
        code: 'GND-OPENCIRCUIT-03',
        message: 'Primary soil thermistor probe open-circuit failure (frost-heave displacement)',
        resolved: false,
        autoMitigated: false,
        remediationAction: 'Switch to secondary surface contact RTD probe immediately'
      },
      {
        id: 'FLT-106-02',
        stationId: 'WS-106',
        timestamp: 'Today 09:40',
        subsystem: 'Power System',
        severity: 'warning',
        code: 'PWR-HIWIND-BRAKE',
        message: 'Wind turbine generator emergency aerodynamic feathering engaged (Sustained winds 82.5 km/h > 75 km/h limit)',
        resolved: false,
        autoMitigated: true,
        remediationAction: 'Automatic safety lockout active until wind drops below 60 km/h for 15 minutes'
      }
    ],
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 640,
      bufferOccupancyPercent: 22,
      averageLatencyMs: 74
    }
  }
];
