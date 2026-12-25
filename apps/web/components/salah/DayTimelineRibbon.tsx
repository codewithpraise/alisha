'use client';

import type { ActiveSalahState } from '@/lib/salah-engine';
import { useI18n } from '@/lib/i18n';
import { formatClock } from '@/lib/utils';

export function DayTimelineRibbon({
  salahState,
  now,
  timeZone,
  hour12 = true,
}: {
  salahState: ActiveSalahState;
  now: Date;
  timeZone?: string;
  hour12?: boolean;
}) {
  const { isUr } = useI18n();
  const s = salahState.schedule;
  const startMs = s.fajr.getTime();
  const endMs = s.nextFajr.getTime();
  const span = Math.max(1, endMs - startMs);

  // Compute percentage along the Fajr -> Next Fajr Islamic day cycle (wrap if before today's Fajr)
  let currentMs = now.getTime();
  if (currentMs < startMs) {
    currentMs = s.nextFajr.getTime() - (startMs - currentMs);
  }
  const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getTime() - startMs) / span) * 100));
  const nowPct = Math.max(0, Math.min(100, ((currentMs - startMs) / span) * 100));

  const segments = [
    { label: 'Fajr', from: pct(s.fajr), to: pct(s.sunrise), cls: 'bg-sacred/55' },
    { label: 'Tulu’', from: pct(s.sunrise), to: pct(s.ishraqEnd), cls: 'bg-danger/75' },
    { label: 'Duha', from: pct(s.ishraqEnd), to: pct(s.zawalStart), cls: 'bg-brass/35' },
    { label: 'Zawal', from: pct(s.zawalStart), to: pct(s.dhuhr), cls: 'bg-danger/75' },
    { label: 'Dhuhr', from: pct(s.dhuhr), to: pct(s.asr), cls: 'bg-brass/55' },
    { label: 'Asr', from: pct(s.asr), to: pct(s.isfirarStart), cls: 'bg-brass/40' },
    { label: 'Isfirar', from: pct(s.isfirarStart), to: pct(s.maghrib), cls: 'bg-warn/80' },
    { label: 'Maghrib', from: pct(s.maghrib), to: pct(s.isha), cls: 'bg-warn/45' },
    { label: 'Isha', from: pct(s.isha), to: pct(s.islamicMidnight), cls: 'bg-subtle/40' },
    { label: 'Late', from: pct(s.islamicMidnight), to: pct(s.lastThirdStart), cls: 'bg-border/60' },
    { label: 'Tahajjud', from: pct(s.lastThirdStart), to: 100, cls: 'bg-sacred/35' },
  ];

  const ticks = [
    { label: isUr ? 'فجر' : 'Fajr', p: 0, t: formatClock(s.fajr, timeZone, hour12) },
    { label: isUr ? 'ظہر' : 'Dhuhr', p: pct(s.dhuhr), t: formatClock(s.dhuhr, timeZone, hour12) },
    { label: isUr ? 'عصر' : 'Asr', p: pct(s.asr), t: formatClock(s.asr, timeZone, hour12) },
    { label: isUr ? 'مغرب' : 'Maghrib', p: pct(s.maghrib), t: formatClock(s.maghrib, timeZone, hour12) },
    { label: isUr ? 'عشاء' : 'Isha', p: pct(s.isha), t: formatClock(s.isha, timeZone, hour12) },
    { label: isUr ? 'تہائی رات' : '1/3 Night', p: pct(s.lastThirdStart), t: formatClock(s.lastThirdStart, timeZone, hour12) },
  ];

  return (
    <div className="w-full min-w-0 select-none">
      <div className="relative h-7 w-full">
        {/* Hairline timeline bar */}
        <div className="absolute inset-x-0 top-3 h-2.5 overflow-hidden rounded-full border border-hairline/70 bg-deep/70">
          {segments.map((seg) => (
            <span
              key={seg.label}
              title={seg.label}
              className={`absolute top-0 h-full ${seg.cls}`}
              style={{ left: `${seg.from}%`, width: `${Math.max(0.8, seg.to - seg.from)}%` }}
            />
          ))}
        </div>

        {/* Live glowing brass needle */}
        <div
          className="absolute top-0.5 z-10 flex -translate-x-1/2 flex-col items-center transition-[left] duration-1000"
          style={{ left: `${nowPct}%` }}
        >
          <span className="h-2.5 w-2.5 rounded-full border border-deep bg-ivory shadow-[0_0_12px_rgb(var(--accent-rgb))]" />
          <span className="h-4 w-[1.5px] bg-ivory/90" />
        </div>
      </div>

      {/* Labels — crisp & non-overlapping on mobile and desktop */}
      <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1.5 text-[10px] sm:grid-cols-6">
        {ticks.map((tk) => (
          <div key={tk.label} className="min-w-0">
            <div className="break-words font-medium uppercase leading-tight tracking-wider text-subtle">
              {tk.label}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-muted">{tk.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
