export type InstrumentType =
  | 'wind_speed'
  | 'wind_direction'
  | 'air_temperature'
  | 'ground_temperature'
  | 'barometric_pressure'
  | 'sunshine'
  | 'rainfall_24h';

export type InstrumentHealth = 'operational' | 'degraded' | 'fault' | 'offline';

export interface InstrumentConfig {
  id: string;
  type: InstrumentType;
  name: string;
  sensorModel: string;
  isBackup: boolean;
  isActive: boolean; // currently reading and supplying data to station controller
  health: InstrumentHealth;
  driverVersion: string;
  sampleRateHz: number;
  lastReading: number;
  unit: string;
  minRange: number;
  maxRange: number;
  errorCount: number;
  lastCalibrated: string;
  notes?: string;
}

export interface PowerSystemState {
  batteryLevel: number; // 0 - 100%
  batteryVoltage: number; // 24.0V - 28.8V
  batteryCapacityAh: number; // e.g. 200 Ah
  solarInputWatts: number;
  windTurbineRpm: number;
  windTurbineWatts: number;
  windTurbineState: 'generating' | 'feathered_high_wind' | 'low_wind_idle' | 'manual_shutdown';
  auxiliaryGeneratorWatts: number;
  auxiliaryGeneratorState: 'standby' | 'running' | 'locked_out_hazard' | 'off';
  heatingElementsActive: boolean; // anti-icing for instruments
  totalConsumptionWatts: number;
  netPowerWatts: number;
  highWindCutoffThresholdKmh: number; // default 75 km/h
  isHighWindHazard: boolean;
}

export interface SatelliteCommunicationState {
  linkStatus: 'connected' | 'transmitting' | 'searching' | 'degraded' | 'offline';
  constellation: string; // e.g., "Orbital-MetSat 4B"
  signalStrengthDbm: number; // e.g., -78 dBm
  snrDb: number; // Signal to Noise Ratio
  uplinkFrequencyMhz: number;
  downlinkFrequencyMhz: number;
  lastUplinkTimestamp: string;
  nextPassCountdownSec: number;
  queuedPackets: number;
  packetsTransmittedTotal: number;
  transmissionBitrateKbps: number;
}

export interface WeatherReadingPoint {
  timestamp: string;
  timeLabel: string;
  airTemperature: number; // °C
  groundTemperature: number; // °C
  barometricPressure: number; // hPa
  windSpeed: number; // km/h
  windDirection: number; // degrees 0-360
  windDirectionCardinal: string;
  sunshineWattsM2: number; // W/m²
  sunshineHoursAccumulated: number; // hours
  rainfall24hMm: number; // mm
  rawSampleCount: number;
  filteredNoiseCount: number;
}

export interface SoftwareModule {
  id: string;
  name: string;
  currentVersion: string;
  availableVersion: string;
  targetSubsystem: 'instrument_drivers' | 'local_aggregator' | 'power_controller' | 'satellite_telemetry';
  description: string;
  lastDeployed: string;
  status: 'active' | 'upgrading' | 'rollback_ready';
}

export interface SystemFaultReport {
  id: string;
  stationId: string;
  timestamp: string;
  subsystem: 'Instruments' | 'Power System' | 'Satellite Comms' | 'Software Runtime';
  severity: 'critical' | 'warning' | 'info';
  code: string;
  message: string;
  resolved: boolean;
  autoMitigated: boolean;
  remediationAction?: string;
}

export interface WeatherStation {
  id: string;
  code: string;
  name: string;
  state?: string;
  country?: string;
  region: string;
  terrain: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  installedDate: string;
  overallStatus: 'normal' | 'warning' | 'critical' | 'maintenance';
  dataSource?: string;
  lastWeatherSync?: string;
  assignedOperatorId?: string;
  assignedOperatorEmail?: string;
  assignedOperatorName?: string;
  instruments: InstrumentConfig[];
  power: PowerSystemState;
  satellite: SatelliteCommunicationState;
  latestReading: WeatherReadingPoint;
  history24h: WeatherReadingPoint[];
  softwareModules: SoftwareModule[];
  faults: SystemFaultReport[];
  localProcessingStats: {
    samplesProcessedToday: number;
    outliersFilteredToday: number;
    bufferOccupancyPercent: number;
    averageLatencyMs: number;
  };
}

export type ActiveSystemTab =
  | 'station_maintenance'
  | 'weather_station_edge'
  | 'data_management_archive'
  | 'system_admin';

export type UserRole =
  | 'maintenance_engineer'
  | 'station_operator'
  | 'data_manager'
  | 'system_administrator';

export interface SystemUser {
  id: string;
  role: UserRole;
  roleLabel: string;
  email: string;
  title: string;
  clearanceLevel: string;
  assignedJurisdiction: string;
  avatarInitials: string;
  landingTab: ActiveSystemTab;
}

export interface LocationSearchResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation: number;
  country: string;
  admin1: string;
  admin2?: string;
  timezone: string;
}

export interface CreateStationPayload {
  code?: string;
  name: string;
  state?: string;
  region?: string;
  terrain?: string;
  latitude: number;
  longitude: number;
  elevationM: number;
}

export interface SelectIndianStationPayload {
  stationId?: string;
  name: string;
  state?: string;
  district?: string;
  latitude: number;
  longitude: number;
  elevationM: number;
}

export interface EditStationDataPayload {
  name?: string;
  terrain?: string;
  elevationM?: number;
  airTemperature?: number;
  groundTemperature?: number;
  barometricPressure?: number;
  windSpeed?: number;
  windDirection?: number;
  sunshineWattsM2?: number;
  rainfall24hMm?: number;
  calibrationNote?: string;
}

export interface MaintenanceEntryPayload {
  instrumentId?: string;
  instrumentHealth?: InstrumentHealth;
  sampleRateHz?: number;
  minRange?: number;
  maxRange?: number;
  lastCalibrated?: string;
  instrumentNotes?: string;
  highWindCutoffThresholdKmh?: number;
  constellation?: string;
  signalStrengthDbm?: number;
  snrDb?: number;
  transmissionBitrateKbps?: number;
  faultSubsystem?: 'Instruments' | 'Power System' | 'Satellite Comms' | 'Software Runtime';
  faultSeverity?: 'info' | 'warning' | 'critical';
  faultCode?: string;
  faultMessage?: string;
  remediationAction?: string;
}

export interface DataArchiveEntryPayload {
  timeLabel?: string;
  airTemperature?: number;
  groundTemperature?: number;
  barometricPressure?: number;
  windSpeed?: number;
  windDirection?: number;
  sunshineWattsM2?: number;
  sunshineHoursAccumulated?: number;
  rainfall24hMm?: number;
  rawSampleCount?: number;
  filteredNoiseCount?: number;
  qcFlag?: string;
  archiveNote?: string;
}

export interface AdminManualEntryPayload {
  entryType: 'PROVISION_STATION' | 'UPDATE_USER_ACCESS' | 'LOG_AUDIT_DIRECTIVE';
  stationCode?: string;
  stationName?: string;
  state?: string;
  region?: string;
  terrain?: string;
  latitude?: number;
  longitude?: number;
  elevationM?: number;
  assignedOperatorEmail?: string;
  targetUserEmail?: string;
  clearanceLevel?: string;
  assignedJurisdiction?: string;
  userTitle?: string;
  auditAction?: string;
  auditSubsystem?: string;
  auditStatus?: 'SUCCESS' | 'WARN' | 'OVERRIDE';
}
