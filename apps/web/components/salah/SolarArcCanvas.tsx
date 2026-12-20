'use client';

import type { ActiveSalahState } from '@/lib/salah-engine';
import { formatClock } from '@/lib/utils';

export function SolarArcCanvas({
  salahState,
  timeZone,
  hour12 = true,
  compact = false,
}: {
  salahState: ActiveSalahState;
  timeZone?: string;
  hour12?: boolean;
  compact?: boolean;
}) {
  const { schedule, sunProgress, severity } = salahState;
  const width = 420;
  const height = compact ? 150 : 196;
  const cx = width / 2;
  const cy = compact ? 124 : 158;
  const r = compact ? 102 : 132;

  const pointOnArc = (progress: number, radius = r) => {
    const p = Math.max(0, Math.min(1, progress));
    const angle = Math.PI - p * Math.PI; // 0 => left (sunrise), 0.5 => top (noon), 1 => right (sunset)
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy - Math.sin(angle) * radius,
    };
  };

  const dayMs = Math.max(1, schedule.maghrib.getTime() - schedule.sunrise.getTime());
  const toProg = (d: Date) => (d.getTime() - schedule.sunrise.getTime()) / dayMs;

  const tuluEndP = toProg(schedule.ishraqEnd);
  const zawalStartP = toProg(schedule.zawalStart);
  const zawalEndP = toProg(schedule.dhuhr);
  const isfirarStartP = toProg(schedule.isfirarStart);
  const asrP = toProg(schedule.asr);

  const arcSegment = (startP: number, endP: number, radius = r) => {
    const a = pointOnArc(startP, radius);
    const b = pointOnArc(endP, radius);
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${radius} ${radius} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  };

  const sunPt = sunProgress >= 0 ? pointOnArc(sunProgress, r) : null;
  const orbColor =
    severity === 'forbidden'
      ? 'rgb(var(--danger-rgb))'
      : severity === 'makruh' || severity === 'warning'
      ? 'rgb(var(--warn-rgb))'
      : severity === 'preferred'
      ? 'rgb(var(--sacred-rgb))'
      : 'rgb(var(--accent-rgb))';

  // Degree tick marks around the brass astrolabe arc
  const ticks = Array.from({ length: 25 }, (_, i) => i / 24);

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Solar arc showing daylight path, sunrise, solar noon, Asr, sunset, and forbidden prayer transitions"
      >
        <defs>
          <linearGradient id="alisha-arc-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={orbColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={orbColor} stopOpacity="0.01" />
          </linearGradient>
          <filter id="alisha-orb-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle dome fill */}
        <path
          d={`${arcSegment(0, 1)} L ${cx + r} ${cy} L ${cx - r} ${cy} Z`}
          fill="url(#alisha-arc-fill)"
        />

        {/* Inner astrolabe latitude ring */}
        <path
          d={arcSegment(0, 1, r - 18)}
          fill="none"
          stroke="rgb(var(--border-rgb))"
          strokeOpacity="0.38"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Graduated degree ticks */}
        {ticks.map((tp, i) => {
          const outer = pointOnArc(tp, r + (i % 6 === 0 ? 7 : 4));
          const inner = pointOnArc(tp, r - 1);
          return (
            <line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="rgb(var(--border-rgb))"
              strokeOpacity={i % 6 === 0 ? 0.85 : 0.35}
              strokeWidth={i % 6 === 0 ? 1.4 : 0.8}
            />
          );
        })}

        {/* Main baseline arc */}
        <path
          d={arcSegment(0, 1)}
          fill="none"
          stroke="rgb(var(--border-rgb))"
          strokeOpacity="0.6"
          strokeWidth="2"
        />

        {/* Elapsed daylight progress arc */}
        {sunProgress > 0 && (
          <path
            d={arcSegment(0, sunProgress)}
            fill="none"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {/* 3 Forbidden / Makruh Hanafi transition zones highlighted directly on the arc */}
        <path
          d={arcSegment(0, Math.min(0.14, Math.max(0.02, tuluEndP)))}
          fill="none"
          stroke="rgb(var(--danger-rgb))"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d={arcSegment(Math.max(0.45, zawalStartP), Math.min(0.55, zawalEndP))}
          fill="none"
          stroke="rgb(var(--danger-rgb))"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d={arcSegment(Math.max(0.86, isfirarStartP), 1)}
          fill="none"
          stroke="rgb(var(--warn-rgb))"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Asr marker dot — only during daylight to avoid night ambiguity */}
        {sunProgress >= 0 && asrP > 0 && asrP < 1 && (() => {
          const ap = pointOnArc(asrP, r);
          return (
            <g>
              <circle cx={ap.x} cy={ap.y} r="3.5" fill="rgb(var(--surface-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
              {!compact && (
                <text
                  x={ap.x + 12}
                  y={ap.y - 6}
                  fill="rgb(var(--muted-rgb))"
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  Asr
                </text>
              )}
            </g>
          );
        })()}

        {/* Horizon line */}
        <line
          x1={cx - r - 22}
          y1={cy}
          x2={cx + r + 22}
          y2={cy}
          stroke="rgb(var(--border-rgb))"
          strokeOpacity="0.85"
          strokeWidth="1.2"
        />

        {/* Nighttime indicator or live solar orb */}
        {sunPt ? (
          <g filter="url(#alisha-orb-glow)">
            <circle cx={sunPt.x} cy={sunPt.y} r="11" fill={orbColor} fillOpacity="0.26" />
            <circle cx={sunPt.x} cy={sunPt.y} r="5.5" fill={orbColor} stroke="rgb(var(--text-rgb))" strokeWidth="1.4" />
          </g>
        ) : (
          <g>
            {/* Subtle crescent below horizon indicating night arc */}
            <circle cx={cx} cy={cy - (compact ? 58 : 76)} r="12" fill="rgb(var(--accent-rgb))" fillOpacity="0.16" />
            <path
              d={`M ${cx + 4} ${cy - (compact ? 66 : 84)} a 9 9 0 1 0 0 16 a 7.2 7.2 0 1 1 0 -16 Z`}
              fill="rgb(var(--accent-rgb))"
            />
          </g>
        )}

        {/* Sunrise / Zenith / Sunset annotations */}
        <text
          x={cx - r}
          y={cy + 18}
          textAnchor="middle"
          fill="rgb(var(--muted-rgb))"
          fontSize="10"
          fontFamily="var(--font-mono), monospace"
        >
          {formatClock(schedule.sunrise, timeZone, hour12)}
        </text>
        <text
          x={cx - r}
          y={cy + 30}
          textAnchor="middle"
          fill="rgb(var(--subtle-rgb))"
          fontSize="9"
        >
          Sunrise
        </text>

        <text
          x={cx}
          y={cy + 18}
          textAnchor="middle"
          fill="rgb(var(--muted-rgb))"
          fontSize="10"
          fontFamily="var(--font-mono), monospace"
        >
          {formatClock(schedule.dhuhr, timeZone, hour12)}
        </text>
        <text
          x={cx}
          y={cy + 30}
          textAnchor="middle"
          fill="rgb(var(--subtle-rgb))"
          fontSize="9"
        >
          Dhuhr
        </text>

        <text
          x={cx + r}
          y={cy + 18}
          textAnchor="middle"
          fill="rgb(var(--muted-rgb))"
          fontSize="10"
          fontFamily="var(--font-mono), monospace"
        >
          {formatClock(schedule.maghrib, timeZone, hour12)}
        </text>
        <text
          x={cx + r}
          y={cy + 30}
          textAnchor="middle"
          fill="rgb(var(--subtle-rgb))"
          fontSize="9"
        >
          Sunset
        </text>
      </svg>

      {!compact && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-full bg-danger" />
            Forbidden (Tulu’ / Zawal)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-full bg-warn" />
            Isfirar (Asr Exception)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-full bg-brass" />
            Daylight Elapsed
          </span>
        </div>
      )}
    </div>
  );
}
