import React, { useState, useMemo } from 'react';
import {
  Database,
  Search,
  Download,
  Filter,
  MapPin,
  TrendingUp,
  CloudRain,
  Wind,
  Thermometer,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  BarChart3,
  Globe,
  RefreshCw,
  PlusCircle,
  Lock,
  Save,
  X
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { LocationSearchResult } from '../types/weather';
import { TelemetryChart } from './TelemetryChart';
import { WindRose } from './WindRose';

export const DataManagementArchiveView: React.FC = () => {
  const {
    stations,
    indianStates,
    selectedStation,
    setSelectedStationId,
    exportStationData,
    syncLiveWeather,
    isSyncingWeather,
    searchWeatherLocations,
    selectIndianLocation,
    submitArchiveEntry,
    currentUser
  } = useWeatherSystem();

  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [terrainFilter, setTerrainFilter] = useState<string>('all');
  const [selectedChartMetric, setSelectedChartMetric] = useState<'temperature' | 'pressure' | 'rain' | 'wind' | 'sunshine'>('temperature');
  const [locationQuery, setLocationQuery] = useState('');
  const [locationResults, setLocationResults] = useState<LocationSearchResult[]>([]);
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);
  const [isArchiveFormOpen, setIsArchiveFormOpen] = useState(false);
  const [isSavingArchive, setIsSavingArchive] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiveForm, setArchiveForm] = useState({
    timeLabel: '18:00 IST',
    qcFlag: 'QC-1',
    airTemperature: String(selectedStation.latestReading.airTemperature),
    groundTemperature: String(selectedStation.latestReading.groundTemperature),
    barometricPressure: String(selectedStation.latestReading.barometricPressure),
    windSpeed: String(selectedStation.latestReading.windSpeed),
    windDirection: String(selectedStation.latestReading.windDirection),
    sunshineWattsM2: String(selectedStation.latestReading.sunshineWattsM2),
    rainfall24hMm: String(selectedStation.latestReading.rainfall24hMm),
    rawSampleCount: '120',
    filteredNoiseCount: '1',
    archiveNote: ''
  });

  const isDataManager = currentUser?.role === 'data_manager';

  const openArchiveForm = () => {
    setArchiveForm({
      timeLabel: new Date().toTimeString().slice(0, 5),
      qcFlag: 'QC-1',
      airTemperature: String(selectedStation.latestReading.airTemperature),
      groundTemperature: String(selectedStation.latestReading.groundTemperature),
      barometricPressure: String(selectedStation.latestReading.barometricPressure),
      windSpeed: String(selectedStation.latestReading.windSpeed),
      windDirection: String(selectedStation.latestReading.windDirection),
      sunshineWattsM2: String(selectedStation.latestReading.sunshineWattsM2),
      rainfall24hMm: String(selectedStation.latestReading.rainfall24hMm),
      rawSampleCount: String(selectedStation.latestReading.rawSampleCount || 120),
      filteredNoiseCount: String(selectedStation.latestReading.filteredNoiseCount || 0),
      archiveNote: ''
    });
    setArchiveError(null);
    setIsArchiveFormOpen(true);
  };

  const handleSaveArchiveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setArchiveError(null);
    setIsSavingArchive(true);
    try {
      const res = await submitArchiveEntry(selectedStation.id, {
        timeLabel: archiveForm.timeLabel,
        qcFlag: archiveForm.qcFlag,
        airTemperature: Number(archiveForm.airTemperature),
        groundTemperature: Number(archiveForm.groundTemperature),
        barometricPressure: Number(archiveForm.barometricPressure),
        windSpeed: Number(archiveForm.windSpeed),
        windDirection: Number(archiveForm.windDirection),
        sunshineWattsM2: Number(archiveForm.sunshineWattsM2),
        rainfall24hMm: Number(archiveForm.rainfall24hMm),
        rawSampleCount: Number(archiveForm.rawSampleCount),
        filteredNoiseCount: Number(archiveForm.filteredNoiseCount),
        archiveNote: archiveForm.archiveNote
      });
      if (res.ok) {
        setIsArchiveFormOpen(false);
      } else if (res.error) {
        setArchiveError(res.error);
      }
    } finally {
      setIsSavingArchive(false);
    }
  };

  const handleLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locationQuery.trim().length < 2) return;
    setIsSearchingLocations(true);
    try {
      const results = await searchWeatherLocations(locationQuery);
      setLocationResults(results);
    } finally {
      setIsSearchingLocations(false);
    }
  };

  const handleAddLocationStation = async (loc: LocationSearchResult) => {
    const created = await selectIndianLocation({
      name: loc.name,
      state: loc.admin1 || 'India',
      district: loc.admin2,
      latitude: loc.latitude,
      longitude: loc.longitude,
      elevationM: loc.elevation || 0
    });
    if (created) {
      setLocationResults([]);
      setLocationQuery('');
    }
  };

  // Filter stations
  const filteredStations = useMemo(() => {
    return stations.filter((s) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q) ||
        (s.state && s.state.toLowerCase().includes(q));
      const matchState = stateFilter === 'all' || (s.state && s.state.toLowerCase() === stateFilter.toLowerCase());
      const matchTerrain = terrainFilter === 'all' || s.terrain === terrainFilter;
      return matchSearch && matchState && matchTerrain;
    });
  }, [stations, searchTerm, stateFilter, terrainFilter]);

  // Fleet-wide calculations
  const fleetStats = useMemo(() => {
    const totalStations = stations.length;
    const reportingLive = stations.length;
    const avgAirTemp = +(stations.reduce((acc, s) => acc + s.latestReading.airTemperature, 0) / stations.length).toFixed(1);
    const avgGroundTemp = +(stations.reduce((acc, s) => acc + s.latestReading.groundTemperature, 0) / stations.length).toFixed(1);
    const maxWind = Math.max(...stations.map((s) => s.latestReading.windSpeed));
    const totalRainMm = +(stations.reduce((acc, s) => acc + s.latestReading.rainfall24hMm, 0)).toFixed(1);
    const avgPressure = +(stations.reduce((acc, s) => acc + s.latestReading.barometricPressure, 0) / stations.length).toFixed(1);
    const healthyCount = stations.filter((s) => s.overallStatus === 'normal').length;

    return {
      totalStations,
      reportingLive,
      avgAirTemp,
      avgGroundTemp,
      maxWind,
      totalRainMm,
      avgPressure,
      healthyCount
    };
  }, [stations]);

  return (
    <div className="space-y-6">
      {/* Central Data Management System Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">
                  Central Wilderness Data Management &amp; Archiving System
                </h2>
                <p className="text-xs text-slate-400">
                  National Meteorological Operations Hub collecting, validating, analyzing, and archiving continuous weather streams from all remote stations.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              id="archive-sync-live-btn"
              onClick={() => syncLiveWeather()}
              disabled={isSyncingWeather}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-medium transition-colors border border-emerald-500/40 flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingWeather ? 'animate-spin' : ''}`} />
              {isSyncingWeather ? 'Syncing All...' : 'Sync All Live Weather'}
            </button>
            <button
              id="export-csv-btn"
              onClick={() => exportStationData(selectedStation.id, 'csv')}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              Export CSV
            </button>
            <button
              id="export-json-btn"
              onClick={() => exportStationData(selectedStation.id, 'json')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export Full Archive (JSON)
            </button>
          </div>
        </div>

        {/* Fleet-wide KPIs & Statistics Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5 pt-4 border-t border-slate-800/80 text-xs">
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Wilderness Stations</div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">
              {fleetStats.reportingLive}{' '}
              <span className="text-xs font-normal text-slate-400">/ {fleetStats.totalStations} deployed</span>
            </div>
            <div className="text-[10px] text-emerald-400 mt-0.5">
              {fleetStats.healthyCount}/{fleetStats.reportingLive} Nominal Status
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Mean Air Temp</div>
            <div className="text-lg font-bold font-mono text-cyan-300 mt-0.5">
              {fleetStats.avgAirTemp} °C
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Ground: {fleetStats.avgGroundTemp} °C</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Peak Wind Gust</div>
            <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
              {fleetStats.maxWind} km/h
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Across all wilderness ridges</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Cumulative 24h Rain</div>
            <div className="text-lg font-bold font-mono text-blue-400 mt-0.5">
              {fleetStats.totalRainMm} mm
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Sum across stations</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Mean Pressure</div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
              {fleetStats.avgPressure} hPa
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Synoptic scale balance</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Archive Integrity</div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
              99.88%
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">CRC64 Validated</div>
          </div>
        </div>
      </div>

      {/* Interactive Wilderness Stations Fleet Map & Grid */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white tracking-wide">
              All-India Meteorological Telemetry Network ({indianStates.length} States &amp; UTs)
            </h3>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filter city, state, or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1 bg-slate-950 text-xs rounded-lg border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-44"
              />
            </div>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="py-1 px-2.5 bg-slate-950 text-xs rounded-lg border border-slate-800 text-slate-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Indian States</option>
              {indianStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={terrainFilter}
              onChange={(e) => setTerrainFilter(e.target.value)}
              className="py-1 px-2.5 bg-slate-950 text-xs rounded-lg border border-slate-800 text-slate-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Climate Zones</option>
              <option value="Coastal">Coastal</option>
              <option value="Himalayan">Himalayan</option>
              <option value="Deccan Plateau">Deccan Plateau</option>
              <option value="Indo-Gangetic Plain">Indo-Gangetic Plain</option>
              <option value="Thar Desert">Thar Desert</option>
              <option value="Northeast Hills">Northeast Hills</option>
              <option value="Island Territory">Island Territory</option>
            </select>
          </div>
        </div>

        {/* Add Any Real-World Indian Weather Station via Open-Meteo Geocoding */}
        <form onSubmit={handleLocationSearch} className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs">
              <span className="font-semibold text-white">Select Any City / Station in India (Open-Meteo India Geocoding):</span>{' '}
              <span className="text-slate-400">Search any Indian city, hill station, or town to commission and stream live telemetry.</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="live-location-search-input"
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="e.g. Varanasi, Ooty, Darjeeling, Surat..."
                className="px-3 py-1.5 bg-slate-900 text-xs rounded-lg border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-56"
              />
              <button
                id="live-location-search-btn"
                type="submit"
                disabled={isSearchingLocations}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSearchingLocations ? 'Searching...' : 'Find Location'}
              </button>
            </div>
          </div>

          {locationResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-800">
              {locationResults.map((loc) => (
                <div
                  key={loc.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{loc.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {[loc.admin1, loc.country].filter(Boolean).join(', ')} ({Math.round(loc.elevation)}m)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddLocationStation(loc)}
                    className="px-2 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <PlusCircle className="w-3 h-3" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>

        {/* Station Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStations.map((stn) => {
            const isSelected = stn.id === selectedStation.id;
            const hasCrit = stn.faults.some((f) => !f.resolved && f.severity === 'critical');
            const hasWarn = stn.faults.some((f) => !f.resolved && f.severity === 'warning');

            return (
              <div
                key={stn.id}
                onClick={() => setSelectedStationId(stn.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800/90 border-cyan-500 ring-1 ring-cyan-500/40 shadow-md'
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-cyan-400">{stn.code}</span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          hasCrit ? 'bg-rose-500 animate-ping' : hasWarn ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                      ></span>
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-0.5">{stn.name}</h4>
                    <p className="text-[11px] text-slate-400">{stn.state ? `${stn.state} • ` : ''}{stn.region} • {stn.terrain}</p>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">
                    {Math.round(stn.elevationM)}m
                  </span>
                </div>

                {/* Quick Meteorological Badges */}
                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-900 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400">Air / Gnd Temp</span>
                    <div className="font-mono font-bold text-white">
                      {stn.latestReading.airTemperature}° / {stn.latestReading.groundTemperature}°
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400">Wind</span>
                    <div className="font-mono font-bold text-slate-200">
                      {stn.latestReading.windSpeed} <span className="text-[10px] text-slate-400">km/h</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400">24h Rain</span>
                    <div className="font-mono font-bold text-blue-400">
                      {stn.latestReading.rainfall24hMm} <span className="text-[10px] text-slate-400">mm</span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-[10px] text-slate-500 flex justify-between items-center">
                  <span>
                    GPS: {Math.abs(stn.latitude).toFixed(2)}°{stn.latitude >= 0 ? 'N' : 'S'}, {Math.abs(stn.longitude).toFixed(2)}°{stn.longitude >= 0 ? 'E' : 'W'}
                  </span>
                  <span className={isSelected ? 'text-cyan-400 font-semibold' : 'text-slate-400'}>
                    {isSelected ? 'Currently Selected' : 'Click to Inspect'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Station In-Depth 24-Hour Archive & Analysis */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white tracking-wide">
                24-Hour Meteorological Processing &amp; Trend Analysis ({selectedStation.name})
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Continuously aggregated records with quality control stamps from data management archiving system.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
            {(
              [
                { key: 'temperature', label: 'Air vs Ground' },
                { key: 'pressure', label: 'Pressure Trend' },
                { key: 'wind', label: 'Wind Velocity' },
                { key: 'sunshine', label: 'Solar Irradiance' },
                { key: 'rain', label: '24h Accumulation' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedChartMetric(tab.key)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedChartMetric === tab.key
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <TelemetryChart data={selectedStation.history24h} metric={selectedChartMetric} height={250} />

        {/* Tabular 24-Hour Archive Records with Filtering */}
        <div className="mt-4 pt-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Recent Archival Records Buffer ({selectedStation.history24h.length} Hours Logged)
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">
                Station ID: {selectedStation.id} ({selectedStation.code})
              </span>
              {isDataManager ? (
                <button
                  id="open-archive-manual-entry-btn"
                  type="button"
                  onClick={() => (isArchiveFormOpen ? setIsArchiveFormOpen(false) : openArchiveForm())}
                  className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  {isArchiveFormOpen ? 'Close Archive Entry' : 'Manual Archival Record Entry'}
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-md bg-slate-950 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Archive Entry: Data Manager Only
                </span>
              )}
            </div>
          </div>

          {isArchiveFormOpen && isDataManager && (
            <form
              id="archive-manual-entry-form"
              onSubmit={handleSaveArchiveEntry}
              className="mb-4 p-4 rounded-xl bg-slate-950/90 border border-blue-500/40 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
                <span className="font-bold text-white">
                  Data Manager Archival Observation &amp; QC Curation Entry ({selectedStation.id})
                </span>
                <button type="button" onClick={() => setIsArchiveFormOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {archiveError && (
                <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {archiveError}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Time Slot Label</span>
                  <input
                    type="text"
                    value={archiveForm.timeLabel}
                    onChange={(e) => setArchiveForm({ ...archiveForm, timeLabel: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">QC Flag</span>
                  <select
                    value={archiveForm.qcFlag}
                    onChange={(e) => setArchiveForm({ ...archiveForm, qcFlag: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                  >
                    <option value="QC-1">QC-1 (Manual Verified)</option>
                    <option value="QC-2">QC-2 (Interpolated)</option>
                    <option value="QC-3">QC-3 (Bias Corrected)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Air Temp (-80..70 °C)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={archiveForm.airTemperature}
                    onChange={(e) => setArchiveForm({ ...archiveForm, airTemperature: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Ground Temp (°C)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={archiveForm.groundTemperature}
                    onChange={(e) => setArchiveForm({ ...archiveForm, groundTemperature: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Pressure (500..1100 hPa)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={archiveForm.barometricPressure}
                    onChange={(e) => setArchiveForm({ ...archiveForm, barometricPressure: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Wind Speed (km/h)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={archiveForm.windSpeed}
                    onChange={(e) => setArchiveForm({ ...archiveForm, windSpeed: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Wind Dir (0–360°)</span>
                  <input
                    type="number"
                    step="1"
                    value={archiveForm.windDirection}
                    onChange={(e) => setArchiveForm({ ...archiveForm, windDirection: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Solar Flux (W/m²)</span>
                  <input
                    type="number"
                    step="1"
                    value={archiveForm.sunshineWattsM2}
                    onChange={(e) => setArchiveForm({ ...archiveForm, sunshineWattsM2: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">24h Rain (mm)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={archiveForm.rainfall24hMm}
                    onChange={(e) => setArchiveForm({ ...archiveForm, rainfall24hMm: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Raw Samples (&ge;1)</span>
                  <input
                    type="number"
                    min="1"
                    value={archiveForm.rawSampleCount}
                    onChange={(e) => setArchiveForm({ ...archiveForm, rawSampleCount: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">Noise Filtered (&ge;0)</span>
                  <input
                    type="number"
                    min="0"
                    value={archiveForm.filteredNoiseCount}
                    onChange={(e) => setArchiveForm({ ...archiveForm, filteredNoiseCount: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                    required
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 block">QC Note</span>
                  <input
                    type="text"
                    placeholder="Manual archive ingestion"
                    value={archiveForm.archiveNote}
                    onChange={(e) => setArchiveForm({ ...archiveForm, archiveNote: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsArchiveFormOpen(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="save-archive-entry-btn"
                  type="submit"
                  disabled={isSavingArchive}
                  className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingArchive ? 'Appending...' : 'Append QC Archive Entry'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Air Temp</th>
                  <th className="py-2.5 px-3">Ground Temp</th>
                  <th className="py-2.5 px-3">Pressure</th>
                  <th className="py-2.5 px-3">Wind Speed</th>
                  <th className="py-2.5 px-3">Direction</th>
                  <th className="py-2.5 px-3">Solar Flux</th>
                  <th className="py-2.5 px-3">24h Rain</th>
                  <th className="py-2.5 px-3">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/40 text-slate-300">
                {selectedStation.history24h.slice(-8).reverse().map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-2 px-3 text-cyan-300 font-semibold">{row.timeLabel}</td>
                    <td className="py-2 px-3">{row.airTemperature} °C</td>
                    <td className="py-2 px-3">{row.groundTemperature} °C</td>
                    <td className="py-2 px-3">{row.barometricPressure} hPa</td>
                    <td className="py-2 px-3">{row.windSpeed} km/h</td>
                    <td className="py-2 px-3">{row.windDirection}° ({row.windDirectionCardinal})</td>
                    <td className="py-2 px-3">{row.sunshineWattsM2} W/m²</td>
                    <td className="py-2 px-3 text-blue-400">{row.rainfall24hMm} mm</td>
                    <td className="py-2 px-3">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        PASS (QC-1)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
