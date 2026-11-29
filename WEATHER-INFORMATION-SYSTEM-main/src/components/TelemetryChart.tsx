import React, { useState } from 'react';
import { WeatherReadingPoint } from '../types/weather';

interface TelemetryChartProps {
  data: WeatherReadingPoint[];
  metric: 'temperature' | 'pressure' | 'rain' | 'wind' | 'sunshine';
  height?: number;
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({ data, metric, height = 220 }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div className="p-8 text-center text-slate-500 text-sm">No telemetry records available.</div>;
  }

  const width = 640;
  const padding = { top: 25, right: 25, bottom: 35, left: 55 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  // Compute scale boundaries
  let valuesA: number[] = [];
  let valuesB: number[] = [];
  let labelA = '';
  let labelB = '';
  let colorA = '#38bdf8'; // cyan
  let colorB = '#fb923c'; // orange
  let unit = '';

  switch (metric) {
    case 'temperature':
      valuesA = data.map((d) => d.airTemperature);
      valuesB = data.map((d) => d.groundTemperature);
      labelA = 'Air Temp';
      labelB = 'Ground Temp';
      colorA = '#38bdf8';
      colorB = '#a78bfa';
      unit = '°C';
      break;
    case 'pressure':
      valuesA = data.map((d) => d.barometricPressure);
      labelA = 'Barometric Pressure';
      colorA = '#34d399';
      unit = 'hPa';
      break;
    case 'rain':
      valuesA = data.map((d) => d.rainfall24hMm);
      labelA = '24-Hour Rainfall';
      colorA = '#60a5fa';
      unit = 'mm';
      break;
    case 'wind':
      valuesA = data.map((d) => d.windSpeed);
      labelA = 'Wind Speed';
      colorA = '#f59e0b';
      unit = 'km/h';
      break;
    case 'sunshine':
      valuesA = data.map((d) => d.sunshineWattsM2);
      labelA = 'Solar Radiation';
      colorA = '#fbbf24';
      unit = 'W/m²';
      break;
  }

  const allValues = valuesB.length > 0 ? [...valuesA, ...valuesB] : valuesA;
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const spread = rawMax - rawMin || 1;
  const yMin = metric === 'rain' || metric === 'sunshine' ? 0 : Math.floor(rawMin - spread * 0.1);
  const yMax = Math.ceil(rawMax + spread * 0.1);

  const getX = (index: number) => padding.left + (index / (data.length - 1)) * innerWidth;
  const getY = (val: number) => padding.top + innerHeight - ((val - yMin) / (yMax - yMin)) * innerHeight;

  // Build SVG path
  const createPath = (values: number[]) => {
    return values
      .map((val, idx) => {
        const x = getX(idx);
        const y = getY(val);
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  };

  const pathA = createPath(valuesA);
  const pathB = valuesB.length > 0 ? createPath(valuesB) : '';

  // Area under path A
  const areaA = `${pathA} L ${getX(data.length - 1)} ${padding.top + innerHeight} L ${getX(0)} ${padding.top + innerHeight} Z`;

  // Horizontal grid lines
  const gridSteps = 4;
  const gridValues = Array.from({ length: gridSteps + 1 }, (_, i) => {
    const val = yMin + (i * (yMax - yMin)) / gridSteps;
    return {
      val: +val.toFixed(metric === 'pressure' ? 1 : 0),
      y: getY(val)
    };
  });

  const activePoint = hoverIndex !== null ? data[hoverIndex] : data[data.length - 1];
  const activeValA = hoverIndex !== null ? valuesA[hoverIndex] : valuesA[valuesA.length - 1];
  const activeValB = valuesB.length > 0 && hoverIndex !== null ? valuesB[hoverIndex] : valuesB[valuesB.length - 1];

  return (
    <div className="w-full bg-slate-900/60 rounded-xl p-4 border border-slate-800 flex flex-col">
      {/* Chart Header with Live Values and Metric Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full" style={{ backgroundColor: colorA }}></span>
            <span className="text-xs font-medium text-slate-300">{labelA}:</span>
            <span className="text-sm font-bold font-mono text-white">
              {activeValA} {unit}
            </span>
          </div>

          {valuesB.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-1 rounded-full" style={{ backgroundColor: colorB }}></span>
              <span className="text-xs font-medium text-slate-300">{labelB}:</span>
              <span className="text-sm font-bold font-mono text-slate-200">
                {activeValB} {unit}
              </span>
            </div>
          )}
        </div>

        <div className="text-[11px] font-mono text-slate-400">
          Range: {yMin} to {yMax} {unit} | Samples: {data.length}
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clientX = e.clientX - rect.left;
            const ratio = (clientX / rect.width) * width;
            const clampedX = Math.max(padding.left, Math.min(width - padding.right, ratio));
            const index = Math.round(((clampedX - padding.left) / innerWidth) * (data.length - 1));
            setHoverIndex(index);
          }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={`grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorA} stopOpacity="0.3" />
              <stop offset="100%" stopColor={colorA} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {gridValues.map((g, i) => (
            <g key={i}>
              <line
                x1={padding.left}
                y1={g.y}
                x2={width - padding.right}
                y2={g.y}
                stroke="#334155"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padding.left - 8}
                y={g.y + 4}
                textAnchor="end"
                className="text-[10px] fill-slate-500 font-mono"
              >
                {g.val}
              </text>
            </g>
          ))}

          {/* Fill Area A */}
          <path d={areaA} fill={`url(#grad-${metric})`} />

          {/* Main Line A */}
          <path d={pathA} fill="none" stroke={colorA} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Line B if dual */}
          {valuesB.length > 0 && (
            <path
              d={pathB}
              fill="none"
              stroke={colorB}
              strokeWidth="2.2"
              strokeDasharray="4 2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* X Axis Time Labels */}
          {data.map((d, i) => {
            if (i % Math.ceil(data.length / 6) === 0 || i === data.length - 1) {
              const x = getX(i);
              return (
                <text
                  key={i}
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className="text-[10px] fill-slate-500 font-mono"
                >
                  {d.timeLabel}
                </text>
              );
            }
            return null;
          })}

          {/* Hover Crosshair & Pointer Marker */}
          {hoverIndex !== null && (
            <g>
              <line
                x1={getX(hoverIndex)}
                y1={padding.top}
                x2={getX(hoverIndex)}
                y2={padding.top + innerHeight}
                stroke="#94a3b8"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getY(valuesA[hoverIndex])}
                r="4.5"
                fill={colorA}
                stroke="#0f172a"
                strokeWidth="2"
              />
              {valuesB.length > 0 && (
                <circle
                  cx={getX(hoverIndex)}
                  cy={getY(valuesB[hoverIndex])}
                  r="4.5"
                  fill={colorB}
                  stroke="#0f172a"
                  strokeWidth="2"
                />
              )}
            </g>
          )}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1 border-t border-slate-800/80 pt-2">
        <span>Time: {activePoint?.timeLabel} ({activePoint?.timestamp ? new Date(activePoint.timestamp).toLocaleDateString() : 'Historical'})</span>
        <span className="text-slate-400">Validated 24-Hour Continuous Series</span>
      </div>
    </div>
  );
};
