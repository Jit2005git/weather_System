import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  WeatherStation,
  ActiveSystemTab,
  WeatherReadingPoint,
  SystemFaultReport,
  InstrumentType,
  SystemUser,
  UserRole,
  LocationSearchResult,
  CreateStationPayload,
  SelectIndianStationPayload,
  EditStationDataPayload,
  MaintenanceEntryPayload,
  DataArchiveEntryPayload,
  AdminManualEntryPayload
} from '../types/weather';
import { INITIAL_WEATHER_STATIONS, getCardinalDirection, createCustomIndianStation } from '../data/mockStations';
import { SYSTEM_USERS, INITIAL_AUDIT_LOGS, AuditLogEntry } from '../data/users';
import { weatherApi } from '../services/weatherApi';

interface WeatherSystemContextType {
  currentUser: SystemUser | null;
  isAuthenticated: boolean;
  isBackendConnected: boolean;
  isSyncingWeather: boolean;
  login: (user: SystemUser, token?: string) => void;
  loginWithCredentials: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  switchUserRole: (role: UserRole, email?: string) => void;
  canEditStationData: (station: WeatherStation) => boolean;
  editStationData: (stationId: string, payload: EditStationDataPayload) => Promise<{ ok: boolean; error?: string }>;
  submitMaintenanceEntry: (stationId: string, payload: MaintenanceEntryPayload) => Promise<{ ok: boolean; error?: string }>;
  submitArchiveEntry: (stationId: string, payload: DataArchiveEntryPayload) => Promise<{ ok: boolean; error?: string }>;
  submitAdminManualEntry: (payload: AdminManualEntryPayload) => Promise<{ ok: boolean; error?: string; message?: string }>;
  reassignStationOperator: (stationId: string, operatorEmail: string) => Promise<boolean>;
  auditLogs: AuditLogEntry[];
  stations: WeatherStation[];
  indianStates: string[];
  selectedStationId: string;
  selectedStation: WeatherStation;
  setSelectedStationId: (id: string) => void;
  selectIndianLocation: (payload: SelectIndianStationPayload) => Promise<WeatherStation | null>;
  activeTab: ActiveSystemTab;
  setActiveTab: (tab: ActiveSystemTab) => void;
  isSimulating: boolean;
  setIsSimulating: (sim: boolean) => void;
  simulationSpeed: number;
  setSimulationSpeed: (speed: number) => void;
  satellitePassActive: boolean;
  theme: 'bright' | 'dark';
  toggleTheme: () => void;

  // Actions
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
  exportStationData: (stationId: string, format: 'json' | 'csv') => Promise<void>;
  syncLiveWeather: (stationId?: string) => Promise<void>;
  syncFleetState: () => Promise<void>;
  searchWeatherLocations: (query: string) => Promise<LocationSearchResult[]>;
  addLiveStation: (payload: CreateStationPayload) => Promise<WeatherStation | null>;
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
  const [isSimulating, setIsSimulatingState] = useState<boolean>(true);
  const [simulationSpeed, setSimulationSpeedState] = useState<number>(1);
  const [satellitePassActive, setSatellitePassActive] = useState<boolean>(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isSyncingWeather, setIsSyncingWeather] = useState<boolean>(false);
  const [systemNotification, setSystemNotification] = useState<{
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
  } | null>(null);
  const [theme, setTheme] = useState<'bright' | 'dark'>('bright');

