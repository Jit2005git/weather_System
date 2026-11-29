import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  WeatherStation,
  ActiveSystemTab,
  WeatherReadingPoint,
  SystemFaultReport,
  InstrumentType,
  SystemUser,
  UserRole
} from '../types/weather';
import { INITIAL_WEATHER_STATIONS, getCardinalDirection } from '../data/mockStations';
import { SYSTEM_USERS, INITIAL_AUDIT_LOGS, AuditLogEntry } from '../data/users';
import { weatherApi } from '../services/weatherApi';

interface WeatherSystemContextType {
  currentUser: SystemUser | null;
  isAuthenticated: boolean;
  isBackendConnected: boolean;
  login: (user: SystemUser) => void;
  logout: () => void;
  switchUserRole: (role: UserRole) => void;
  auditLogs: AuditLogEntry[];
  stations: WeatherStation[];
  selectedStationId: string;
  selectedStation: WeatherStation;
  setSelectedStationId: (id: string) => void;
  activeTab: ActiveSystemTab;
  setActiveTab: (tab: ActiveSystemTab) => void;
  isSimulating: boolean;
  setIsSimulating: (sim: boolean) => void;
  simulationSpeed: number;
  setSimulationSpeed: (speed: number) => void;
  satellitePassActive: boolean;
  theme: 'bright' | 'dark';
  toggleTheme: () => void;

  // Actions required by spec
  switchActiveInstrument: (stationId: string, instrumentType: InstrumentType, targetId: string) => void;
  deploySoftwareModule: (stationId: string, moduleId: string) => Promise<boolean>;
  manualTurbineBrakeToggle: (stationId: string) => void;
  toggleHeatingElements: (stationId: string) => void;
  triggerSatelliteSync: (stationId: string) => void;
  resolveFault: (stationId: string, faultId: string) => void;
  injectSimulationScenario: (
    stationId: string,
    scenario: 'high_wind_gale' | 'sensor_failure' | 'blizzard' | 'heatwave' | 'solar_storm'
  ) => void;
  exportStationData: (stationId: string, format: 'json' | 'csv') => void;
  systemNotification: { message: string; type: 'info' | 'success' | 'warning' | 'error' } | null;
  clearNotification: () => void;
}

const WeatherSystemContext = createContext<WeatherSystemContextType | undefined>(undefined);

