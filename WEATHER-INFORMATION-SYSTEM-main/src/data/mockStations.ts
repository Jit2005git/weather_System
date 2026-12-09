import { WeatherStation, WeatherReadingPoint, InstrumentConfig, SoftwareModule, SystemFaultReport } from '../types/weather';

export function getCardinalDirection(degrees: number): string {
  const cardinals = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(((degrees % 360) / 22.5)) % 16;
  return cardinals[(index + 16) % 16];
}

export function generate24hHistory(baseTemp: number, basePress: number, baseWind: number, rainTotal: number): WeatherReadingPoint[] {
  const points: WeatherReadingPoint[] = [];
  const now = new Date();

  for (let i = 24; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 60 * 60 * 1000);
    const hour = d.getHours();
    const timeLabel = `${hour.toString().padStart(2, '0')}:00`;

    const solarFactor = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
    const airTemp = +(baseTemp - 3 + solarFactor * 7 + Math.sin(i * 0.7) * 0.8).toFixed(1);
    const groundTemp = +(airTemp - 1.2 + solarFactor * 4).toFixed(1);
    const pressure = +(basePress + Math.cos(i * 0.25) * 4.5).toFixed(1);
    const windSpeed = Math.max(2, +(baseWind + Math.sin(i * 0.9) * 8).toFixed(1));
    const windDirection = Math.round((210 + i * 14 + Math.sin(i) * 20) % 360);
    const sunshineWatts = Math.round(solarFactor * 850);
    const sunshineHours = +(solarFactor * (24 - i) * 0.45).toFixed(2);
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
      filteredNoiseCount: (i * 3) % 4
    });
  }

  return points;
}

export function createDefaultInstruments(stationId: string, overrides?: Partial<Record<string, Partial<InstrumentConfig>>>): InstrumentConfig[] {
  const defaults: InstrumentConfig[] = [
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
      lastReading: 14.2,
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
      lastReading: 13.8,
      unit: 'km/h',
      minRange: 0,
      maxRange: 200,
      errorCount: 0,
      lastCalibrated: '2025-11-18',
      notes: 'Mechanical backup with opto-electronic chopper'
    },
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
      name: 'Secondary Potentiometric Wind Vane',
      sensorModel: 'RM Young 05103 Vane',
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
    {
      id: `${stationId}-TMP-01A`,
      type: 'air_temperature',
      name: 'Primary Pt100 4-Wire RTD Probe',
      sensorModel: 'Rotronic HC2A-S3',
      isBackup: false,
      isActive: true,
      health: 'operational',
      driverVersion: 'v3.0.2',
      sampleRateHz: 1,
      lastReading: 24.0,
      unit: '°C',
      minRange: -50,
      maxRange: 60,
      errorCount: 0,
      lastCalibrated: '2026-03-01',
      notes: 'Class 1/10 DIN platinum resistance thermometer in aspirated shield'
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
      lastReading: 23.9,
      unit: '°C',
      minRange: -50,
      maxRange: 50,
      errorCount: 0,
      lastCalibrated: '2025-09-08',
      notes: 'Calibrated thermistor array standby'
    },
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
      lastReading: 22.0,
      unit: '°C',
      minRange: -40,
      maxRange: 65,
      errorCount: 0,
      lastCalibrated: '2025-08-15',
      notes: 'Sub-surface soil thermal telemetry probe'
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
      lastReading: 21.8,
      unit: '°C',
      minRange: -40,
      maxRange: 65,
      errorCount: 0,
      lastCalibrated: '2025-08-15',
      notes: 'Direct ground thermal contact backup'
    },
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
      lastReading: 1012.2,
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
      lastReading: 1012.4,
      unit: 'hPa',
      minRange: 500,
      maxRange: 1100,
      errorCount: 0,
      lastCalibrated: '2025-11-04',
      notes: 'High stability pressure reference standby'
    },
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
      lastReading: 0.0,
      unit: 'mm',
      minRange: 0,
      maxRange: 1200,
      errorCount: 0,
      lastCalibrated: '2026-02-28',
      notes: 'Heated funnel monsoon-grade gauge'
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
      lastReading: 0.0,
      unit: 'mm',
      minRange: 0,
      maxRange: 1200,
      errorCount: 0,
      lastCalibrated: '2025-10-19',
      notes: 'Optical precipitation detector backup'
    }
  ];

  if (overrides) {
    return defaults.map((item) => {
      const override = overrides[item.type];
      return override ? { ...item, ...override } : item;
    });
  }
  return defaults;
}