  const showNotification = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setSystemNotification({ message, type });
    setTimeout(() => {
      setSystemNotification((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const clearNotification = () => setSystemNotification(null);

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

  const refreshAuditLogs = useCallback(async () => {
    const logs = await weatherApi.getAuditLogs('all');
    if (logs) {
      setAuditLogs(logs);
    }
  }, []);

  const appendLocalAuditLog = useCallback((action: string, subsystem: string, status: 'SUCCESS' | 'WARN' | 'OVERRIDE' = 'SUCCESS') => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now().toString().slice(-5)}`,
      timestamp: `Today, ${new Date().toLocaleTimeString([], { hour12: false })}`,
      userRole: currentUser?.role || 'system_administrator',
      roleLabel: currentUser?.roleLabel || 'System Administrator',
      email: currentUser?.email || 'system.admin@gmail.com',
      action,
      subsystem,
      status,
      ipAddress: '127.0.0.1'
    };
    setAuditLogs((prev) => [entry, ...prev]);
  }, [currentUser]);

  const updateStationInState = useCallback((updated: WeatherStation) => {
    setStations((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      if (exists) {
        return prev.map((s) => (s.id === updated.id ? updated : s));
      }
      return [...prev, updated];
    });
  }, []);

  // Synchronize initial fleet state from Java Spring Boot Backend if available
  const syncFleetState = useCallback(async () => {
    const [backendStations, simStatus, logs] = await Promise.all([
      weatherApi.getStations(),
      weatherApi.getSimulationStatus(),
      weatherApi.getAuditLogs('all')
    ]);

    if (backendStations && backendStations.length > 0) {
      setStations(backendStations);
      setIsBackendConnected(true);
      if (simStatus) {
        setIsSimulatingState(simStatus.isSimulating);
        setSimulationSpeedState(simStatus.simulationSpeed);
      }
      if (logs) {
        setAuditLogs(logs);
      }
      showNotification('Fleet state synchronized with Java Spring Boot Backend (Port 8080).', 'success');
    } else {
      setIsBackendConnected(false);
    }
  }, [showNotification]);

  useEffect(() => {
    let mounted = true;
    async function initFromBackend() {
      const [backendStations, simStatus, logs] = await Promise.all([
        weatherApi.getStations(),
        weatherApi.getSimulationStatus(),
        weatherApi.getAuditLogs('all')
      ]);
      if (mounted && backendStations && backendStations.length > 0) {
        setStations(backendStations);
        setIsBackendConnected(true);
        if (simStatus) {
          setIsSimulatingState(simStatus.isSimulating);
          setSimulationSpeedState(simStatus.simulationSpeed);
        }
        if (logs) {
          setAuditLogs(logs);
        }
        showNotification('Connected to Java Spring Boot Backend & Open-Meteo Live Weather Feed.', 'success');
      }
    }
    initFromBackend();
    return () => { mounted = false; };
  }, [showNotification]);

  const login = useCallback((user: SystemUser, token?: string) => {
    weatherApi.setSessionIdentity(token ?? null, user.email);
    setCurrentUser(user);
    setActiveTab(user.landingTab);
    showNotification(`Identity verified: Authenticated as ${user.roleLabel}. Landed on ${user.title} workspace.`, 'success');
  }, [showNotification]);

  const loginWithCredentials = useCallback(async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.endsWith('@gmail.com')) {
      return { ok: false, error: 'Access is restricted to authorized @gmail.com accounts.' };
    }

    // Try Java backend authentication first
    const apiResult = await weatherApi.login(trimmedEmail, password);
    if (apiResult.ok && apiResult.data?.user) {
      setIsBackendConnected(true);
      login(apiResult.data.user, apiResult.data.token);
      refreshAuditLogs();
      return { ok: true };
    }
    if (apiResult.error) {
      // Backend explicitly rejected credentials
      return { ok: false, error: apiResult.error };
    }

    // Offline fallback if Java backend isn't running
    const matchedAccount = SYSTEM_USERS.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!matchedAccount) {
      return { ok: false, error: `No authorized role found for Gmail address "${email}".` };
    }
    if (password !== matchedAccount.passwordHash) {
      return { ok: false, error: `Incorrect password for ${matchedAccount.roleLabel}. Expected: ${matchedAccount.passwordHash}` };
    }

    login(matchedAccount);
    appendLocalAuditLog(`Authenticated operator session via local gateway`, 'Identity & Access Control', 'SUCCESS');
    return { ok: true };
  }, [login, refreshAuditLogs, appendLocalAuditLog]);

  const logout = useCallback(() => {
    weatherApi.setSessionIdentity(null, null);
    setCurrentUser(null);
    showNotification('Session terminated. User logged out securely.', 'info');
  }, [showNotification]);

  const switchUserRole = useCallback(async (role: UserRole, email?: string) => {
    if (isBackendConnected) {
      const switched = await weatherApi.switchRole(role, email);
      if (switched) {
        login(switched);
        refreshAuditLogs();
        return;
      }
    }
    const targetUser = email
      ? SYSTEM_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase())
      : SYSTEM_USERS.find((u) => u.role === role);
    if (targetUser) {
      login(targetUser);
      appendLocalAuditLog(`Switched console role to ${targetUser.roleLabel}`, 'Executive Role Switchboard', 'OVERRIDE');
    }
  }, [isBackendConnected, login, refreshAuditLogs, appendLocalAuditLog]);

  const canEditStationData = useCallback(
    (station: WeatherStation): boolean => {
      if (!currentUser || currentUser.role !== 'station_operator') {
        return false;
      }
      if (!station.assignedOperatorEmail && !station.assignedOperatorId) {
        return false;
      }
      const emailMatches = Boolean(
        station.assignedOperatorEmail &&
        currentUser.email.toLowerCase() === station.assignedOperatorEmail.toLowerCase()
      );
      const idMatches = Boolean(
        station.assignedOperatorId &&
        currentUser.id.toLowerCase() === station.assignedOperatorId.toLowerCase()
      );
      return emailMatches || idMatches;
    },
    [currentUser]
  );

  const editStationData = useCallback(
    async (stationId: string, payload: EditStationDataPayload): Promise<{ ok: boolean; error?: string }> => {
      const targetStation = stations.find((s) => s.id === stationId);
      if (!targetStation) {
        return { ok: false, error: `Station ${stationId} not found.` };
      }

      if (isBackendConnected) {
        const res = await weatherApi.editStationData(stationId, payload);
        if (res.ok && res.data) {
          updateStationInState(res.data);
          refreshAuditLogs();
          showNotification(res.message || `Updated telemetry data for ${targetStation.name}.`, 'success');
          return { ok: true };
        }
        if (res.error) {
          refreshAuditLogs();
          showNotification(res.error, 'error');
          return { ok: false, error: res.error };
        }
      }

      // Offline authorization guard (mirrors backend ownership rule)
      if (!canEditStationData(targetStation)) {
        const msg =
          currentUser?.role !== 'station_operator'
            ? `Access denied: Only the assigned Weather Station Operator can edit station data (signed in as ${currentUser?.roleLabel}).`
            : `Access denied: Station ${targetStation.name} is assigned to ${targetStation.assignedOperatorName || targetStation.assignedOperatorEmail}. You can only edit your own stations.`;
        appendLocalAuditLog(`Blocked unauthorized telemetry edit attempt on ${stationId}`, 'Operator Data Authorization', 'WARN');
        showNotification(msg, 'error');
        return { ok: false, error: msg };
      }

      setStations((prev) =>
        prev.map((s) => {
          if (s.id !== stationId) return s;
          const nextDir = payload.windDirection ?? s.latestReading.windDirection;
          const nextReading: WeatherReadingPoint = {
            ...s.latestReading,
            timestamp: new Date().toISOString(),
            timeLabel: 'Edited',
            airTemperature: payload.airTemperature ?? s.latestReading.airTemperature,
            groundTemperature: payload.groundTemperature ?? s.latestReading.groundTemperature,
            barometricPressure: payload.barometricPressure ?? s.latestReading.barometricPressure,
            windSpeed: payload.windSpeed ?? s.latestReading.windSpeed,
            windDirection: nextDir,
            windDirectionCardinal: getCardinalDirection(nextDir),
            sunshineWattsM2: payload.sunshineWattsM2 ?? s.latestReading.sunshineWattsM2,
            rainfall24hMm: payload.rainfall24hMm ?? s.latestReading.rainfall24hMm
          };
          return {
            ...s,
            name: payload.name ?? s.name,
            terrain: payload.terrain ?? s.terrain,
            elevationM: payload.elevationM ?? s.elevationM,
            latestReading: nextReading,
            dataSource: `Operator Edited (${currentUser?.title || currentUser?.email})`
          };
        })
      );
      appendLocalAuditLog(`Edited telemetry data for assigned station ${stationId}`, 'Operator Data Editor', 'SUCCESS');
      showNotification(`Updated telemetry data for ${targetStation.name}.`, 'success');
      return { ok: true };
    },
    [stations, isBackendConnected, currentUser, canEditStationData, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  const reassignStationOperator = useCallback(
    async (stationId: string, operatorEmail: string): Promise<boolean> => {
      const targetOp = SYSTEM_USERS.find(
        (u) => u.email.toLowerCase() === operatorEmail.toLowerCase() && u.role === 'station_operator'
      );
      if (!targetOp) {
        showNotification('Invalid target operator account.', 'error');
        return false;
      }

      if (isBackendConnected) {
        const res = await weatherApi.reassignStationOperator(stationId, operatorEmail);
        if (res.ok && res.data) {
          updateStationInState(res.data);
          refreshAuditLogs();
          showNotification(`Reassigned ${stationId} to ${targetOp.title} (${targetOp.email}).`, 'success');
          return true;
        }
        if (res.error) {
          showNotification(res.error, 'error');
          return false;
        }
      }

      if (currentUser?.role !== 'system_administrator') {
        showNotification('Only a System Administrator can reassign station operators.', 'error');
        return false;
      }

      setStations((prev) =>
        prev.map((s) =>
          s.id === stationId
            ? {
                ...s,
                assignedOperatorId: targetOp.id,
                assignedOperatorEmail: targetOp.email,
                assignedOperatorName: targetOp.title
              }
            : s
        )
      );
      appendLocalAuditLog(`Reassigned ${stationId} ownership to ${targetOp.email}`, 'Operator Ownership Allocation', 'OVERRIDE');
      showNotification(`Reassigned ${stationId} to ${targetOp.title}.`, 'success');
      return true;
    },
    [isBackendConnected, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  const submitMaintenanceEntry = useCallback(
    async (stationId: string, payload: MaintenanceEntryPayload): Promise<{ ok: boolean; error?: string }> => {
      if (isBackendConnected) {
        const res = await weatherApi.submitMaintenanceEntry(stationId, payload);
        if (res.ok && res.data) {
          updateStationInState(res.data);
          refreshAuditLogs();
          showNotification(res.message || `Recorded hardware maintenance entry for ${stationId}.`, 'success');
          return { ok: true };
        }
        if (res.error) {
          refreshAuditLogs();
          showNotification(res.error, 'error');
          return { ok: false, error: res.error };
        }
      }

      if (currentUser?.role !== 'maintenance_engineer') {
        const msg = `Access denied: Maintenance specification entry requires Maintenance Engineer clearance (current: ${currentUser?.roleLabel}).`;
        showNotification(msg, 'error');
        return { ok: false, error: msg };
      }

      setStations((prev) =>
        prev.map((s) => {
          if (s.id !== stationId) return s;
          const nextFaults = payload.faultMessage
            ? [
                {
                  id: `MNT-${Date.now().toString().slice(-5)}`,
                  stationId,
                  timestamp: 'Just now',
                  subsystem: payload.faultSubsystem || 'Instruments',
                  severity: payload.faultSeverity || 'warning',
                  code: payload.faultCode || 'MNT-CHK',
                  message: payload.faultMessage,
                  resolved: false,
                  autoMitigated: false,
                  remediationAction: payload.remediationAction
                },
                ...s.faults
              ]
            : s.faults;
          return { ...s, faults: nextFaults };
        })
      );
      appendLocalAuditLog(`Recorded hardware maintenance entry for ${stationId}`, 'Hardware & Satellite Maintenance', 'SUCCESS');
      showNotification(`Recorded hardware maintenance entry for ${stationId}.`, 'success');
      return { ok: true };
    },
    [isBackendConnected, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  const submitArchiveEntry = useCallback(
    async (stationId: string, payload: DataArchiveEntryPayload): Promise<{ ok: boolean; error?: string }> => {
      if (isBackendConnected) {
        const res = await weatherApi.submitArchiveEntry(stationId, payload);
        if (res.ok && res.data) {
          updateStationInState(res.data);
          refreshAuditLogs();
          showNotification(res.message || `Appended archival record to ${stationId}.`, 'success');
          return { ok: true };
        }
        if (res.error) {
          refreshAuditLogs();
          showNotification(res.error, 'error');
          return { ok: false, error: res.error };
        }
      }

      if (currentUser?.role !== 'data_manager') {
        const msg = `Access denied: Archival record entry requires Data Manager clearance (current: ${currentUser?.roleLabel}).`;
        showNotification(msg, 'error');
        return { ok: false, error: msg };
      }

      setStations((prev) =>
        prev.map((s) => {
          if (s.id !== stationId) return s;
          const dir = payload.windDirection ?? s.latestReading.windDirection;
          const point: WeatherReadingPoint = {
            ...s.latestReading,
            timestamp: new Date().toISOString(),
            timeLabel: `${payload.timeLabel || 'Manual'} [${payload.qcFlag || 'QC-1'}]`,
            airTemperature: payload.airTemperature ?? s.latestReading.airTemperature,
            groundTemperature: payload.groundTemperature ?? s.latestReading.groundTemperature,
            barometricPressure: payload.barometricPressure ?? s.latestReading.barometricPressure,
            windSpeed: payload.windSpeed ?? s.latestReading.windSpeed,
            windDirection: dir,
            windDirectionCardinal: getCardinalDirection(dir),
            sunshineWattsM2: payload.sunshineWattsM2 ?? s.latestReading.sunshineWattsM2,
            rainfall24hMm: payload.rainfall24hMm ?? s.latestReading.rainfall24hMm,
            rawSampleCount: payload.rawSampleCount ?? s.latestReading.rawSampleCount,
            filteredNoiseCount: payload.filteredNoiseCount ?? s.latestReading.filteredNoiseCount
          };
          return {
            ...s,
            history24h: [...s.history24h, point].slice(-48),
            dataSource: `Archive Entry (${payload.qcFlag || 'QC-1'})`
          };
        })
      );
      appendLocalAuditLog(`Appended archival observation to ${stationId}`, 'Central Data Archive', 'SUCCESS');
      showNotification(`Appended archival record to ${stationId}.`, 'success');
      return { ok: true };
    },
    [isBackendConnected, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  const submitAdminManualEntry = useCallback(
    async (payload: AdminManualEntryPayload): Promise<{ ok: boolean; error?: string; message?: string }> => {
      if (isBackendConnected) {
        const res = await weatherApi.submitAdminManualEntry(payload);
        if (res.ok) {
          if (res.data?.station) {
            updateStationInState(res.data.station);
            setSelectedStationId(res.data.station.id);
          }
          refreshAuditLogs();
          const msg = res.message || res.data?.message || 'Administrative entry committed.';
          showNotification(msg, 'success');
          return { ok: true, message: msg };
        }
        if (res.error) {
          refreshAuditLogs();
          showNotification(res.error, 'error');
          return { ok: false, error: res.error };
        }
      }

      if (currentUser?.role !== 'system_administrator') {
        const msg = `Access denied: Administrative governance entry requires System Administrator clearance.`;
        showNotification(msg, 'error');
        return { ok: false, error: msg };
      }

      if (payload.entryType === 'PROVISION_STATION' && payload.stationName && payload.latitude !== undefined && payload.longitude !== undefined) {
        const nextNum = 101 + stations.length;
        const created = createCustomIndianStation({
          id: `WS-${nextNum}`,
          code: payload.stationCode,
          name: payload.stationName,
          state: payload.state,
          region: payload.region,
          terrain: payload.terrain,
          latitude: payload.latitude,
          longitude: payload.longitude,
          elevationM: payload.elevationM,
          assignedOperatorEmail: payload.assignedOperatorEmail
        });
        updateStationInState(created);
        setSelectedStationId(created.id);
        appendLocalAuditLog(`Provisioned station ${created.id} (${created.name}) -> ${created.assignedOperatorEmail}`, 'All-India Fleet Provisioning', 'SUCCESS');
        const msg = `Provisioned ${created.id} (${created.name}) assigned to ${created.assignedOperatorEmail}.`;
        showNotification(msg, 'success');
        return { ok: true, message: msg };
      }

      appendLocalAuditLog(
        payload.auditAction || `Administrative entry (${payload.entryType})`,
        payload.auditSubsystem || 'System Administration',
        payload.auditStatus || 'OVERRIDE'
      );
      showNotification('Administrative entry committed.', 'success');
      return { ok: true, message: 'Administrative entry committed.' };
    },
    [stations, isBackendConnected, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  const setIsSimulating = useCallback(async (sim: boolean) => {
    setIsSimulatingState(sim);
    if (isBackendConnected) {
      const res = await weatherApi.toggleSimulation(sim);
      if (res !== null) {
        setIsSimulatingState(res);
      }
    }
  }, [isBackendConnected]);

  const setSimulationSpeed = useCallback(async (speed: number) => {
    setSimulationSpeedState(speed);
    if (isBackendConnected) {
      await weatherApi.setSimulationSpeed(speed);
    }
  }, [isBackendConnected]);

  const selectedStation = stations.find((s) => s.id === selectedStationId) || stations[0];

  // Dynamic Reconfiguration: Switch between primary and backup instruments
  const switchActiveInstrument = useCallback(async (stationId: string, instrumentType: InstrumentType, targetId: string) => {
    if (isBackendConnected) {
      const updated = await weatherApi.switchActiveInstrument(stationId, instrumentType, targetId);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`Dynamic Reconfiguration: Station ${stationId} cut over to ${targetId}.`, 'success');
        return;
      }
    }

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

        const updatedFaults = station.faults.map((f) => {
          if (!f.resolved && f.subsystem === 'Instruments' && f.remediationAction?.toLowerCase().includes('backup')) {
            return { ...f, resolved: true, remediationAction: `Resolved: Switched to backup instrument (${switchedInstrumentName})` };
          }
          return f;
        });

        const hasCritical = updatedFaults.some((f) => !f.resolved && f.severity === 'critical');
        const hasWarning = updatedFaults.some((f) => !f.resolved && f.severity === 'warning');
        const overallStatus = hasCritical ? 'critical' : hasWarning ? 'warning' : 'normal';

        return { ...station, instruments: updatedInstruments, faults: updatedFaults, overallStatus };
      })
    );

    appendLocalAuditLog(`Switched ${instrumentType} on ${stationId} to ${targetId}`, 'Instrumentation Switchboard', 'WARN');
    showNotification(
      `Dynamic Reconfiguration: Station ${stationId} successfully cut over to backup instrument (${targetId}).`,
      'success'
    );
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Dynamic Reconfiguration: Hot-deploy software module replacement
  const deploySoftwareModule = useCallback(async (stationId: string, moduleId: string): Promise<boolean> => {
    showNotification(`Satellite Uplink: Transmitting signed software binary patch for ${moduleId}...`, 'info');
    await new Promise((resolve) => setTimeout(resolve, 900));

    if (isBackendConnected) {
      const updated = await weatherApi.deploySoftwareModule(stationId, moduleId);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`Reconfiguration Verified: Software module ${moduleId} verified via CRC64 and active on ${stationId}.`, 'success');
        return true;
      }
    }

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

    appendLocalAuditLog(`Deployed OTA patch ${moduleId} on ${stationId}`, 'OTA Software Reconfiguration', 'SUCCESS');
    showNotification(
      `Reconfiguration Verified: Software module ${moduleId} verified via CRC64 and active on ${stationId}.`,
      'success'
    );
    return true;
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Manual or automatic wind turbine safety brake toggle
  const manualTurbineBrakeToggle = useCallback(async (stationId: string) => {
    if (isBackendConnected) {
      const updated = await weatherApi.toggleTurbineBrake(stationId);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`Turbine state updated to: ${updated.power.windTurbineState.replace(/_/g, ' ')}`, 'info');
        return;
      }
    }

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
    appendLocalAuditLog(`Toggled wind turbine safety brake on ${stationId}`, 'Edge Power Microgrid', 'OVERRIDE');
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Toggle de-icing heaters
  const toggleHeatingElements = useCallback(async (stationId: string) => {
    if (isBackendConnected) {
      const updated = await weatherApi.toggleHeating(stationId);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`De-icing heaters ${updated.power.heatingElementsActive ? 'activated' : 'deactivated'} on ${stationId}.`, 'info');
        return;
      }
    }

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
    appendLocalAuditLog(`Toggled de-icing heaters on ${stationId}`, 'Edge Power Microgrid', 'SUCCESS');
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Force Satellite Sync
  const triggerSatelliteSync = useCallback(async (stationId: string) => {
    showNotification(`Satellite Maintenance: Initiating burst telemetry downlink on ${stationId}...`, 'info');
    setSatellitePassActive(true);

    if (isBackendConnected) {
      const [updated] = await Promise.all([
        weatherApi.syncSatellite(stationId),
        new Promise((resolve) => setTimeout(resolve, 900))
      ]);
      setSatellitePassActive(false);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`Satellite Uplink Complete: All pending packets verified by MetSat ground station.`, 'success');
        return;
      }
    }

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
      appendLocalAuditLog(`Executed satellite burst telemetry sync on ${stationId}`, 'Satellite Ground Uplink', 'SUCCESS');
      showNotification(`Satellite Uplink Complete: All pending packets verified by MetSat ground station.`, 'success');
    }, 900);
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Resolve fault
  const resolveFault = useCallback(async (stationId: string, faultId: string) => {
    if (isBackendConnected) {
      const updated = await weatherApi.resolveFault(stationId, faultId);
      if (updated) {
        updateStationInState(updated);
        refreshAuditLogs();
        showNotification(`Fault ${faultId} acknowledged and resolved on ${stationId}.`, 'success');
        return;
      }
    }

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
    appendLocalAuditLog(`Resolved diagnostic fault ${faultId} on ${stationId}`, 'Fault Diagnostics', 'SUCCESS');
    showNotification(`Fault ${faultId} acknowledged and resolved on ${stationId}.`, 'success');
  }, [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Simulation scenario injection
  const injectSimulationScenario = useCallback(
    async (stationId: string, scenario: 'high_wind_gale' | 'sensor_failure' | 'blizzard' | 'heatwave' | 'solar_storm') => {
      if (isBackendConnected) {
        const updated = await weatherApi.injectScenario(stationId, scenario);
        if (updated) {
          updateStationInState(updated);
          refreshAuditLogs();
          showNotification(`Simulation Event Injected: ${scenario.replace(/_/g, ' ').toUpperCase()} on station ${stationId}.`, 'warning');
          return;
        }
      }

      setStations((prev) =>
        prev.map((station) => {
          if (station.id !== stationId) return station;

          if (scenario === 'high_wind_gale') {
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

      appendLocalAuditLog(`Injected simulation scenario '${scenario}' on ${stationId}`, 'Simulation Sandbox', 'OVERRIDE');
      showNotification(`Simulation Event Injected: ${scenario.replace(/_/g, ' ').toUpperCase()} on station ${stationId}.`, 'warning');
    },
    [isBackendConnected, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  // Sync live weather via Java Open-Meteo Weather API integration
  const syncLiveWeather = useCallback(async (stationId?: string) => {
    setIsSyncingWeather(true);
    try {
      if (isBackendConnected) {
        if (stationId) {
          const updated = await weatherApi.syncStationLiveWeather(stationId);
          if (updated) {
            updateStationInState(updated);
            refreshAuditLogs();
            showNotification(`Live Weather Synced: Updated ${updated.name} from Open-Meteo API.`, 'success');
            return;
          }
        } else {
          const allUpdated = await weatherApi.syncAllLiveWeather();
          if (allUpdated && allUpdated.length > 0) {
            setStations(allUpdated);
            refreshAuditLogs();
            showNotification(`Live Weather Synced: Updated all ${allUpdated.length} stations via Open-Meteo API.`, 'success');
            return;
          }
        }
      }

      // Direct client fallback to Open-Meteo if backend is offline
      const targets = stationId ? stations.filter((s) => s.id === stationId) : stations;
      const updatedMap = new Map<string, WeatherStation>();

      await Promise.all(
        targets.map(async (stn) => {
          try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${stn.latitude}&longitude=${stn.longitude}&current=temperature_2m,surface_pressure,wind_speed_10m,wind_direction_10m,rain,shortwave_radiation&hourly=temperature_2m,soil_temperature_0cm,surface_pressure,wind_speed_10m,wind_direction_10m,shortwave_radiation,rain&past_hours=24&forecast_hours=1&timezone=auto`;
            const res = await fetch(url);
            if (!res.ok) return;
            const json = await res.json();
            const cur = json.current || {};
            const hr = json.hourly || {};
            const times: string[] = hr.time || [];
            let cumRain = 0;
            let sunHrs = 0;
            let soil = stn.latestReading.groundTemperature;

            const history24h: WeatherReadingPoint[] = times.map((t: string, idx: number) => {
              const air = +(hr.temperature_2m?.[idx] ?? 0).toFixed(1);
              const gnd = +(hr.soil_temperature_0cm?.[idx] ?? air - 1.5).toFixed(1);
              soil = gnd;
              const rad = Math.round(hr.shortwave_radiation?.[idx] ?? 0);
              cumRain = +(cumRain + (hr.rain?.[idx] ?? 0)).toFixed(1);
              if (rad >= 120) sunHrs++;
              const dir = hr.wind_direction_10m?.[idx] ?? 0;
              return {
                timestamp: t,
                timeLabel: t.length >= 16 ? t.slice(11, 16) : t,
                airTemperature: air,
                groundTemperature: gnd,
                barometricPressure: +(hr.surface_pressure?.[idx] ?? 1013.2).toFixed(1),
                windSpeed: +(hr.wind_speed_10m?.[idx] ?? 0).toFixed(1),
                windDirection: dir,
                windDirectionCardinal: getCardinalDirection(dir),
                sunshineWattsM2: rad,
                sunshineHoursAccumulated: sunHrs,
                rainfall24hMm: cumRain,
                rawSampleCount: 120,
                filteredNoiseCount: 0
              };
            });

            const curDir = cur.wind_direction_10m ?? 0;
            const latestReading: WeatherReadingPoint = {
              timestamp: new Date().toISOString(),
              timeLabel: 'Now',
              airTemperature: +(cur.temperature_2m ?? stn.latestReading.airTemperature).toFixed(1),
              groundTemperature: soil,
              barometricPressure: +(cur.surface_pressure ?? stn.latestReading.barometricPressure).toFixed(1),
              windSpeed: +(cur.wind_speed_10m ?? stn.latestReading.windSpeed).toFixed(1),
              windDirection: curDir,
              windDirectionCardinal: getCardinalDirection(curDir),
              sunshineWattsM2: Math.round(cur.shortwave_radiation ?? 0),
              sunshineHoursAccumulated: sunHrs,
              rainfall24hMm: cumRain,
              rawSampleCount: 120,
              filteredNoiseCount: 0
            };

            updatedMap.set(stn.id, {
              ...stn,
              dataSource: 'Open-Meteo Live API',
              lastWeatherSync: new Date().toISOString(),
              latestReading,
              history24h: history24h.length > 0 ? history24h : stn.history24h
            });
          } catch {
            // Skip failed station
          }
        })
      );