export const WeatherSystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [stations, setStations] = useState<WeatherStation[]>(INITIAL_WEATHER_STATIONS);
  const [selectedStationId, setSelectedStationId] = useState<string>('WS-101');
  const [activeTab, setActiveTab] = useState<ActiveSystemTab>('station_maintenance');
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(1);
  const [satellitePassActive, setSatellitePassActive] = useState<boolean>(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [systemNotification, setSystemNotification] = useState<{
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
  } | null>(null);
  const [theme, setTheme] = useState<'bright' | 'dark'>('dark');

  // Synchronize initial fleet state from Java Spring Boot Backend if available
  useEffect(() => {
    let mounted = true;
    async function initFromBackend() {
      try {
        const backendStations = await weatherApi.getStations();
        if (backendStations && backendStations.length > 0 && mounted) {
          setStations(backendStations);
          setIsBackendConnected(true);
          showNotification('Connected to Java Spring Boot Backend (Port 8080)', 'success');
        }
      } catch {
        // Standalone fallback
      }
    }
    initFromBackend();
    return () => { mounted = false; };
  }, []);

  // Synchronize theme with HTML document element
  useEffect(() => {
    if (theme === 'bright') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'bright' : 'dark'));
  }, []);

  const showNotification = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setSystemNotification({ message, type });
    setTimeout(() => {
      setSystemNotification((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const clearNotification = () => setSystemNotification(null);

  const login = useCallback((user: SystemUser) => {
    setCurrentUser(user);
    setActiveTab(user.landingTab);
    showNotification(`Identity verified: Authenticated as ${user.roleLabel}. Landed on ${user.title} workspace.`, 'success');
  }, [showNotification]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    showNotification('Session terminated. User logged out securely.', 'info');
  }, [showNotification]);

  const switchUserRole = useCallback((role: UserRole) => {
    const targetUser = SYSTEM_USERS.find((u) => u.role === role);
    if (targetUser) {
      login(targetUser);
    }
  }, [login]);

  const selectedStation = stations.find((s) => s.id === selectedStationId) || stations[0];

  // Dynamic Reconfiguration: Switch between primary and backup instruments
  const switchActiveInstrument = useCallback((stationId: string, instrumentType: InstrumentType, targetId: string) => {
    // Notify Java Backend
    weatherApi.switchActiveInstrument(stationId, instrumentType, targetId).catch(() => {});

    setStations((prevStations) =>
      prevStations.map((station) => {
        if (station.id !== stationId) return station;

        let switchedInstrumentName = '';
        const updatedInstruments = station.instruments.map((inst) => {
          if (inst.type !== instrumentType) return inst;
          if (inst.id === targetId) {
            switchedInstrumentName = inst.name;
            return { ...inst, isActive: true, notes: `${inst.notes || ''} [ACTIVATED VIA RECONFIGURATION CONTROLLER]` };
          }
          return { ...inst, isActive: false };
        });

        // Check if there was an active fault for this instrument and auto-resolve/mitigate it
        const updatedFaults = station.faults.map((f) => {
          if (!f.resolved && f.subsystem === 'Instruments' && f.remediationAction?.toLowerCase().includes('backup')) {
            return { ...f, resolved: true, remediationAction: `Resolved: Switched to backup instrument (${switchedInstrumentName})` };
          }
          return f;
        });

        // Recalculate overall status
        const hasCritical = updatedFaults.some((f) => !f.resolved && f.severity === 'critical');
        const hasWarning = updatedFaults.some((f) => !f.resolved && f.severity === 'warning');
        const overallStatus = hasCritical ? 'critical' : hasWarning ? 'warning' : 'normal';

        return {
          ...station,
          instruments: updatedInstruments,
          faults: updatedFaults,
          overallStatus
        };
      })
    );

    showNotification(
      `Dynamic Reconfiguration: Station ${stationId} successfully cut over to backup instrument (${targetId}).`,
      'success'
    );
  }, [showNotification]);

  // Dynamic Reconfiguration: Hot-deploy software module replacement
  const deploySoftwareModule = useCallback(async (stationId: string, moduleId: string): Promise<boolean> => {
    showNotification(`Satellite Uplink: Transmitting signed software binary patch for ${moduleId}...`, 'info');
    weatherApi.deploySoftwareModule(stationId, moduleId).catch(() => {});

    // Simulated satellite deployment latency
    await new Promise((resolve) => setTimeout(resolve, 1400));

    setStations((prevStations) =>
      prevStations.map((station) => {
        if (station.id !== stationId) return station;

        const updatedModules = station.softwareModules.map((mod) => {
          if (mod.id !== moduleId) return mod;
          return {
            ...mod,
            currentVersion: mod.availableVersion,
            lastDeployed: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'active' as const
          };
        });

        // Also update corresponding instrument driver versions
        const targetMod = station.softwareModules.find((m) => m.id === moduleId);
        const updatedInstruments = station.instruments.map((inst) => {
          if (targetMod?.targetSubsystem === 'instrument_drivers') {
            return { ...inst, driverVersion: targetMod.availableVersion };
          }
          return inst;
        });

        const newFaultReport: SystemFaultReport = {
          id: `DEP-${Date.now().toString().slice(-4)}`,
          stationId,
          timestamp: 'Just now',
          subsystem: 'Software Runtime',
          severity: 'info',
          code: 'SW-HOTDEPLOY-OK',
          message: `Dynamic hot reconfiguration succeeded: Replaced ${targetMod?.name} with ${targetMod?.availableVersion}`,
          resolved: true,
          autoMitigated: true
        };

        return {
          ...station,
          softwareModules: updatedModules,
          instruments: updatedInstruments,
          faults: [newFaultReport, ...station.faults]
        };
      })
    );

    showNotification(
      `Reconfiguration Verified: Software module ${moduleId} verified via CRC64 and active on ${stationId}.`,
      'success'
    );
    return true;
  }, [showNotification]);

  // Manual or automatic wind turbine safety brake toggle
  const manualTurbineBrakeToggle = useCallback((stationId: string) => {
    weatherApi.toggleTurbineBrake(stationId).catch(() => {});
    setStations((prev) =>
      prev.map((station) => {
        if (station.id !== stationId) return station;
        const isBraked = station.power.windTurbineState === 'feathered_high_wind' || station.power.windTurbineState === 'manual_shutdown';
        const nextState = isBraked ? 'generating' : 'manual_shutdown';
        const windWatts = isBraked ? Math.round(station.latestReading.windSpeed * 7.5) : 0;
        const windRpm = isBraked ? Math.round(station.latestReading.windSpeed * 10) : 0;

        return {
          ...station,
          power: {
            ...station.power,
            windTurbineState: nextState,
            windTurbineWatts: windWatts,
            windTurbineRpm: windRpm,
            netPowerWatts: station.power.solarInputWatts + windWatts - station.power.totalConsumptionWatts
          }
        };
      })
    );
  }, []);

  // Toggle de-icing heaters
  const toggleHeatingElements = useCallback((stationId: string) => {
    weatherApi.toggleHeating(stationId).catch(() => {});
    setStations((prev) =>
      prev.map((station) => {
        if (station.id !== stationId) return station;
        const active = !station.power.heatingElementsActive;
        const consumption = active ? station.power.totalConsumptionWatts + 60 : Math.max(30, station.power.totalConsumptionWatts - 60);
        return {
          ...station,
          power: {
            ...station.power,
            heatingElementsActive: active,
            totalConsumptionWatts: consumption,
            netPowerWatts: station.power.solarInputWatts + station.power.windTurbineWatts - consumption
          }
        };
      })
    );
  }, []);

  // Force Satellite Sync
  const triggerSatelliteSync = useCallback((stationId: string) => {
    weatherApi.syncSatellite(stationId).catch(() => {});
    showNotification(`Satellite Maintenance: Initiating burst telemetry downlink on ${stationId}...`, 'info');
    setSatellitePassActive(true);

    setTimeout(() => {
      setStations((prev) =>
        prev.map((station) => {
          if (station.id !== stationId) return station;
          return {
            ...station,
            satellite: {
              ...station.satellite,
              linkStatus: 'connected',
              lastUplinkTimestamp: 'Just now',
              queuedPackets: 0,
              packetsTransmittedTotal: station.satellite.packetsTransmittedTotal + station.satellite.queuedPackets + 1
            },
            localProcessingStats: {
              ...station.localProcessingStats,
              bufferOccupancyPercent: Math.max(2, station.localProcessingStats.bufferOccupancyPercent - 15)
            }
          };
        })
      );
      setSatellitePassActive(false);
      showNotification(`Satellite Uplink Complete: All pending packets verified by MetSat ground station.`, 'success');
    }, 1200);
  }, [showNotification]);

  // Resolve fault
  const resolveFault = useCallback((stationId: string, faultId: string) => {
    weatherApi.resolveFault(stationId, faultId).catch(() => {});
    setStations((prev) =>
      prev.map((station) => {
        if (station.id !== stationId) return station;
        const updatedFaults = station.faults.map((f) => (f.id === faultId ? { ...f, resolved: true } : f));
        const hasCritical = updatedFaults.some((f) => !f.resolved && f.severity === 'critical');
        const hasWarning = updatedFaults.some((f) => !f.resolved && f.severity === 'warning');
        return {
          ...station,
          faults: updatedFaults,
          overallStatus: hasCritical ? 'critical' : hasWarning ? 'warning' : 'normal'
        };
      })
    );
  }, []);

  // Simulation scenario injection
  const injectSimulationScenario = useCallback(
    (stationId: string, scenario: 'high_wind_gale' | 'sensor_failure' | 'blizzard' | 'heatwave' | 'solar_storm') => {
      weatherApi.injectScenario(stationId, scenario).catch(() => {});
      setStations((prev) =>
        prev.map((station) => {
          if (station.id !== stationId) return station;

          if (scenario === 'high_wind_gale') {
            // High wind > 75 km/h triggers generator emergency shutdown
            const galeWind = 89.4;
            const newFault: SystemFaultReport = {
              id: `GALE-${Date.now().toString().slice(-4)}`,
              stationId,
              timestamp: 'Just now',
              subsystem: 'Power System',
              severity: 'warning',
              code: 'PWR-HIWIND-CUTOFF',
              message: `Severe Gale Alert (${galeWind} km/h > 75 km/h threshold). Wind generator automatically feathered & braked to prevent mechanical destruction.`,
              resolved: false,
              autoMitigated: true,
              remediationAction: 'Automatic safety lockout active until wind subsides below 60 km/h'
            };

            const updatedReading: WeatherReadingPoint = {
              ...station.latestReading,
              windSpeed: galeWind,
              windDirection: 290,
              windDirectionCardinal: 'WNW'
            };

            return {
              ...station,
              latestReading: updatedReading,
              power: {
                ...station.power,
                windTurbineState: 'feathered_high_wind',
                windTurbineRpm: 0,
                windTurbineWatts: 0,
                isHighWindHazard: true,
                netPowerWatts: station.power.solarInputWatts - station.power.totalConsumptionWatts
              },
              faults: [newFault, ...station.faults],
              overallStatus: station.overallStatus === 'critical' ? 'critical' : 'warning'
            };
          }

          if (scenario === 'sensor_failure') {
            // Fault on primary wind speed sensor
            const updatedInstruments = station.instruments.map((inst) => {
              if (inst.type === 'wind_speed' && !inst.isBackup) {
                return {
                  ...inst,
                  health: 'fault' as const,
                  errorCount: inst.errorCount + 5,
                  notes: 'Transducer failure: signal loss on channel A/B'
                };
              }
              return inst;
            });

            const newFault: SystemFaultReport = {
              id: `FLT-FAIL-${Date.now().toString().slice(-4)}`,
              stationId,
              timestamp: 'Just now',
              subsystem: 'Instruments',
              severity: 'critical',
              code: 'INST-ANEMO-LOST',
              message: 'Primary Ultrasonic Anemometer unresponsive. Missing periodic sample frames.',
              resolved: false,
              autoMitigated: false,
              remediationAction: 'Use Maintenance System to switch to secondary mechanical cup anemometer'
            };

            return {
              ...station,
              instruments: updatedInstruments,
              faults: [newFault, ...station.faults],
              overallStatus: 'critical'
            };
          }

          if (scenario === 'blizzard') {
            const blizzardReading: WeatherReadingPoint = {
              ...station.latestReading,
              airTemperature: -28.4,
              groundTemperature: -21.0,
              windSpeed: 64.0,
              barometricPressure: 972.4,
              rainfall24hMm: +(station.latestReading.rainfall24hMm + 14.5).toFixed(1),
              sunshineWattsM2: 15
            };

            return {
              ...station,
              latestReading: blizzardReading,
              power: {
                ...station.power,
                heatingElementsActive: true,
                totalConsumptionWatts: station.power.totalConsumptionWatts + 60
              }
            };
          }

          if (scenario === 'heatwave') {
            const heatReading: WeatherReadingPoint = {
              ...station.latestReading,
              airTemperature: 36.8,
              groundTemperature: 44.2,
              sunshineWattsM2: 980,
              barometricPressure: 1022.0,
              windSpeed: 12.0
            };

            return {
              ...station,
              latestReading: heatReading,
              power: {
                ...station.power,
                solarInputWatts: 680,
                heatingElementsActive: false,
                batteryLevel: Math.min(100, station.power.batteryLevel + 5)
              }
            };
          }

          if (scenario === 'solar_storm') {
            return {
              ...station,
              satellite: {
                ...station.satellite,
                linkStatus: 'degraded',
                snrDb: 6.8,
                signalStrengthDbm: -96,
                queuedPackets: station.satellite.queuedPackets + 8
              }
            };
          }

          return station;
        })
      );

      showNotification(`Simulation Event Injected: ${scenario.replace(/_/g, ' ').toUpperCase()} on station ${stationId}.`, 'warning');
    },
    [showNotification]
  );

  // Periodic simulation loop (updating weather parameters, power calculations, battery charging)
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      setStations((prevStations) =>
        prevStations.map((station) => {
          // Weather drift
          const windJitter = (Math.random() - 0.49) * 2;
          const currentWind = station.latestReading.windSpeed;
          let newWind = +(Math.max(1, currentWind + windJitter)).toFixed(1);

          // If high wind hazard active but wind dropped below 60 km/h, auto unbrake
          let turbineState = station.power.windTurbineState;
          let isHighWind = station.power.isHighWindHazard;

          if (newWind > station.power.highWindCutoffThresholdKmh) {
            // Cutoff generator to prevent mechanical damage!
            turbineState = 'feathered_high_wind';
            isHighWind = true;
          } else if (isHighWind && newWind < 58) {
            // Auto resume
            turbineState = 'generating';
            isHighWind = false;
          }

          const windTurbineWatts =
            turbineState === 'generating'
              ? Math.min(500, Math.round(newWind * 6.8))
              : 0;
          const windTurbineRpm =
            turbineState === 'generating'
              ? Math.min(800, Math.round(newWind * 9.2))
              : 0;

          // Battery charging / discharging calculation
          const netPower = station.power.solarInputWatts + windTurbineWatts - station.power.totalConsumptionWatts;
          const batteryDelta = (netPower / 800) * 0.08;
          const newBatteryLevel = Math.min(100, Math.max(10, +(station.power.batteryLevel + batteryDelta).toFixed(1)));
          const newBatteryVoltage = +(24.0 + (newBatteryLevel / 100) * 4.8).toFixed(1);

          // Pressure subtle drift
          const pressJitter = (Math.random() - 0.5) * 0.2;
          const newPress = +(station.latestReading.barometricPressure + pressJitter).toFixed(1);

          // Temperature subtle drift
          const tempJitter = (Math.random() - 0.5) * 0.1;
          const newAirTemp = +(station.latestReading.airTemperature + tempJitter).toFixed(1);

          // Wind direction subtle drift
          const dirJitter = Math.round((Math.random() - 0.5) * 6);
          const newDir = (station.latestReading.windDirection + dirJitter + 360) % 360;

          // Rain 24h accumulation if raining
          let rainIncrement = 0;
          if (newAirTemp > -5 && station.latestReading.rainfall24hMm > 0 && Math.random() > 0.6) {
            rainIncrement = 0.1;
          }
          const newRain = +(station.latestReading.rainfall24hMm + rainIncrement).toFixed(1);

          const updatedReading: WeatherReadingPoint = {
            ...station.latestReading,
            timestamp: new Date().toISOString(),
            airTemperature: newAirTemp,
            barometricPressure: newPress,
            windSpeed: newWind,
            windDirection: newDir,
            windDirectionCardinal: getCardinalDirection(newDir),
            rainfall24hMm: newRain
          };

          // Satellite next pass countdown
          const nextPass = station.satellite.nextPassCountdownSec > 1 ? station.satellite.nextPassCountdownSec - 1 : 480;

          return {
            ...station,
            latestReading: updatedReading,
            power: {
              ...station.power,
              batteryLevel: newBatteryLevel,
              batteryVoltage: newBatteryVoltage,
              windTurbineState: turbineState,
              windTurbineWatts,
              windTurbineRpm,
              isHighWindHazard: isHighWind,
              netPowerWatts: netPower
            },
            satellite: {
              ...station.satellite,
              nextPassCountdownSec: nextPass
            },
            localProcessingStats: {
              ...station.localProcessingStats,
              samplesProcessedToday: station.localProcessingStats.samplesProcessedToday + 1
            }
          };
        })
      );
    }, 2000 / simulationSpeed);

    return () => clearInterval(interval);
  }, [isSimulating, simulationSpeed]);

  // Export 24h station archive data
  const exportStationData = useCallback(
    (stationId: string, format: 'json' | 'csv') => {
      const station = stations.find((s) => s.id === stationId);
      if (!station) return;

      let fileData = '';
      let mimeType = '';
      let filename = `weather_station_${station.code}_24h_archive.${format}`;

      if (format === 'json') {
        fileData = JSON.stringify(
          {
            stationMetadata: {
              id: station.id,
              code: station.code,
              name: station.name,
              coordinates: { lat: station.latitude, lng: station.longitude, elevation: station.elevationM },
              terrain: station.terrain,
              exportTimestamp: new Date().toISOString()
            },
            currentReading: station.latestReading,
            history24h: station.history24h,
            instruments: station.instruments,
            powerStatus: station.power,
            activeFaults: station.faults.filter((f) => !f.resolved)
          },
          null,
          2
        );
        mimeType = 'application/json';
      } else {
        const headers = [
          'timestamp',
          'air_temp_c',
          'ground_temp_c',
          'baro_press_hpa',
          'wind_speed_kmh',
          'wind_dir_deg',
          'wind_cardinal',
          'sunshine_w_m2',
          'rain_24h_mm'
        ];
        const rows = station.history24h.map((p) =>
          [
            p.timestamp,
            p.airTemperature,
            p.groundTemperature,
            p.barometricPressure,
            p.windSpeed,
            p.windDirection,
            p.windDirectionCardinal,
            p.sunshineWattsM2,
            p.rainfall24hMm
          ].join(',')
        );
        fileData = [headers.join(','), ...rows].join('\n');
        mimeType = 'text/csv';
      }

      const blob = new Blob([fileData], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showNotification(`Archive Exported: ${filename} downloaded successfully.`, 'success');
    },
    [stations, showNotification]
  );

  return (
    <WeatherSystemContext.Provider
      value={{
        currentUser,
        isAuthenticated: currentUser !== null,
        isBackendConnected,
        login,
        logout,
        switchUserRole,
        auditLogs,
        stations,
        selectedStationId,
        selectedStation,
        setSelectedStationId,
        activeTab,
        setActiveTab,
        isSimulating,
        setIsSimulating,
        simulationSpeed,
        setSimulationSpeed,
        satellitePassActive,
        theme,
        toggleTheme,
        switchActiveInstrument,
        deploySoftwareModule,
        manualTurbineBrakeToggle,
        toggleHeatingElements,
        triggerSatelliteSync,
        resolveFault,
        injectSimulationScenario,
        exportStationData,
        systemNotification,
        clearNotification
      }}
    >
      {children}
    </WeatherSystemContext.Provider>
  );
};

export const useWeatherSystem = () => {
  const context = useContext(WeatherSystemContext);
  if (!context) {
    throw new Error('useWeatherSystem must be used within a WeatherSystemProvider');
  }
  return context;
};
