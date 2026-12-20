'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, MoonStar } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { getDayOccasions, getHijriParts } from '@/lib/hijri-calendar';
import { loadFastLogs, toggleFastLog } from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn, getDateKey } from '@/lib/utils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPage() {
  const { mounted, now, settings, updateSettings } = useApp();
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [fastLogs, setFastLogs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!mounted) return;
    setFastLogs(loadFastLogs());
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const offset = settings.hijriOffsetDays || 0;
  const tz = settings.location.timeZone;
  const todayKey = getDateKey(now, tz);

  const monthCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { date: Date; key: string; inMonth: boolean; hijri: ReturnType<typeof getHijriParts>; occasions: ReturnType<typeof getDayOccasions> }[] = [];
    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(year, month, -i, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: false, hijri: h, occasions: getDayOccasions(d, h) });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: true, hijri: h, occasions: getDayOccasions(d, h) });
    }
    while (cells.length % 7 !== 0) {
      const d = new Date(year, month, daysInMonth + (cells.length - startDow - daysInMonth) + 1, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: false, hijri: h, occasions: getDayOccasions(d, h) });
    }
    return cells;
  }, [cursor, offset, tz]);

  const upcomingMilestones = useMemo(() => {
    const targets: { key: string; label: string; match: (h: ReturnType<typeof getHijriParts>) => boolean; note: string }[] = [
      { key: 'white', label: 'Next White Days (13th)', match: (h) => h.day === 13 && h.month !== 9, note: 'Ayyam al-Beed — 13, 14 & 15 of the lunar month.' },
      { key: 'ramadan', label: 'Ramadan Begins', match: (h) => h.month === 9 && h.day === 1, note: 'Month of fasting, Qur’an, and mercy.' },
      { key: 'eid_fitr', label: 'Eid al-Fitr', match: (h) => h.month === 10 && h.day === 1, note: '1 Shawwal — festival of breaking the fast.' },
      { key: 'arafah', label: 'Day of Arafah', match: (h) => h.month === 12 && h.day === 9, note: '9 Dhul-Hijjah — fast expiates two years.' },
      { key: 'eid_adha', label: 'Eid al-Adha', match: (h) => h.month === 12 && h.day === 10, note: '10 Dhul-Hijjah — festival of sacrifice.' },
      { key: 'ashura', label: 'Day of Ashura', match: (h) => h.month === 1 && h.day === 10, note: '10 Muharram — pair with 9th or 11th.' },
    ];
    const found: { key: string; label: string; daysAway: number; dateStr: string; note: string }[] = [];
    for (const t of targets) {
      for (let d = 0; d <= 366; d++) {
        const dt = new Date(now.getTime() + d * 86_400_000);
        const h = getHijriParts(dt, offset);
        if (t.match(h)) {
          found.push({
            key: t.key,
            label: t.label,
            daysAway: d,
            dateStr: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }).format(dt),
            note: t.note,
          });
          break;
        }
      }
    }
    return found.sort((a, b) => a.daysAway - b.daysAway);
  }, [now, offset, tz]);

  const selectedKey = getDateKey(selectedDate, tz);
  const selectedHijri = getHijriParts(selectedDate, offset);
  const selectedOccasions = getDayOccasions(selectedDate, selectedHijri);
  const isSelectedFasted = Boolean(fastLogs[selectedKey]);
  const totalFasts = Object.values(fastLogs).filter(Boolean).length;
  const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(cursor);
  const firstInMonthHijri = getHijriParts(new Date(cursor.getFullYear(), cursor.getMonth(), 15, 12), offset);

  const toggleFast = (key: string) => {
    const next = toggleFastLog(key);
    setFastLogs(next);
    toast.success(next[key] ? 'Fast logged' : 'Fast removed');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Umm al-Qura Hijri Calendar · Offline"
        title="Calendar"
        arabicWatermark="التقويم"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-sacred/45 bg-sacred/12 px-3 py-1 font-mono text-xs text-sacred">
              {mounted ? totalFasts : 0} fasts logged
            </span>
            <select
              aria-label="Hijri moonsighting offset"
              value={offset}
              onChange={(e) => updateSettings({ ...settings, hijriOffsetDays: Number(e.target.value) })}
              className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory focus:border-brass focus:outline-none"
            >
              {[-2, -1, 0, 1, 2].map((o) => (
                <option key={o} value={o}>
                  Hijri {o === 0 ? '±0d' : o > 0 ? `+${o}d` : `${o}d`}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-[1.45fr_0.95fr]">
        {/* Interactive Month Grid */}
        <CraftSurface className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-ivory">{monthLabel}</h2>
              <p className="font-mono text-xs text-brass">
                {firstInMonthHijri.monthName} {firstInMonthHijri.year} AH
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="subtle"
                size="icon"
                aria-label="Previous month"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="subtle"
                size="xs"
                onClick={() => {
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(now);
                }}
              >
                Today
              </Button>
              <Button
                variant="subtle"
                size="icon"
                aria-label="Next month"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-subtle">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {monthCells.map((cell) => {
              const isToday = cell.key === todayKey;
              const isSel = cell.key === selectedKey;
              const fasted = Boolean(fastLogs[cell.key]);
              const hasSacred = cell.occasions.some((o) => o.kind === 'sacred' || o.kind === 'obligatory');
              const hasSunnah = cell.occasions.some((o) => o.kind === 'sunnah');
              return (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDate(cell.date)}
                  className={cn(
                    'flex min-h-[54px] flex-col items-center justify-between rounded-xl border p-1.5 transition-all active:scale-95 sm:min-h-[66px] sm:p-2',
                    !cell.inMonth && 'opacity-35',
                    isSel
                      ? 'border-brass bg-brass/20 text-ivory'
                      : isToday
                      ? 'border-brass/65 bg-brass/10'
                      : 'border-hairline/45 bg-raised/30 hover:border-brass/45'
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className={cn('font-mono text-[11px] font-semibold tabular-nums', isToday ? 'text-brass' : 'text-ivory')}>
                      {cell.date.getDate()}
                    </span>
                    {fasted && <Check className="h-3 w-3 text-sacred" />}
                  </div>
                  <div className="font-mono text-[9.5px] text-muted">{cell.hijri.day}</div>
                  <div className="flex items-center gap-1">
                    {hasSacred && <span className="h-1.5 w-1.5 rounded-full bg-brass" />}
                    {hasSunnah && <span className="h-1.5 w-1.5 rounded-full bg-sacred" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 border-t border-hairline/45 pt-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brass" /> Sacred / Ramadan / Jumu’ah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sacred" /> Sunnah Fast (Mon/Thu, White Days)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3 w-3 text-sacred" /> Fast Kept
            </span>
          </div>
        </CraftSurface>

        {/* Right Stack: Selected Day Inspector + Upcoming Countdowns */}
        <div className="flex flex-col gap-5">
          <CraftSurface elevated className="p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
              <MoonStar className="h-3.5 w-3.5" /> Selected Day
            </div>
            <h3 className="mt-2 font-serif text-3xl text-ivory">{selectedHijri.formatted}</h3>
            <p className="text-xs text-muted">
              {new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(selectedDate)}
            </p>

            {selectedOccasions.length > 0 ? (
              <div className="mt-4 space-y-2">
                {selectedOccasions.map((o) => (
                  <div
                    key={o.label}
                    className={cn(
                      'rounded-xl border px-3.5 py-2.5 text-xs',
                      o.kind === 'obligatory' || o.kind === 'sacred'
                        ? 'border-brass/40 bg-brass/10'
                        : 'border-sacred/40 bg-sacred/10'
                    )}
                  >
                    <div className="font-semibold text-ivory">{o.label}</div>
                    <div className="mt-0.5 text-muted">{o.note}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted">
                No special fast or festival on this date. Voluntary fasting or Qaza fasts may be kept except on Eid and Tashriq days.
              </p>
            )}

            <div className="mt-5">
              <Button
                variant={isSelectedFasted ? 'sacred' : 'primary'}
                size="sm"
                className="w-full"
                onClick={() => toggleFast(selectedKey)}
              >
                <Check className="h-4 w-4" />
                {isSelectedFasted ? 'Fast Recorded for This Day' : 'Log Fast Kept'}
              </Button>
            </div>
          </CraftSurface>

          <CraftSurface className="p-5 sm:p-6">
            <h3 className="font-serif text-2xl text-ivory">Upcoming Milestones</h3>
            <div className="mt-3 divide-y divide-hairline/45">
              {upcomingMilestones.map((m) => (
                <div key={m.key} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ivory">{m.label}</div>
                    <div className="mt-0.5 text-[11px] text-muted">{m.dateStr} · {m.note}</div>
                  </div>
                  <span className="shrink-0 rounded-full border border-brass/35 bg-brass/10 px-2.5 py-0.5 font-mono text-[11px] text-brass">
                    {m.daysAway === 0 ? 'Today' : `${m.daysAway}d`}
                  </span>
                </div>
              ))}
            </div>
          </CraftSurface>
        </div>
      </div>
    </motion.div>
  );
}
