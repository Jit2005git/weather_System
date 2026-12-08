import React, { useState, useMemo } from 'react';
import { MapPin, Search, X, Globe, PlusCircle, CheckCircle2, AlertTriangle, AlertOctagon, Loader2 } from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { LocationSearchResult } from '../types/weather';

interface IndiaStationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IndiaStationPickerModal: React.FC<IndiaStationPickerModalProps> = ({ isOpen, onClose }) => {
  const {
    stations,
    indianStates,
    selectedStation,
    setSelectedStationId,
    searchWeatherLocations,
    selectIndianLocation,
    isSyncingWeather
  } = useWeatherSystem();

  const [stateFilter, setStateFilter] = useState<string>('all');
  const [terrainFilter, setTerrainFilter] = useState<string>('all');
  const [localQuery, setLocalQuery] = useState<string>('');
  const [geoResults, setGeoResults] = useState<LocationSearchResult[]>([]);
  const [isSearchingGeo, setIsSearchingGeo] = useState(false);

  const filteredStations = useMemo(() => {
    return stations.filter((s) => {
      const matchState = stateFilter === 'all' || (s.state && s.state.toLowerCase() === stateFilter.toLowerCase());
      const matchTerrain = terrainFilter === 'all' || s.terrain.toLowerCase() === terrainFilter.toLowerCase();
      const q = localQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.state && s.state.toLowerCase().includes(q)) ||
        s.region.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      return matchState && matchTerrain && matchQuery;
    });
  }, [stations, stateFilter, terrainFilter, localQuery]);

  if (!isOpen) return null;

  const handleSearchAllIndia = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (localQuery.trim().length < 2) return;
    setIsSearchingGeo(true);
    try {
      const res = await searchWeatherLocations(localQuery.trim());
      setGeoResults(res);
    } finally {
      setIsSearchingGeo(false);
    }
  };

  const handleSelectExisting = (id: string) => {
    setSelectedStationId(id);
    onClose();
  };

  const handleSelectGeoLocation = async (loc: LocationSearchResult) => {
    const selected = await selectIndianLocation({
      name: loc.name,
      state: loc.admin1 || 'India',
      district: loc.admin2,
      latitude: loc.latitude,
      longitude: loc.longitude,
      elevationM: loc.elevation || 0
    });
    if (selected) {
      setGeoResults([]);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Select Any Weather Station in India</h2>
              <p className="text-xs text-slate-400">
                Choose from {stations.length} IMD/AWS observatories across {indianStates.length} States &amp; UTs, or search any Indian city/town via Open-Meteo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-900/90">
          <form onSubmit={handleSearchAllIndia} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="india-modal-search-input"
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Type any Indian city, hill station, or observatory (e.g. Varanasi, Ooty, Surat, Darjeeling)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSearchingGeo || localQuery.trim().length < 2}
              className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {isSearchingGeo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              Search All India (Live API)
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="py-1.5 px-2.5 bg-slate-950 rounded-lg border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Indian States &amp; UTs ({indianStates.length})</option>
              {indianStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={terrainFilter}
              onChange={(e) => setTerrainFilter(e.target.value)}
              className="py-1.5 px-2.5 bg-slate-950 rounded-lg border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-500"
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

            <span className="ml-auto text-[11px] font-mono text-slate-400">
              Showing {filteredStations.length} active stations
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Open-Meteo All-India Live Search Results */}
          {geoResults.length > 0 && (
            <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Live India Locations Found ({geoResults.length}) — Click to Stream Live Weather
                </span>
                <button
                  type="button"
                  onClick={() => setGeoResults([])}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {geoResults.map((loc) => (
                  <div
                    key={loc.id}
                    className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{loc.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {[loc.admin2, loc.admin1, loc.country].filter(Boolean).join(', ')} • {Math.round(loc.elevation)}m
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSyncingWeather}
                      onClick={() => handleSelectGeoLocation(loc)}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <PlusCircle className="w-3 h-3" />
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Indian Stations Grid */}
          {filteredStations.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 space-y-2">
              <p>No pre-loaded station matched "{localQuery}".</p>
              {localQuery.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => handleSearchAllIndia()}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium cursor-pointer"
                >
                  Search "{localQuery}" across all of India via Open-Meteo
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredStations.map((stn) => {
                const isSelected = stn.id === selectedStation.id;
                const hasCrit = stn.faults.some((f) => !f.resolved && f.severity === 'critical');
                const hasWarn = stn.faults.some((f) => !f.resolved && f.severity === 'warning');

                return (
                  <button
                    key={stn.id}
                    type="button"
                    onClick={() => handleSelectExisting(stn.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-slate-800 border-cyan-500 ring-1 ring-cyan-500/50'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-600 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-400">
                          <span>{stn.code}</span>
                          {hasCrit ? (
                            <AlertOctagon className="w-3 h-3 text-rose-400" />
                          ) : hasWarn ? (
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          )}
                        </div>
                        <div className="font-bold text-xs text-white truncate mt-0.5">{stn.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {stn.state || stn.region} • {stn.terrain}
                        </div>
                      </div>
                      <span className="text-sm font-mono font-bold text-white shrink-0">
                        {stn.latestReading.airTemperature}°C
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1.5 border-t border-slate-800/80">
                      <span>Wind: {stn.latestReading.windSpeed} km/h</span>
                      <span>{Math.round(stn.elevationM)}m elev</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