export function createSoftwareModules(): SoftwareModule[] {
  return [
    {
      id: 'MOD-WND-DRV',
      name: 'Ultrasonic Anemometer Acoustic DSP Driver',
      currentVersion: 'v2.4.1',
      availableVersion: 'v2.5.0-LTS',
      targetSubsystem: 'instrument_drivers',
      description: 'Optimized sound velocity temperature compensation & cyclone/gale turbulence filtering',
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
      name: 'INSAT-3DR / Orbital Burst Compressed Telemetry Engine',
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

export function inferIndianRegion(state?: string, lat = 22.0, lon = 78.0): string {
  const s = (state || '').toLowerCase();
  if (s.includes('ladakh') || s.includes('jammu') || s.includes('kashmir') || s.includes('himachal') || s.includes('uttarakhand')) return 'Himalayan North';
  if (s.includes('assam') || s.includes('meghalaya') || s.includes('sikkim') || s.includes('arunachal') || s.includes('nagaland') || s.includes('manipur') || s.includes('mizoram') || s.includes('tripura')) return 'Northeast India';
  if (s.includes('andaman') || s.includes('lakshadweep')) return 'Island Territories';
  if (s.includes('kerala') || s.includes('tamil') || s.includes('karnataka') || s.includes('andhra') || s.includes('telangana') || s.includes('puducherry')) return 'South India';
  if (s.includes('maharashtra') || s.includes('gujarat') || s.includes('goa') || s.includes('rajasthan')) return 'West India';
  if (s.includes('west bengal') || s.includes('odisha') || s.includes('bihar') || s.includes('jharkhand')) return 'East India';
  if (s.includes('madhya') || s.includes('chhattisgarh')) return 'Central India';
  if (lat > 28) return 'North India';
  if (lon > 88) return 'Northeast India';
  if (lat < 18) return 'South India';
  return 'North India';
}

export function inferIndianTerrain(elevationM = 0, state?: string): string {
  if (elevationM >= 1200) return 'Himalayan';
  const s = (state || '').toLowerCase();
  if (s.includes('andaman') || s.includes('lakshadweep')) return 'Island Territory';
  if (s.includes('kerala') || s.includes('goa') || s.includes('odisha') || s.includes('tamil')) return 'Coastal';
  if (s.includes('rajasthan')) return 'Thar Desert';
  if (s.includes('meghalaya') || s.includes('assam')) return 'Northeast Hills';
  if (s.includes('karnataka') || s.includes('telangana') || s.includes('maharashtra') || s.includes('madhya')) return 'Deccan Plateau';
  return 'Indo-Gangetic Plain';
}

function buildIndianStation(
  id: string,
  code: string,
  name: string,
  state: string,
  region: string,
  terrain: string,
  lat: number,
  lon: number,
  elevM: number,
  baseTemp: number,
  basePress: number,
  baseWind: number,
  baseRain: number,
  status: 'normal' | 'warning' | 'critical' = 'normal',
  heatingActive = false,
  satConstellation = 'INSAT-3DR MetSat',
  faults: SystemFaultReport[] = [],
  instrumentOverrides?: Partial<Record<string, Partial<InstrumentConfig>>>
): WeatherStation {
  const isEastOrSouth =
    region === 'East India' ||
    region === 'South India' ||
    region === 'Northeast India' ||
    region === 'Island Territories';

  const solarWatts = Math.round(Math.max(80, 420 - Math.abs(lat - 20) * 6));
  const turbineWatts = Math.min(500, Math.round(baseWind * 6.8));
  const consumptionWatts = heatingActive ? 115 : 55;

  return {
    id,
    code,
    name,
    state,
    country: 'India',
    region,
    terrain,
    latitude: lat,
    longitude: lon,
    elevationM: elevM,
    installedDate: '2024-03-15',
    overallStatus: status,
    dataSource: 'IMD Baseline (Ready for Live Sync)',
    assignedOperatorId: isEastOrSouth ? 'role_station_oper_east' : 'role_station_oper',
    assignedOperatorEmail: isEastOrSouth ? 'operator.east@gmail.com' : 'weather.operator@gmail.com',
    assignedOperatorName: isEastOrSouth
      ? 'Priya Nair — East & South Zone Operator'
      : 'Arjun Mehta — North & West Zone Operator',
    instruments: createDefaultInstruments(id, instrumentOverrides),
    power: {
      batteryLevel: status === 'critical' ? 58 : status === 'warning' ? 72 : 92,
      batteryVoltage: status === 'critical' ? 25.1 : 27.9,
      batteryCapacityAh: 320,
      solarInputWatts: solarWatts,
      windTurbineRpm: Math.round(baseWind * 9.2),
      windTurbineWatts: turbineWatts,
      windTurbineState: 'generating',
      auxiliaryGeneratorWatts: 0,
      auxiliaryGeneratorState: 'standby',
      heatingElementsActive: heatingActive,
      totalConsumptionWatts: consumptionWatts,
      netPowerWatts: solarWatts + turbineWatts - consumptionWatts,
      highWindCutoffThresholdKmh: 75,
      isHighWindHazard: false
    },
    satellite: {
      linkStatus: status === 'warning' ? 'degraded' : 'connected',
      constellation: satConstellation,
      signalStrengthDbm: status === 'warning' ? -87 : -73,
      snrDb: status === 'warning' ? 11.4 : 20.2,
      uplinkFrequencyMhz: 402.75,
      downlinkFrequencyMhz: 468.82,
      lastUplinkTimestamp: '2 mins ago',
      nextPassCountdownSec: 180,
      queuedPackets: status === 'warning' ? 3 : 0,
      packetsTransmittedTotal: 18450,
      transmissionBitrateKbps: 9.6
    },
    latestReading: {
      timestamp: new Date().toISOString(),
      timeLabel: 'Now',
      airTemperature: baseTemp,
      groundTemperature: +(baseTemp - 1.5).toFixed(1),
      barometricPressure: basePress,
      windSpeed: baseWind,
      windDirection: 245,
      windDirectionCardinal: 'WSW',
      sunshineWattsM2: 460,
      sunshineHoursAccumulated: 7.2,
      rainfall24hMm: baseRain,
      rawSampleCount: 120,
      filteredNoiseCount: 1
    },
    history24h: generate24hHistory(baseTemp, basePress, baseWind, baseRain),
    softwareModules: createSoftwareModules(),
    faults,
    localProcessingStats: {
      samplesProcessedToday: 86400,
      outliersFilteredToday: 42,
      bufferOccupancyPercent: 9,
      averageLatencyMs: 34
    }
  };
}

export function createCustomIndianStation(params: {
  id: string;
  code?: string;
  name: string;
  state?: string;
  region?: string;
  terrain?: string;
  latitude: number;
  longitude: number;
  elevationM?: number;
  assignedOperatorEmail?: string;
}): WeatherStation {
  const state = params.state?.trim() || 'India';
  const region = params.region?.trim() || inferIndianRegion(state, params.latitude, params.longitude);
  const terrain = params.terrain?.trim() || inferIndianTerrain(params.elevationM || 0, state);
  const prefix = params.name.replace(/[^A-Za-z]/g, '').toUpperCase().padEnd(3, 'X').slice(0, 3);
  const code = params.code?.trim().toUpperCase() || `IMD-${prefix}-${params.id.replace(/\D/g, '')}`;
  const base = buildIndianStation(
    params.id,
    code,
    params.name.trim(),
    state,
    region,
    terrain,
    params.latitude,
    params.longitude,
    params.elevationM || 0,
    24.0,
    1011.0,
    12.0,
    0.0
  );
  if (params.assignedOperatorEmail) {
    base.assignedOperatorEmail = params.assignedOperatorEmail;
    if (params.assignedOperatorEmail === 'operator.east@gmail.com') {
      base.assignedOperatorId = 'role_station_oper_east';
      base.assignedOperatorName = 'Priya Nair — East & South Zone Operator';
    } else {
      base.assignedOperatorId = 'role_station_oper';
      base.assignedOperatorName = 'Arjun Mehta — North & West Zone Operator';
    }
  }
  return base;
}

export const INITIAL_WEATHER_STATIONS: WeatherStation[] = [
  buildIndianStation('WS-101', 'IMD-DEL-101', 'New Delhi (Safdarjung)', 'Delhi', 'North India', 'Indo-Gangetic Plain', 28.5844, 77.2058, 216, 20.4, 991.0, 11.2, 0.0),
  buildIndianStation('WS-102', 'IMD-BOM-102', 'Mumbai (Santacruz)', 'Maharashtra', 'West India', 'Coastal', 19.0896, 72.8656, 14, 28.2, 1011.5, 16.8, 1.4),
  buildIndianStation(
    'WS-103', 'IMD-LEH-103', 'Leh High-Altitude Observatory', 'Ladakh', 'Himalayan North', 'Himalayan',
    34.1526, 77.5771, 3500, -9.5, 672.0, 32.4, 0.4, 'warning', true, 'INSAT-3DS Polar',
    [{
      id: 'FLT-103-01',
      stationId: 'WS-103',
      timestamp: 'Today 08:24',
      subsystem: 'Instruments',
      severity: 'warning',
      code: 'WND-ATTN-71',
      message: 'Primary Ultrasonic Anemometer acoustic signal attenuation (rime ice suspected at 3500m)',
      resolved: false,
      autoMitigated: false,
      remediationAction: 'Switch to backup 3-cup mechanical anemometer or keep de-icing heater active'
    }],
    { wind_speed: { health: 'degraded', errorCount: 14, notes: 'Acoustic transducer attenuation due to sub-zero rime ice glaze' } }
  ),
  buildIndianStation('WS-104', 'IMD-COK-104', 'Kochi Naval AWS', 'Kerala', 'South India', 'Coastal', 9.9312, 76.2673, 3, 27.6, 1010.8, 14.5, 12.6),
  buildIndianStation('WS-105', 'IMD-JSA-105', 'Jaisalmer Thar Observatory', 'Rajasthan', 'West India', 'Thar Desert', 26.9157, 70.9083, 225, 24.8, 988.2, 18.0, 0.0),
  buildIndianStation(
    'WS-106', 'IMD-SOH-106', 'Cherrapunji (Sohra) AWS', 'Meghalaya', 'Northeast India', 'Northeast Hills',
    25.2702, 91.7323, 1484, 15.2, 855.0, 21.0, 34.8, 'critical', false, 'INSAT-3DS Polar',
    [{
      id: 'FLT-106-01',
      stationId: 'WS-106',
      timestamp: 'Today 06:12',
      subsystem: 'Instruments',
      severity: 'critical',
      code: 'SOIL-MOIST-04',
      message: 'Sub-surface soil thermistor channel open-circuit due to monsoon waterlogging.',
      resolved: false,
      autoMitigated: false,
      remediationAction: 'Switch to backup Ground Surface Contact Probe via maintenance console'
    }],
    { ground_temperature: { health: 'fault', errorCount: 48, notes: 'Soil probe moisture ingress detected during heavy orographic rain' } }
  ),
  buildIndianStation('WS-107', 'IMD-BLR-107', 'Bengaluru (Palace Ground)', 'Karnataka', 'South India', 'Deccan Plateau', 12.9716, 77.5946, 920, 22.8, 912.0, 12.4, 0.8),
  buildIndianStation('WS-108', 'IMD-MAA-108', 'Chennai (Nungambakkam)', 'Tamil Nadu', 'South India', 'Coastal', 13.0827, 80.2707, 16, 27.9, 1011.2, 19.2, 6.4),
  buildIndianStation('WS-109', 'IMD-CCU-109', 'Kolkata (Alipore)', 'West Bengal', 'East India', 'Indo-Gangetic Plain', 22.5726, 88.3639, 9, 23.4, 1013.4, 9.8, 0.0),
  buildIndianStation('WS-110', 'IMD-HYD-110', 'Hyderabad (Begumpet)', 'Telangana', 'South India', 'Deccan Plateau', 17.3850, 78.4867, 545, 24.5, 954.0, 11.0, 0.0),
  buildIndianStation('WS-111', 'IMD-PNQ-111', 'Pune IMD Observatory', 'Maharashtra', 'West India', 'Deccan Plateau', 18.5204, 73.8567, 559, 23.1, 951.2, 10.6, 0.0),
  buildIndianStation('WS-112', 'IMD-AMD-112', 'Ahmedabad AWS', 'Gujarat', 'West India', 'Indo-Gangetic Plain', 23.0225, 72.5714, 53, 25.0, 1008.5, 13.4, 0.0),
  buildIndianStation('WS-113', 'IMD-JAI-113', 'Jaipur (Sanganer)', 'Rajasthan', 'North India', 'Thar Desert', 26.9124, 75.7873, 390, 21.6, 970.4, 12.1, 0.0),
  buildIndianStation('WS-114', 'IMD-LKO-114', 'Lucknow (Amausi)', 'Uttar Pradesh', 'North India', 'Indo-Gangetic Plain', 26.8467, 80.9462, 128, 19.8, 1000.2, 8.9, 0.0),
  buildIndianStation('WS-115', 'IMD-BPL-115', 'Bhopal (Bairagarh)', 'Madhya Pradesh', 'Central India', 'Deccan Plateau', 23.2599, 77.4126, 523, 21.4, 955.8, 10.2, 0.0),
  buildIndianStation('WS-116', 'IMD-NAG-116', 'Nagpur (Sonegaon)', 'Maharashtra', 'Central India', 'Deccan Plateau', 21.1458, 79.0882, 310, 23.6, 978.4, 9.5, 0.0),
  buildIndianStation('WS-117', 'IMD-PAT-117', 'Patna Airport AWS', 'Bihar', 'East India', 'Indo-Gangetic Plain', 25.5941, 85.1376, 53, 20.8, 1009.0, 8.4, 0.0),
  buildIndianStation('WS-118', 'IMD-BBI-118', 'Bhubaneswar AWS', 'Odisha', 'East India', 'Coastal', 20.2961, 85.8245, 45, 24.9, 1009.8, 14.2, 0.6),
  buildIndianStation('WS-119', 'IMD-GAU-119', 'Guwahati (Borjhar)', 'Assam', 'Northeast India', 'Northeast Hills', 26.1445, 91.7362, 54, 21.2, 1008.6, 7.6, 0.4),
  buildIndianStation('WS-120', 'IMD-IXC-120', 'Chandigarh Shivalik AWS', 'Chandigarh', 'North India', 'Indo-Gangetic Plain', 30.7333, 76.7794, 321, 17.6, 978.2, 9.4, 0.0),
  buildIndianStation('WS-121', 'IMD-SXR-121', 'Srinagar Observatory', 'Jammu and Kashmir', 'Himalayan North', 'Himalayan', 34.0837, 74.7973, 1585, 4.8, 845.2, 8.2, 1.2, 'normal', true, 'INSAT-3DS Polar'),
  buildIndianStation('WS-122', 'IMD-SLV-122', 'Shimla Ridge Observatory', 'Himachal Pradesh', 'Himalayan North', 'Himalayan', 31.1048, 77.1734, 2205, 8.4, 784.0, 14.8, 0.0, 'normal', true, 'INSAT-3DS Polar'),
  buildIndianStation('WS-123', 'IMD-DED-123', 'Dehradun Doon Valley AWS', 'Uttarakhand', 'Himalayan North', 'Himalayan', 30.3165, 78.0322, 640, 15.6, 942.0, 7.8, 0.0),
  buildIndianStation('WS-124', 'IMD-GOI-124', 'Panaji (Altinho) Observatory', 'Goa', 'West India', 'Coastal', 15.4909, 73.8278, 58, 27.4, 1006.8, 15.4, 2.0),
  buildIndianStation('WS-125', 'IMD-TRV-125', 'Thiruvananthapuram Observatory', 'Kerala', 'South India', 'Coastal', 8.5241, 76.9366, 64, 27.2, 1004.5, 13.2, 8.4),
  buildIndianStation('WS-126', 'IMD-VTZ-126', 'Visakhapatnam Cyclone Center', 'Andhra Pradesh', 'South India', 'Coastal', 17.6868, 83.2185, 45, 26.8, 1008.9, 20.5, 3.2),
  buildIndianStation('WS-127', 'IMD-IXR-127', 'Ranchi (Hinoo) AWS', 'Jharkhand', 'East India', 'Deccan Plateau', 23.3441, 85.3096, 651, 19.6, 940.8, 9.2, 0.0),
  buildIndianStation('WS-128', 'IMD-RPR-128', 'Raipur (Mana) AWS', 'Chhattisgarh', 'Central India', 'Deccan Plateau', 21.2514, 81.6296, 298, 22.8, 980.4, 8.6, 0.0),
  buildIndianStation('WS-129', 'IMD-GTK-129', 'Gangtok Himalayan AWS', 'Sikkim', 'Northeast India', 'Himalayan', 27.3389, 88.6065, 1812, 9.8, 821.4, 11.4, 1.8, 'normal', true, 'INSAT-3DS Polar'),
  buildIndianStation('WS-130', 'IMD-IXZ-130', 'Port Blair Bay Observatory', 'Andaman and Nicobar Islands', 'Island Territories', 'Island Territory', 11.6234, 92.7265, 79, 28.4, 1003.2, 22.6, 14.2)
];
