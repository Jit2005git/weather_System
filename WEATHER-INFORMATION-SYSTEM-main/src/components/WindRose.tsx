import React from 'react';

interface WindRoseProps {
  degrees: number;
  speedKmh: number;
  cardinal: string;
}

export const WindRose: React.FC<WindRoseProps> = ({ degrees, speedKmh, cardinal }) => {
  // Beaufort scale calculation
  let beaufort = 'Calm';
  if (speedKmh > 118) beaufort = 'Hurricane';
  else if (speedKmh > 88) beaufort = 'Storm / Violent Gale';
  else if (speedKmh > 75) beaufort = 'Strong Gale (Safety Cutoff)';
  else if (speedKmh > 61) beaufort = 'Near Gale';
  else if (speedKmh > 49) beaufort = 'Moderate Gale';
  else if (speedKmh > 38) beaufort = 'Strong Breeze';
  else if (speedKmh > 28) beaufort = 'Fresh Breeze';
  else if (speedKmh > 19) beaufort = 'Moderate Breeze';
  else if (speedKmh > 11) beaufort = 'Gentle Breeze';
  else if (speedKmh > 5) beaufort = 'Light Breeze';
  else if (speedKmh > 1) beaufort = 'Light Air';

  const isHazard = speedKmh >= 75;

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-900/40 rounded-xl border border-slate-800 text-slate-100">
      <div className="relative w-36 h-36 flex items-center justify-center">
        {/* Outer compass ring */}
        <div className="absolute inset-0 rounded-full border border-slate-700/80"></div>
        <div className="absolute inset-2 rounded-full border border-dashed border-slate-800"></div>

        {/* Cardinal tick labels */}
        <span className="absolute top-1 text-[11px] font-bold tracking-wider text-rose-400">N</span>
        <span className="absolute right-1 text-[11px] font-semibold text-slate-400">E</span>
        <span className="absolute bottom-1 text-[11px] font-semibold text-slate-400">S</span>
        <span className="absolute left-1 text-[11px] font-semibold text-slate-400">W</span>

        {/* Diagonal ticks */}
        <span className="absolute top-4 right-4 text-[9px] text-slate-600">NE</span>
        <span className="absolute bottom-4 right-4 text-[9px] text-slate-600">SE</span>
        <span className="absolute bottom-4 left-4 text-[9px] text-slate-600">SW</span>
        <span className="absolute top-4 left-4 text-[9px] text-slate-600">NW</span>

        {/* Rotating arrow pointer */}
        <div
          className="absolute w-full h-full flex items-center justify-center transition-transform duration-700 ease-out"
          style={{ transform: `rotate(${degrees}deg)` }}
        >
          <div className="flex flex-col items-center h-28 justify-between">
            {/* Arrowhead pointing to direction wind is blowing from */}
            <div className={`w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[18px] ${
              isHazard ? 'border-b-amber-500 animate-pulse' : 'border-b-cyan-400'
            }`}></div>
            <div className="w-0.5 h-12 bg-gradient-to-b from-cyan-400/80 to-transparent"></div>
            <div className="w-2 h-2 rounded-full bg-slate-500"></div>
          </div>
        </div>

        {/* Center hub */}
        <div className="relative z-10 flex flex-col items-center justify-center w-14 h-14 rounded-full bg-slate-950 border border-slate-700 shadow-md">
          <span className="text-xs font-bold text-white leading-none">{degrees}°</span>
          <span className="text-[10px] text-cyan-400 font-semibold uppercase">{cardinal}</span>
        </div>
      </div>

      <div className="mt-3 text-center">
        <div className="flex items-baseline justify-center gap-1">
          <span className={`text-2xl font-bold font-mono ${isHazard ? 'text-rose-400' : 'text-white'}`}>
            {speedKmh}
          </span>
          <span className="text-xs text-slate-400">km/h</span>
        </div>
        <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 mt-0.5">
          <span className={`w-2 h-2 rounded-full ${isHazard ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`}></span>
          <span>{beaufort}</span>
        </div>
      </div>
    </div>
  );
};
