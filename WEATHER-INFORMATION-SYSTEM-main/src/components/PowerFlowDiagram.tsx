import React from 'react';
import { Sun, Wind, BatteryCharging, Zap, ShieldAlert, ThermometerSnowflake, Power, AlertTriangle } from 'lucide-react';
import { WeatherStation } from '../types/weather';
import { useWeatherSystem } from '../context/WeatherSystemContext';

interface PowerFlowProps {
  station: WeatherStation;
}

export const PowerFlowDiagram: React.FC<PowerFlowProps> = ({ station }) => {
  const { manualTurbineBrakeToggle, toggleHeatingElements } = useWeatherSystem();
  const { power, latestReading } = station;

  const isBraked = power.windTurbineState === 'feathered_high_wind' || power.windTurbineState === 'manual_shutdown';
  const isHighWind = latestReading.windSpeed >= power.highWindCutoffThresholdKmh;
  const isNetCharging = power.netPowerWatts > 0;

  // Battery bar color
  let batteryColor = 'bg-emerald-500';
  if (power.batteryLevel < 30) batteryColor = 'bg-rose-500';
  else if (power.batteryLevel < 60) batteryColor = 'bg-amber-500';

  return (
    <div className="bg-slate-900/60 rounded-xl p-5 border border-slate-800 flex flex-col gap-4 text-slate-100">
      {/* Header and Safety Cutoff Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Wilderness Autonomous Power System</h3>
            <p className="text-xs text-slate-400">Microgrid Controller & High-Wind Turbine Protection Loop</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isHighWind && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" /> High Wind Hazard ({latestReading.windSpeed} km/h &gt; {power.highWindCutoffThresholdKmh} km/h)
            </span>
          )}
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium border ${
              isNetCharging
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
          >
            Net: {power.netPowerWatts > 0 ? `+${power.netPowerWatts}` : power.netPowerWatts} W (
            {isNetCharging ? 'Charging' : 'Discharging'})
          </span>
        </div>
      </div>

      {/* Grid of Power Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Source 1: Solar Photovoltaic Array */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Sun className="w-4 h-4 text-amber-400" /> Bifacial Solar Array
            </span>
            <span className="text-[10px] uppercase font-mono text-emerald-400">Active</span>
          </div>

          <div className="flex items-baseline gap-1 my-1">
            <span className="text-2xl font-bold font-mono text-white">{power.solarInputWatts}</span>
            <span className="text-xs text-slate-400">Watts</span>
          </div>

          <div className="text-[11px] text-slate-400 mt-2 flex justify-between items-center border-t border-slate-900 pt-1.5">
            <span>Irradiance: {latestReading.sunshineWattsM2} W/m²</span>
            <span>Eff: 21.4%</span>
          </div>
        </div>

        {/* Source 2: Wind Turbine Generator (With High Wind Brake Feature) */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            isBraked
              ? 'bg-rose-950/20 border-rose-800/60'
              : 'bg-slate-950/60 border-slate-800'
          } flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Wind className={`w-4 h-4 ${isBraked ? 'text-rose-400' : 'text-cyan-400'}`} /> Wind Turbine
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold uppercase ${
                power.windTurbineState === 'feathered_high_wind'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : power.windTurbineState === 'manual_shutdown'
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {power.windTurbineState === 'feathered_high_wind'
                ? 'High-Wind Feathered'
                : power.windTurbineState === 'manual_shutdown'
                ? 'Manual Brake'
                : 'Generating'}
            </span>
          </div>

          <div className="flex items-baseline gap-2 my-1">
            <span className="text-2xl font-bold font-mono text-white">{power.windTurbineWatts}</span>
            <span className="text-xs text-slate-400">Watts ({power.windTurbineRpm} RPM)</span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-900 pt-2 mt-1">
            <span className="text-[11px] text-slate-400">
              Wind: {latestReading.windSpeed} km/h (Cutoff: {power.highWindCutoffThresholdKmh})
            </span>
            <button
              id="toggle-turbine-brake-btn"
              onClick={() => manualTurbineBrakeToggle(station.id)}
              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 flex items-center gap-1 cursor-pointer"
              title="Manually toggle aerodynamic brake"
            >
              <Power className="w-3 h-3" />
              {isBraked ? 'Disengage Brake' : 'Emergency Brake'}
            </button>
          </div>
        </div>

        {/* Battery Bank: Storage & Voltage */}
        <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <BatteryCharging className="w-4 h-4 text-emerald-400" /> Arctic LiFePO4 Bank
            </span>
            <span className="text-xs font-mono font-semibold text-slate-200">{power.batteryVoltage} V</span>
          </div>

          {/* Battery gauge bar */}
          <div className="space-y-1.5 my-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">State of Charge (SoC)</span>
              <span className="font-bold text-white">{power.batteryLevel}%</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div
                className={`h-full rounded-full transition-all duration-500 ${batteryColor}`}
                style={{ width: `${power.batteryLevel}%` }}
              ></div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 mt-2 flex justify-between items-center border-t border-slate-900 pt-1.5">
            <span>Capacity: {power.batteryCapacityAh} Ah</span>
            <span className={isNetCharging ? 'text-emerald-400' : 'text-amber-400'}>
              {isNetCharging ? 'Optimal Charge' : 'Supporting Load'}
            </span>
          </div>
        </div>
      </div>

      {/* Station Loads & Anti-Icing Heating Management */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
            <span>Station Core Avionics & Sampling: <strong>{power.totalConsumptionWatts - (power.heatingElementsActive ? 60 : 0)} W</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <ThermometerSnowflake className={`w-4 h-4 ${power.heatingElementsActive ? 'text-amber-400' : 'text-slate-500'}`} />
            <span className="text-slate-300">
              De-icing Heating Elements:{' '}
              <strong className={power.heatingElementsActive ? 'text-amber-400' : 'text-slate-500'}>
                {power.heatingElementsActive ? 'ON (60 W)' : 'OFF (Standby)'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="toggle-deicing-heaters-btn"
            onClick={() => toggleHeatingElements(station.id)}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer border ${
              power.heatingElementsActive
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {power.heatingElementsActive ? 'Deactivate Heaters' : 'Activate Anti-Ice Heaters'}
          </button>
        </div>
      </div>
    </div>
  );
};