      if (updatedMap.size > 0) {
        setStations((prev) => prev.map((s) => updatedMap.get(s.id) || s));
        showNotification(`Live Weather Synced: Updated ${updatedMap.size} station(s) from Open-Meteo API.`, 'success');
      } else {
        showNotification('Unable to reach Open-Meteo API. Check internet connection.', 'warning');
      }
    } finally {
      setIsSyncingWeather(false);
    }
  }, [isBackendConnected, stations, updateStationInState, refreshAuditLogs, showNotification]);

  const searchWeatherLocations = useCallback(async (query: string): Promise<LocationSearchResult[]> => {
    if (!query || query.trim().length < 2) return [];
    if (isBackendConnected) {
      const res = await weatherApi.searchLocations(query, 'IN');
      if (res) return res;
    }
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=10&language=en&format=json&countryCode=IN`);
      const json = await res.json();
      return json.results || [];
    } catch {
      return [];
    }
  }, [isBackendConnected]);

  const selectIndianLocation = useCallback(async (payload: SelectIndianStationPayload): Promise<WeatherStation | null> => {
    setIsSyncingWeather(true);
    try {
      if (isBackendConnected) {
        const station = await weatherApi.selectOrCreateIndianStation(payload);
        if (station) {
          updateStationInState(station);
          setSelectedStationId(station.id);
          refreshAuditLogs();
          showNotification(`Selected Indian Station: ${station.name} (${station.state || 'India'}) — Live Open-Meteo telemetry loaded.`, 'success');
          return station;
        }
      }

      // Direct Cloud / Open-Meteo fallback so India city search works live on Embarko too
      const existing = stations.find(
        (s) =>
          (payload.stationId && s.id === payload.stationId) ||
          (Math.abs(s.latitude - payload.latitude) < 0.05 && Math.abs(s.longitude - payload.longitude) < 0.05) ||
          s.name.toLowerCase() === payload.name.trim().toLowerCase()
      );
      if (existing) {
        setSelectedStationId(existing.id);
        showNotification(`Selected Indian Station: ${existing.name} (${existing.state || existing.region}).`, 'success');
        return existing;
      }

      const nextNum = 101 + stations.length;
      const newStation = createCustomIndianStation({
        id: `WS-${nextNum}`,
        name: payload.name,
        state: payload.state,
        latitude: payload.latitude,
        longitude: payload.longitude,
        elevationM: payload.elevationM,
        assignedOperatorEmail: currentUser?.role === 'station_operator' ? currentUser.email : undefined
      });

      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${payload.latitude}&longitude=${payload.longitude}&current=temperature_2m,surface_pressure,wind_speed_10m,wind_direction_10m,rain,shortwave_radiation&timezone=Asia/Kolkata`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const cur = json.current || {};
          newStation.dataSource = 'Open-Meteo Live API';
          newStation.lastWeatherSync = new Date().toISOString();
          newStation.latestReading = {
            ...newStation.latestReading,
            airTemperature: +(cur.temperature_2m ?? newStation.latestReading.airTemperature).toFixed(1),
            barometricPressure: +(cur.surface_pressure ?? newStation.latestReading.barometricPressure).toFixed(1),
            windSpeed: +(cur.wind_speed_10m ?? newStation.latestReading.windSpeed).toFixed(1),
            windDirection: cur.wind_direction_10m ?? 180,
            windDirectionCardinal: getCardinalDirection(cur.wind_direction_10m ?? 180),
            sunshineWattsM2: Math.round(cur.shortwave_radiation ?? 200)
          };
        }
      } catch {
        // Keep initialized baseline if live fetch fails
      }

      updateStationInState(newStation);
      setSelectedStationId(newStation.id);
      appendLocalAuditLog(`Commissioned Indian station ${newStation.id} (${newStation.name}) via Open-Meteo API`, 'All-India Fleet Provisioning', 'SUCCESS');
      showNotification(`Selected Indian Station: ${newStation.name} (${newStation.state || 'India'}) — Live telemetry loaded.`, 'success');
      return newStation;
    } finally {
      setIsSyncingWeather(false);
    }
  }, [isBackendConnected, stations, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  const indianStates = React.useMemo(() => {
    const set = new Set<string>();
    stations.forEach((s) => {
      if (s.state) set.add(s.state);
    });
    return Array.from(set).sort();
  }, [stations]);

  const addLiveStation = useCallback(async (payload: CreateStationPayload): Promise<WeatherStation | null> => {
    if (isBackendConnected) {
      const created = await weatherApi.createStation(payload);
      if (created) {
        updateStationInState(created);
        setSelectedStationId(created.id);
        refreshAuditLogs();
        showNotification(`Commissioned live station ${created.id}: ${created.name} (${created.dataSource || 'Live API'}).`, 'success');
        return created;
      }
    }
    const nextNum = 101 + stations.length;
    const created = createCustomIndianStation({
      id: `WS-${nextNum}`,
      code: payload.code,
      name: payload.name,
      state: payload.state,
      region: payload.region,
      terrain: payload.terrain,
      latitude: payload.latitude,
      longitude: payload.longitude,
      elevationM: payload.elevationM,
      assignedOperatorEmail: currentUser?.role === 'station_operator' ? currentUser.email : undefined
    });
    updateStationInState(created);
    setSelectedStationId(created.id);
    appendLocalAuditLog(`Commissioned Indian station ${created.id} (${created.name})`, 'All-India Fleet Provisioning', 'SUCCESS');
    showNotification(`Commissioned station ${created.id}: ${created.name}.`, 'success');
    return created;
  }, [isBackendConnected, stations, currentUser, updateStationInState, refreshAuditLogs, appendLocalAuditLog, showNotification]);

  // Backend polling loop (when connected) OR local fallback simulation loop (when offline)
  useEffect(() => {
    if (!isSimulating) return;

    const intervalMs = Math.max(800, 2000 / simulationSpeed);

    if (isBackendConnected) {
      const interval = setInterval(async () => {
        const [freshStations, freshLogs] = await Promise.all([
          weatherApi.getStations(),
          weatherApi.getAuditLogs('all')
        ]);
        if (freshStations && freshStations.length > 0) {
          setStations(freshStations);
        }
        if (freshLogs) {
          setAuditLogs(freshLogs);
        }
      }, intervalMs);

      return () => clearInterval(interval);
    }

    // Offline fallback simulation
    const interval = setInterval(() => {
      setStations((prevStations) =>
        prevStations.map((station) => {
          const windJitter = (Math.random() - 0.49) * 2;
          const currentWind = station.latestReading.windSpeed;
          const newWind = +(Math.max(1, currentWind + windJitter)).toFixed(1);

          let turbineState = station.power.windTurbineState;
          let isHighWind = station.power.isHighWindHazard;

          if (newWind > station.power.highWindCutoffThresholdKmh) {
            turbineState = 'feathered_high_wind';
            isHighWind = true;
          } else if (isHighWind && newWind < 58) {
            turbineState = 'generating';
            isHighWind = false;
          }

          const windTurbineWatts = turbineState === 'generating' ? Math.min(500, Math.round(newWind * 6.8)) : 0;
          const windTurbineRpm = turbineState === 'generating' ? Math.min(800, Math.round(newWind * 9.2)) : 0;

          const netPower = station.power.solarInputWatts + windTurbineWatts - station.power.totalConsumptionWatts;
          const batteryDelta = (netPower / 800) * 0.08;
          const newBatteryLevel = Math.min(100, Math.max(10, +(station.power.batteryLevel + batteryDelta).toFixed(1)));
          const newBatteryVoltage = +(24.0 + (newBatteryLevel / 100) * 4.8).toFixed(1);

          const pressJitter = (Math.random() - 0.5) * 0.2;
          const newPress = +(station.latestReading.barometricPressure + pressJitter).toFixed(1);
          const tempJitter = (Math.random() - 0.5) * 0.1;
          const newAirTemp = +(station.latestReading.airTemperature + tempJitter).toFixed(1);
          const dirJitter = Math.round((Math.random() - 0.5) * 6);
          const newDir = (station.latestReading.windDirection + dirJitter + 360) % 360;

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
    }, intervalMs);

    return () => clearInterval(interval);
  }, [isSimulating, simulationSpeed, isBackendConnected]);

  // Export 24h station archive data (via Java Backend Strategy Pattern when connected)
  const exportStationData = useCallback(
    async (stationId: string, format: 'json' | 'csv') => {
      const station = stations.find((s) => s.id === stationId);
      if (!station) return;

      const filename = `weather_station_${station.code}_24h_archive.${format}`;
      const mimeType = format === 'json' ? 'application/json' : 'text/csv';

      let fileData: string | null = null;
      if (isBackendConnected) {
        fileData = await weatherApi.exportStationArchive(stationId, format);
        if (fileData) {
          refreshAuditLogs();
        }
      }

      if (!fileData) {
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
        }
        appendLocalAuditLog(`Exported 24h archive for ${stationId} (${format.toUpperCase()})`, 'Central Data Archive', 'SUCCESS');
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
    [stations, isBackendConnected, refreshAuditLogs, appendLocalAuditLog, showNotification]
  );

  return (
    <WeatherSystemContext.Provider
      value={{
        currentUser,
        isAuthenticated: currentUser !== null,
        isBackendConnected,
        isSyncingWeather,
        login,
        loginWithCredentials,
        logout,
        switchUserRole,
        canEditStationData,
        editStationData,
        submitMaintenanceEntry,
        submitArchiveEntry,
        submitAdminManualEntry,
        reassignStationOperator,
        auditLogs,
        stations,
        indianStates,
        selectedStationId,
        selectedStation,
        setSelectedStationId,
        selectIndianLocation,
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
        syncLiveWeather,
        syncFleetState,
        searchWeatherLocations,
        addLiveStation,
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
