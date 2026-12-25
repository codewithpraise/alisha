'use client';

import { cn, formatClock } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import type { WindowSeverity } from '@/lib/salah-engine';

interface SalahChronometerProps {
  remainingSeconds: number;
  windowStart: Date;
  windowEnd: Date;
  nowMs: number;
  timeZone: string;
  hour12: boolean;
  severity: WindowSeverity;
  excused?: boolean;
  excusedLabel?: string;
  compact?: boolean;
  showProgress?: boolean;
  className?: string;
}

export function SalahChronometer({
  remainingSeconds,
  windowStart,
  windowEnd,
  nowMs,
  timeZone,
  hour12,
  severity,
  excused = false,
  excusedLabel = 'Hayd',
  compact = false,
  showProgress = true,
  className,
}: SalahChronometerProps) {
  const { isUr } = useI18n();
  const safeSec = Math.max(0, Math.floor(remainingSeconds));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  const startMs = windowStart.getTime();
  const endMs = windowEnd.getTime();
  const span = Math.max(1, endMs - startMs);
  const pct = excused ? 0 : Math.min(100, Math.max(0, ((nowMs - startMs) / span) * 100));

  const accentText = excused
    ? 'text-sacred'
    : severity === 'forbidden'
    ? 'text-danger'
    : severity === 'makruh' || severity === 'warning'
    ? 'text-warn'
    : severity === 'preferred'
    ? 'text-sacred'
    : 'text-brass';

  const barFill = excused
    ? 'bg-sacred'
    : severity === 'forbidden'
    ? 'bg-danger'
    : severity === 'makruh' || severity === 'warning'
    ? 'bg-warn'
    : severity === 'preferred'
    ? 'bg-sacred'
    : 'bg-brass';

  if (excused) {
    return (
      <div className={cn('min-w-0', className)}>
        <div className={cn('font-mono tabular-nums tracking-tight', compact ? 'text-2xl' : 'text-4xl', accentText)}>
          No Qaza Owed
        </div>
        <p className="mt-1.5 text-xs text-muted">
          Excused ({excusedLabel}) · Prayers paused cleanly with zero debt.
        </p>
      </div>
    );
  }

  const units = [
    { val: pad(hrs), label: isUr ? 'گھنٹے' : 'HRS', dim: hrs === 0 },
    { val: pad(mins), label: isUr ? 'منٹ' : 'MIN', dim: false },
    { val: pad(secs), label: isUr ? 'سیکنڈ' : 'SEC', dim: false },
  ];

  return (
    <div className={cn('min-w-0', className)}>
      {/* Split-unit mechanical chronometer */}
      <div
        className="inline-flex items-start gap-1.5 sm:gap-2.5"
        role="timer"
        aria-live="off"
        aria-label={`${hrs} hours ${mins} minutes ${secs} seconds remaining`}
      >
        {units.map((u, idx) => (
          <div key={u.label} className="flex items-start gap-1.5 sm:gap-2.5">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'font-mono font-normal leading-none tabular-nums tracking-[-0.03em] transition-colors',
                  compact ? 'text-[2.1rem]' : 'text-[clamp(2.55rem,5vw,3.95rem)]',
                  u.dim ? 'text-ivory/35' : idx === 2 ? accentText : 'text-ivory'
                )}
              >
                {u.val}
              </span>
              <span className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.22em] text-subtle">
                {u.label}
              </span>
            </div>
            {idx < 2 && (
              <span
                aria-hidden="true"
                className={cn(
                  'font-mono leading-none opacity-65',
                  compact ? 'pt-0.5 text-[1.6rem]' : 'pt-1 text-[clamp(1.85rem,3.6vw,2.85rem)]',
                  idx === 1 ? 'animate-pulse text-brass' : 'text-subtle'
                )}
              >
                :
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Live linear horizon progress bar */}
      {showProgress && endMs > startMs && (
        <div className={cn('max-w-md space-y-1.5', compact ? 'mt-3.5' : 'mt-5')}>
          <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-hairline/45">
            <div
              className={cn('h-full rounded-full transition-[width] duration-700 ease-linear', barFill)}
              style={{ width: `${pct.toFixed(1)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] tabular-nums text-subtle">
            <span>{formatClock(windowStart, timeZone, hour12)}</span>
            <span className={cn('font-medium', accentText)}>
              {isUr ? `${Math.round(pct)}% گزر گیا` : `${Math.round(pct)}% elapsed`}
            </span>
            <span>{formatClock(windowEnd, timeZone, hour12)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
