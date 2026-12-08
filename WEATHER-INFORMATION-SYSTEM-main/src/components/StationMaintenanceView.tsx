import React, { useState } from 'react';
import {
  Satellite,
  ShieldCheck,
  AlertOctagon,
  RefreshCw,
  Cpu,
  Radio,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  UploadCloud,
  Layers,
  Activity,
  Zap
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { InstrumentType } from '../types/weather';
import { PowerFlowDiagram } from './PowerFlowDiagram';

export const StationMaintenanceView: React.FC = () => {
  const {
    stations,
    selectedStation,
    setSelectedStationId,
    switchActiveInstrument,
    deploySoftwareModule,
    triggerSatelliteSync,
    resolveFault,
    satellitePassActive
  } = useWeatherSystem();

  const [deployingModuleId, setDeployingModuleId] = useState<string | null>(null);

  // Group instruments by type to pair primary and backup
  const instrumentPairs: Record<InstrumentType, typeof selectedStation.instruments> = {
    wind_speed: selectedStation.instruments.filter((i) => i.type === 'wind_speed'),
    wind_direction: selectedStation.instruments.filter((i) => i.type === 'wind_direction'),
    air_temperature: selectedStation.instruments.filter((i) => i.type === 'air_temperature'),
    ground_temperature: selectedStation.instruments.filter((i) => i.type === 'ground_temperature'),
    barometric_pressure: selectedStation.instruments.filter((i) => i.type === 'barometric_pressure'),
    sunshine: selectedStation.instruments.filter((i) => i.type === 'sunshine'),
    rainfall_24h: selectedStation.instruments.filter((i) => i.type === 'rainfall_24h')
  };

  const activeFaults = selectedStation.faults.filter((f) => !f.resolved);
  const resolvedFaults = selectedStation.faults.filter((f) => f.resolved);

  const handleDeploy = async (moduleId: string) => {
    setDeployingModuleId(moduleId);
    try {
      await deploySoftwareModule(selectedStation.id, moduleId);
    } finally {
      setDeployingModuleId(null);
    }
  };

  const getHealthBadge = (health: string) => {
    switch (health) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" /> Operational
          </span>
        );
      case 'degraded':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3" /> Degraded
          </span>
        );
      case 'fault':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <AlertOctagon className="w-3 h-3" /> Hardware Fault
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400">
            Offline
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Satellite Health & Communication Uplink Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20 mt-0.5">
              <Satellite className={`w-6 h-6 ${satellitePassActive ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Orbital Satellite Maintenance System
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase">
                  {selectedStation.satellite.constellation}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Bi-directional low earth orbit satellite transceivers communicating with all wilderness weather stations for health audits and remote reconfiguration.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-slate-950/60 px-4 py-2.5 rounded-lg border border-slate-800/80">
            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400">Signal (SNR)</div>
              <div className="text-sm font-bold font-mono text-white">
                {selectedStation.satellite.snrDb} dB ({selectedStation.satellite.signalStrengthDbm} dBm)
              </div>
            </div>

            <div className="h-7 w-px bg-slate-800 hidden sm:block"></div>

            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400">Uplink / Downlink</div>
              <div className="text-sm font-mono text-slate-200">
                {selectedStation.satellite.uplinkFrequencyMhz} / {selectedStation.satellite.downlinkFrequencyMhz} MHz
              </div>
            </div>

            <div className="h-7 w-px bg-slate-800 hidden sm:block"></div>

            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400">Next Sat Window</div>
              <div className="text-sm font-bold font-mono text-cyan-400">
                {selectedStation.satellite.nextPassCountdownSec}s
              </div>
            </div>

            <button
              id="trigger-satellite-burst-btn"
              onClick={() => triggerSatelliteSync(selectedStation.id)}
              disabled={satellitePassActive}
              className="ml-auto px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Radio className={`w-3.5 h-3.5 ${satellitePassActive ? 'animate-pulse' : ''}`} />
              {satellitePassActive ? 'Transmitting Burst...' : 'Initiate Satellite Health Audit'}
            </button>
          </div>
        </div>

        {/* Station Quick Switcher for Maintenance Operations */}
        <div className="mt-4 pt-4 border-t border-slate-800/70 flex flex-wrap items-center gap-3">
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-cyan-400" /> Target India Station:
          </span>

          <select
            id="maintenance-station-selector"
            value={selectedStation.id}
            onChange={(e) => setSelectedStationId(e.target.value)}
            className="py-1.5 px-3 bg-slate-950 text-xs rounded-lg border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-500 min-w-[260px]"
          >
            {stations.map((stn) => {
              const hasCrit = stn.faults.some((f) => !f.resolved && f.severity === 'critical');
              const hasWarn = stn.faults.some((f) => !f.resolved && f.severity === 'warning');
              const prefix = hasCrit ? '🔴 ' : hasWarn ? '🟡 ' : '🟢 ';
              return (
                <option key={stn.id} value={stn.id}>
                  {prefix}{stn.id} — {stn.name} ({stn.state || stn.region})
                </option>
              );
            })}
          </select>

          {/* Quick-jump buttons for stations with active alerts */}
          {stations
            .filter((stn) => stn.faults.some((f) => !f.resolved))
            .map((stn) => {
              const hasCrit = stn.faults.some((f) => !f.resolved && f.severity === 'critical');
              const isSelected = stn.id === selectedStation.id;
              return (
                <button
                  key={stn.id}
                  id={`select-station-${stn.id}`}
                  onClick={() => setSelectedStationId(stn.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                    isSelected
                      ? 'bg-slate-800 text-white border-cyan-500/60 ring-1 ring-cyan-500/30'
                      : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:bg-slate-800/60'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${hasCrit ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'}`}></span>
                  <span className="font-mono font-semibold">{stn.id}</span>
                  <span className="text-slate-400 hidden sm:inline">({stn.name})</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Autonomous Power Management & High Wind Protection */}
      <PowerFlowDiagram station={selectedStation} />

      {/* Dynamic Reconfiguration & Backup Instrument Failover Switchboard */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white tracking-wide">
                Dynamic Reconfiguration: Instrument Failover Switchboard
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              In the event of sensor fault or degraded readings, seamlessly switch primary data collection to redundant backup instruments in real time.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded text-xs font-mono font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 self-start sm:self-auto">
            Hot Standby Ready
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(Object.entries(instrumentPairs) as [InstrumentType, typeof selectedStation.instruments][]).map(
            ([type, instruments]) => {
              const primary = instruments.find((i) => !i.isBackup);
              const backup = instruments.find((i) => i.isBackup);
              const activeInst = instruments.find((i) => i.isActive) || primary;
              const isUsingBackup = activeInst?.isBackup;

              const typeLabels: Record<InstrumentType, string> = {
                wind_speed: 'Wind Speed Anemometer',
                wind_direction: 'Wind Direction Vane',
                air_temperature: 'Air Temperature Probe',
                ground_temperature: 'Ground Sub-surface Temperature',
                barometric_pressure: 'Barometric Pressure Transducer',
                sunshine: 'Solar Radiation Pyranometer',
                rainfall_24h: '24-Hour Precipitation Gauge'
              };

              return (
                <div
                  key={type}
                  className={`p-4 rounded-xl border transition-all ${
                    activeInst?.health === 'fault'
                      ? 'bg-rose-950/20 border-rose-800/70'
                      : isUsingBackup
                      ? 'bg-indigo-950/20 border-indigo-800/60'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      {typeLabels[type]}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded uppercase ${
                        isUsingBackup
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      }`}
                    >
                      {isUsingBackup ? 'Running Backup' : 'Running Primary'}
                    </span>
                  </div>

                  {/* Primary & Backup Rows */}
                  <div className="space-y-2.5 my-3 text-xs">
                    {/* Primary Instrument Card */}
                    {primary && (
                      <div
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 ${
                          primary.isActive
                            ? 'bg-slate-900 border-cyan-500/50 shadow-sm'
                            : 'bg-slate-950/40 border-slate-800/60 opacity-70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-slate-200">
                            <span className="text-[10px] px-1 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                              PRIMARY
                            </span>
                            <span>{primary.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            Model: {primary.sensorModel} | Driver: {primary.driverVersion}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {getHealthBadge(primary.health)}
                          {primary.isActive && (
                            <span className="text-[10px] font-mono text-cyan-400 font-bold px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-800">
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Backup Instrument Card */}
                    {backup && (
                      <div
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 ${
                          backup.isActive
                            ? 'bg-slate-900 border-amber-500/50 shadow-sm'
                            : 'bg-slate-950/40 border-slate-800/60 opacity-70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-slate-200">
                            <span className="text-[10px] px-1 py-0.2 rounded bg-amber-950/60 text-amber-300 font-mono border border-amber-900/50">
                              BACKUP
                            </span>
                            <span>{backup.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            Model: {backup.sensorModel} | Driver: {backup.driverVersion}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {getHealthBadge(backup.health)}
                          {backup.isActive && (
                            <span className="text-[10px] font-mono text-amber-400 font-bold px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-800">
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Failover Switch Action Button */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                    <span className="text-slate-400">
                      Current Value: <strong className="text-white font-mono">{activeInst?.lastReading} {activeInst?.unit}</strong>
                    </span>

                    {isUsingBackup ? (
                      <button
                        id={`revert-primary-${type}`}
                        onClick={() => primary && switchActiveInstrument(selectedStation.id, type, primary.id)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700 flex items-center gap-1 cursor-pointer font-medium"
                      >
                        <RefreshCw className="w-3 h-3 text-cyan-400" />
                        Revert to Primary
                      </button>
                    ) : (
                      <button
                        id={`switch-backup-${type}`}
                        onClick={() => backup && switchActiveInstrument(selectedStation.id, type, backup.id)}
                        className="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 transition-colors border border-indigo-500/40 flex items-center gap-1 cursor-pointer font-medium"
                      >
                        <ArrowRightLeft className="w-3 h-3 text-indigo-400" />
                        Switch to Backup Instrument
                      </button>
                    )}
                  </div>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Dynamic Software Reconfiguration Panel */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white tracking-wide">
                Dynamic Software Reconfiguration (Over-The-Air Satellite Hot-Patching)
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Support replacement of parts of the station software with new versions dynamically without interrupting local sensor acquisition.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">CRC-64 Signed OTA Engine</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {selectedStation.softwareModules.map((module) => {
            const hasUpgrade = module.currentVersion !== module.availableVersion;
            const isUpgrading = deployingModuleId === module.id;

            return (
              <div
                key={module.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-mono text-slate-400 uppercase">{module.id}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                        hasUpgrade
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {hasUpgrade ? 'Patch Available' : 'Current'}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-white">{module.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{module.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-xs">
                  <div className="font-mono">
                    <span className="text-slate-400">Version: </span>
                    <span className="font-bold text-slate-200">{module.currentVersion}</span>
                    {hasUpgrade && (
                      <span className="text-amber-400 ml-1">→ {module.availableVersion}</span>
                    )}
                  </div>

                  {hasUpgrade ? (
                    <button
                      id={`deploy-mod-${module.id}`}
                      onClick={() => handleDeploy(module.id)}
                      disabled={isUpgrading}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      <UploadCloud className={`w-3.5 h-3.5 ${isUpgrading ? 'animate-bounce' : ''}`} />
                      {isUpgrading ? 'Deploying Hot-Patch...' : 'Hot-Deploy Patch'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Up to Date
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fault & Health Incident Monitoring Log */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-400" />
            <h3 className="text-base font-bold text-white tracking-wide">
              Station Problem & Fault Reports ({activeFaults.length} Active)
            </h3>
          </div>
          <span className="text-xs text-slate-400">Transmitted by satellite telemetry</span>
        </div>

        {activeFaults.length === 0 ? (
          <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-slate-800/80">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">All Station Systems Operational</p>
            <p className="text-xs text-slate-400 mt-1">
              Zero active hardware faults or communication alarms reported for {selectedStation.name}.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeFaults.map((fault) => (
              <div
                key={fault.id}
                className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  fault.severity === 'critical'
                    ? 'bg-rose-950/25 border-rose-800/70 text-rose-100'
                    : 'bg-amber-950/25 border-amber-800/70 text-amber-100'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                        fault.severity === 'critical'
                          ? 'bg-rose-500/30 text-rose-300 border border-rose-500/50'
                          : 'bg-amber-500/30 text-amber-300 border border-amber-500/50'
                      }`}
                    >
                      {fault.severity}
                    </span>
                    <span className="text-xs font-mono text-slate-400">Code: {fault.code}</span>
                    <span className="text-xs text-slate-400">| Subsystem: {fault.subsystem}</span>
                    <span className="text-xs text-slate-500">| {fault.timestamp}</span>
                  </div>

                  <p className="text-sm font-semibold text-white mt-1">{fault.message}</p>

                  {fault.remediationAction && (
                    <p className="text-xs text-slate-300 flex items-center gap-1">
                      <strong className="text-slate-200">Recommended Action:</strong> {fault.remediationAction}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <button
                    id={`resolve-fault-${fault.id}`}
                    onClick={() => resolveFault(selectedStation.id, fault.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Acknowledge & Clear Fault
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {resolvedFaults.length > 0 && (
          <div className="pt-3 border-t border-slate-800">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Recently Resolved Incidents & Reconfiguration Log
            </h4>
            <div className="space-y-1.5">
              {resolvedFaults.slice(0, 3).map((rf) => (
                <div
                  key={rf.id}
                  className="px-3 py-2 rounded-lg bg-slate-950/40 border border-slate-900 text-xs text-slate-400 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{rf.message}</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{rf.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
