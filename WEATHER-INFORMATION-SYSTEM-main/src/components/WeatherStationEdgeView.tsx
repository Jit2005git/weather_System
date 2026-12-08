import React, { useState } from 'react';
import {
  Thermometer,
  Gauge,
  Compass,
  Sun,
  CloudRain,
  Radio,
  Cpu,
  Database,
  Filter,
  Sliders,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Check,
  AlertCircle,
  RefreshCw,
  Globe,
  Edit3,
  Lock,
  Save,
  X,
  UserCheck
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { WindRose } from './WindRose';
import { TelemetryChart } from './TelemetryChart';

export const WeatherStationEdgeView: React.FC = () => {
  const {
    stations,
    selectedStation,
    setSelectedStationId,
    isSimulating,
    setIsSimulating,
    simulationSpeed,
    setSimulationSpeed,
    injectSimulationScenario,
    triggerSatelliteSync,
    syncLiveWeather,
    isSyncingWeather,
    satellitePassActive,
    currentUser,
    canEditStationData,
    editStationData
  } = useWeatherSystem();

  const [activeChartMetric, setActiveChartMetric] = useState<'temperature' | 'pressure' | 'rain' | 'wind' | 'sunshine'>('temperature');
  const [isEditPanelOpen, setIsEditPanelOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: selectedStation.name,
    elevationM: String(selectedStation.elevationM),
    airTemperature: String(selectedStation.latestReading.airTemperature),
    groundTemperature: String(selectedStation.latestReading.groundTemperature),
    barometricPressure: String(selectedStation.latestReading.barometricPressure),
    windSpeed: String(selectedStation.latestReading.windSpeed),
    windDirection: String(selectedStation.latestReading.windDirection),
    sunshineWattsM2: String(selectedStation.latestReading.sunshineWattsM2),
    rainfall24hMm: String(selectedStation.latestReading.rainfall24hMm),
    calibrationNote: ''
  });

  const hasEditAccess = canEditStationData(selectedStation);

  const openEditPanel = () => {
    setEditForm({
      name: selectedStation.name,
      elevationM: String(selectedStation.elevationM),
      airTemperature: String(selectedStation.latestReading.airTemperature),
      groundTemperature: String(selectedStation.latestReading.groundTemperature),
      barometricPressure: String(selectedStation.latestReading.barometricPressure),
      windSpeed: String(selectedStation.latestReading.windSpeed),
      windDirection: String(selectedStation.latestReading.windDirection),
      sunshineWattsM2: String(selectedStation.latestReading.sunshineWattsM2),
      rainfall24hMm: String(selectedStation.latestReading.rainfall24hMm),
      calibrationNote: ''
    });
    setEditError(null);
    setIsEditPanelOpen(true);
  };

  const handleSaveStationEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    setIsSavingEdit(true);
    try {
      const res = await editStationData(selectedStation.id, {
        name: editForm.name,
        elevationM: Number(editForm.elevationM),
        airTemperature: Number(editForm.airTemperature),
        groundTemperature: Number(editForm.groundTemperature),
        barometricPressure: Number(editForm.barometricPressure),
        windSpeed: Number(editForm.windSpeed),
        windDirection: Number(editForm.windDirection),
        sunshineWattsM2: Number(editForm.sunshineWattsM2),
        rainfall24hMm: Number(editForm.rainfall24hMm),
        calibrationNote: editForm.calibrationNote
      });
      if (res.ok) {
        setIsEditPanelOpen(false);
      } else if (res.error) {
        setEditError(res.error);
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const reading = selectedStation.latestReading;
  const stats = selectedStation.localProcessingStats;

  // Find active instrument for each key parameter
  const getActiveInstrument = (type: string) => {
    return selectedStation.instruments.find((i) => i.type === type && i.isActive) || selectedStation.instruments.find((i) => i.type === type);
  };

  const windSpeedInst = getActiveInstrument('wind_speed');
  const windDirInst = getActiveInstrument('wind_direction');
  const airTempInst = getActiveInstrument('air_temperature');
  const groundTempInst = getActiveInstrument('ground_temperature');
  const pressureInst = getActiveInstrument('barometric_pressure');
  const sunshineInst = getActiveInstrument('sunshine');
  const rainInst = getActiveInstrument('rainfall_24h');

  return (
    <div className="space-y-6">
      {/* Station Header & Edge Controller Overview */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {selectedStation.code}
              </span>
              <h2 className="text-lg font-bold text-white tracking-wide">
                {selectedStation.name}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                {selectedStation.terrain} ({Math.round(selectedStation.elevationM)}m elev)
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                  selectedStation.dataSource?.includes('Open-Meteo')
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                <Globe className="w-3 h-3" />
                {selectedStation.dataSource || 'Simulated Edge'}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                  hasEditAccess
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {hasEditAccess ? <UserCheck className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                Owner: {selectedStation.assignedOperatorEmail || 'weather.operator@gmail.com'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Autonomous embedded real-time software controller sampling meteorological instruments periodically, executing local quality control, and queueing telemetry for satellite transmission.
            </p>
          </div>

          {/* Real-time Polling, Live Weather API Sync & Simulation Controller */}
          <div className="flex flex-wrap items-center gap-2.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 self-start lg:self-auto">
            {hasEditAccess ? (
              <button
                id="edge-edit-station-data-btn"
                type="button"
                onClick={() => (isEditPanelOpen ? setIsEditPanelOpen(false) : openEditPanel())}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                title="Edit meteorological telemetry & station calibration data (Assigned Operator Only)"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {isEditPanelOpen ? 'Close Data Editor' : 'Edit Station Data'}
              </button>
            ) : (
              <span
                id="edge-edit-locked-badge"
                className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 text-amber-300 border border-amber-500/30 flex items-center gap-1.5"
                title={`Assigned to ${selectedStation.assignedOperatorName || selectedStation.assignedOperatorEmail}. Only the assigned Weather Station Operator can edit this station's data.`}
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {currentUser?.role === 'station_operator'
                    ? `Read-Only (Work of ${selectedStation.assignedOperatorEmail})`
                    : `Edit Locked (${selectedStation.assignedOperatorEmail})`}
                </span>
              </span>
            )}

            <button
              id="edge-sync-live-weather-btn"
              onClick={() => syncLiveWeather(selectedStation.id)}
              disabled={isSyncingWeather}
              className="px-3 py-1.5 rounded-md text-xs font-medium bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Fetch real-time temperature, wind, pressure, solar radiation & rainfall from Open-Meteo API"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingWeather ? 'animate-spin' : ''}`} />
              {isSyncingWeather ? 'Syncing API...' : 'Sync Live Weather'}
            </button>

            <button
              id="toggle-simulation-btn"
              onClick={() => setIsSimulating(!isSimulating)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border ${
                isSimulating
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Play className={`w-3.5 h-3.5 ${isSimulating ? 'text-emerald-400' : ''}`} />
              {isSimulating ? 'Sampling Active (1Hz)' : 'Sampling Paused'}
            </button>

            <div className="flex items-center gap-1 text-xs text-slate-400">
              <span>Speed:</span>
              {[1, 2, 5].map((speed) => (
                <button
                  key={speed}
                  onClick={() => setSimulationSpeed(speed)}
                  className={`px-2 py-1 rounded font-mono text-[11px] transition-colors cursor-pointer ${
                    simulationSpeed === speed
                      ? 'bg-cyan-600 text-white font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Assigned Operator Telemetry Edit Form */}
        {isEditPanelOpen && hasEditAccess && (
          <form
            id="operator-edit-telemetry-form"
            onSubmit={handleSaveStationEdit}
            className="mt-4 p-4 rounded-xl bg-slate-950/90 border border-emerald-500/40 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-xs">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-white">
                  Assigned Operator Telemetry &amp; Calibration Editor ({selectedStation.id})
                </span>
                <span className="text-[11px] font-mono text-emerald-300">
                  Authorized: {currentUser?.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditPanelOpen(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400 block">Station Name</span>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Elevation (m)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.elevationM}
                  onChange={(e) => setEditForm({ ...editForm, elevationM: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Air Temp (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.airTemperature}
                  onChange={(e) => setEditForm({ ...editForm, airTemperature: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Ground Temp (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.groundTemperature}
                  onChange={(e) => setEditForm({ ...editForm, groundTemperature: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Pressure (hPa)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.barometricPressure}
                  onChange={(e) => setEditForm({ ...editForm, barometricPressure: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Wind Speed (km/h)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.windSpeed}
                  onChange={(e) => setEditForm({ ...editForm, windSpeed: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Wind Dir (0–360°)</span>
                <input
                  type="number"
                  step="1"
                  value={editForm.windDirection}
                  onChange={(e) => setEditForm({ ...editForm, windDirection: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Solar Flux (W/m²)</span>
                <input
                  type="number"
                  step="1"
                  value={editForm.sunshineWattsM2}
                  onChange={(e) => setEditForm({ ...editForm, sunshineWattsM2: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Rainfall 24h (mm)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.rainfall24hMm}
                  onChange={(e) => setEditForm({ ...editForm, rainfall24hMm: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  required
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400 block">Calibration Note</span>
                <input
                  type="text"
                  placeholder="Field calibration check"
                  value={editForm.calibrationNote}
                  onChange={(e) => setEditForm({ ...editForm, calibrationNote: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsEditPanelOpen(false)}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="save-operator-edit-btn"
                type="submit"
                disabled={isSavingEdit}
                className="px-4 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {isSavingEdit ? 'Saving...' : 'Save Telemetry Changes'}
              </button>
            </div>
          </form>
        )}

        {/* Station Switcher + Environmental Event Simulation Sandbox */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium mr-1">India Station:</span>
          <select
            id="edge-station-selector"
            value={selectedStation.id}
            onChange={(e) => setSelectedStationId(e.target.value)}
            className="py-1 px-2.5 bg-slate-950 text-xs rounded-lg border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-500 mr-3"
          >
            {stations.map((stn) => (
              <option key={stn.id} value={stn.id}>
                {stn.id} — {stn.name} ({stn.state || stn.region}) · {stn.latestReading.airTemperature}°C
              </option>
            ))}
          </select>

          <span className="text-slate-400 font-medium flex items-center gap-1 mr-1">
            <Sliders className="w-3.5 h-3.5 text-cyan-400" /> Test Edge Scenarios:
          </span>
          <button
            id="sim-scenario-gale"
            onClick={() => injectSimulationScenario(selectedStation.id, 'high_wind_gale')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-900/40 hover:text-rose-200 text-slate-300 transition-colors border border-slate-700 hover:border-rose-700 cursor-pointer"
            title="Inject 89 km/h gale wind to test automatic turbine safety cut-off"
          >
            💨 89 km/h Gale (High-Wind Cutoff)
          </button>
          <button
            id="sim-scenario-sensor-fail"
            onClick={() => injectSimulationScenario(selectedStation.id, 'sensor_failure')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-amber-900/40 hover:text-amber-200 text-slate-300 transition-colors border border-slate-700 hover:border-amber-700 cursor-pointer"
            title="Inject primary anemometer failure to test backup failover"
          >
            ⚠️ Anemometer Fault (Test Backup)
          </button>
          <button
            id="sim-scenario-blizzard"
            onClick={() => injectSimulationScenario(selectedStation.id, 'blizzard')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-900/40 hover:text-cyan-200 text-slate-300 transition-colors border border-slate-700 hover:border-cyan-700 cursor-pointer"
          >
            ❄️ Severe Blizzard (-28°C)
          </button>
          <button
            id="sim-scenario-heatwave"
            onClick={() => injectSimulationScenario(selectedStation.id, 'heatwave')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-amber-900/40 hover:text-amber-200 text-slate-300 transition-colors border border-slate-700 hover:border-amber-700 cursor-pointer"
          >
            ☀️ Intense Radiation & Heat
          </button>
          <button
            id="sim-scenario-satellite-storm"
            onClick={() => injectSimulationScenario(selectedStation.id, 'solar_storm')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-purple-900/40 hover:text-purple-200 text-slate-300 transition-colors border border-slate-700 hover:border-purple-700 cursor-pointer"
          >
            🛰️ Space Weather Comms Glitch
          </button>
        </div>
      </div>

      {/* Main Grid: Live Meteorological Instruments Suite */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Instrument 1: Wind Speed & Direction (Card with integrated Wind Rose) */}
        <div className="col-span-1 md:col-span-2 lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Wind Vector & Anemometry</h3>
                <p className="text-[11px] text-slate-400">
                  {windSpeedInst?.name} ({windSpeedInst?.isBackup ? 'BACKUP' : 'PRIMARY'})
                </p>
              </div>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800">
              {windSpeedInst?.driverVersion}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <WindRose
              degrees={reading.windDirection}
              speedKmh={reading.windSpeed}
              cardinal={reading.windDirectionCardinal}
            />

            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-slate-400">Sample Frequency</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {windSpeedInst?.sampleRateHz} Hz continuous
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-slate-400">Wind Direction Bearing</div>
                <div className="text-sm font-bold font-mono text-cyan-300 mt-0.5">
                  {reading.windDirection}° Azimuth ({reading.windDirectionCardinal})
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{windDirInst?.sensorModel}</div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="text-slate-400">Safety Cutoff Status</div>
                <div className="text-xs font-semibold mt-0.5">
                  {reading.windSpeed >= selectedStation.power.highWindCutoffThresholdKmh ? (
                    <span className="text-rose-400">Braked (&gt;75 km/h)</span>
                  ) : (
                    <span className="text-emerald-400">Nominal Operation</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Instrument 2: Dual Air & Ground Temperature */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-1.5 text-rose-400">
                <Thermometer className="w-4 h-4" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">Dual Temperature</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Pt100 RTD</span>
            </div>

            <div className="space-y-4">
              {/* Air Temp */}
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-slate-400 font-medium">Air Temperature (2m)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">
                    {airTempInst?.isBackup ? 'BACKUP' : 'PRIMARY'}
                  </span>
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-bold font-mono text-white">{reading.airTemperature}</span>
                  <span className="text-xs text-slate-400">°C</span>
                </div>
              </div>

              {/* Ground Temp */}
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-slate-400 font-medium">Ground Temperature (-10cm)</span>
                  <span className="text-[10px] text-purple-400 font-mono">
                    {groundTempInst?.isBackup ? 'BACKUP' : 'PRIMARY'}
                  </span>
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-bold font-mono text-slate-200">{reading.groundTemperature}</span>
                  <span className="text-xs text-slate-400">°C</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2 mt-3">
            Thermal Delta: {(reading.airTemperature - reading.groundTemperature).toFixed(1)}°C
          </div>
        </div>

        {/* Instrument 3: Barometric Pressure */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Gauge className="w-4 h-4" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">Barometric Pressure</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Piezoresistive</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 font-medium">Atmospheric Pressure</div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold font-mono text-emerald-300">
                  {reading.barometricPressure}
                </span>
                <span className="text-xs text-slate-400">hPa</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-2">
                Equivalent: {(reading.barometricPressure * 0.02953).toFixed(2)} inHg
              </div>
            </div>

            <div className="mt-3 p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Transducer Health:</span>
                <span className="text-emerald-400 font-medium">{pressureInst?.health}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Trend (3h):</span>
                <span className="text-slate-200 font-mono">Steady (+0.2 hPa)</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2 mt-3">
            Sensor: {pressureInst?.sensorModel}
          </div>
        </div>

        {/* Instrument 4: Sunshine / Solar Radiation */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-1.5 text-amber-400">
                <Sun className="w-4 h-4" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">Sunshine & Radiation</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Pyranometer</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 font-medium">Solar Flux Density</div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold font-mono text-amber-300">
                  {reading.sunshineWattsM2}
                </span>
                <span className="text-xs text-slate-400">W/m²</span>
              </div>
            </div>

            <div className="mt-3 p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 font-medium">Cumulative Sunshine Hours</div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl font-bold font-mono text-white">
                  {reading.sunshineHoursAccumulated}
                </span>
                <span className="text-xs text-slate-400">hrs today</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2 mt-3">
            Sensor: {sunshineInst?.sensorModel}
          </div>
        </div>

        {/* Instrument 5: 24-Hour Rainfall Measurement */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-1.5 text-blue-400">
                <CloudRain className="w-4 h-4" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">Precipitation (24h)</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Tipping Bucket</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400 font-medium">Rainfall over 24-Hour Period</div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold font-mono text-blue-400">
                  {reading.rainfall24hMm}
                </span>
                <span className="text-xs text-slate-400">mm</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-2">
                Bucket Tips: {Math.round(reading.rainfall24hMm / 0.1)} impulses
              </div>
            </div>

            <div className="mt-3 p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Funnel Heater:</span>
                <span className={`font-medium ${selectedStation.power.heatingElementsActive ? 'text-amber-400' : 'text-slate-400'}`}>
                  {selectedStation.power.heatingElementsActive ? 'De-icing Active' : 'Standby (OFF)'}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Resolution:</span>
                <span className="text-slate-200 font-mono">0.1 mm/pulse</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2 mt-3">
            Sensor: {rainInst?.sensorModel}
          </div>
        </div>
      </div>

      {/* Initial Local Data Processing, Statistical Smoothing, and Satellite Packet Buffer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Local Processing Pipeline Box */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Initial Local Data Processing &amp; Quality Control Pipeline
                </h3>
                <p className="text-xs text-slate-400">
                  Edge DSP algorithms executing 3-sigma Hampel outlier rejection, digital smoothing, and cyclic buffering.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Pipeline Online
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-slate-400">Daily Raw Samples</div>
              <div className="text-lg font-bold font-mono text-white mt-1">
                {stats.samplesProcessedToday.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Continuous 1Hz input</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-slate-400">Spurious Noise Filtered</div>
              <div className="text-lg font-bold font-mono text-amber-400 mt-1">
                {stats.outliersFilteredToday}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Spikes &amp; jitter rejected</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-slate-400">Local Circular Buffer</div>
              <div className="text-lg font-bold font-mono text-cyan-400 mt-1">
                {stats.bufferOccupancyPercent}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Non-volatile NVMe storage</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
              <div className="text-slate-400">Pipeline Latency</div>
              <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
                {stats.averageLatencyMs} ms
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Real-time edge deterministic</div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 text-xs text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>
                Edge Processing Engine: <strong>MOD-DATA-AGG (v1.9.0)</strong> running 15-minute moving averages and min/max epoch calculations.
              </span>
            </span>
          </div>
        </div>

        {/* Satellite Transmission Packet Stager */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-2 text-cyan-400">
                <Radio className="w-4 h-4" />
                <h3 className="text-sm font-bold text-white tracking-wide">Satellite Uplink Buffer</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800">
                {selectedStation.satellite.queuedPackets} Queued
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Constellation Target:</span>
                <span className="font-mono text-white">{selectedStation.satellite.constellation}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Last Telemetry Transmitted:</span>
                <span className="font-mono text-emerald-400">{selectedStation.satellite.lastUplinkTimestamp}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Lifetime Frames Transmitted:</span>
                <span className="font-mono text-slate-200">
                  {selectedStation.satellite.packetsTransmittedTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Encoding / Checksum:</span>
                <span className="font-mono text-slate-400">Zstd-4 + CRC64-ECMA</span>
              </div>
            </div>
          </div>

          <button
            id="edge-force-uplink-btn"
            onClick={() => triggerSatelliteSync(selectedStation.id)}
            disabled={satellitePassActive}
            className="w-full py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Radio className={`w-4 h-4 ${satellitePassActive ? 'animate-pulse' : ''}`} />
            {satellitePassActive ? 'Transmitting Staged Epoch...' : 'Transmit Telemetry to Central System'}
          </button>
        </div>
      </div>

      {/* Local Real-Time Time-Series Graph */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white tracking-wide">
            Local 24-Hour Instrument Time-Series Record
          </h3>

          {/* Metric Selector Tabs */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
            {(
              [
                { key: 'temperature', label: 'Air & Ground Temp' },
                { key: 'pressure', label: 'Barometer' },
                { key: 'wind', label: 'Wind Speed' },
                { key: 'sunshine', label: 'Solar Flux' },
                { key: 'rain', label: 'Rainfall 24h' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveChartMetric(tab.key)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeChartMetric === tab.key
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <TelemetryChart data={selectedStation.history24h} metric={activeChartMetric} height={240} />
      </div>
    </div>
  );
};
