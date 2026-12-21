'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/lib/app-context';
import {
  loadDhikrHistory,
  loadDuaBookmarks,
  loadFastLogs,
  loadFocusMinutes,
  loadHadithBookmarks,
  loadMuhasabah,
  loadNamesCounts,
  loadPrayerLogs,
  loadQazaUmri,
  loadQuranActivity,
  loadQuranBookmarks,
  loadSakinahSessions,
  loadTasks,
  OBLIGATORY_KEYS,
} from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, getDateKey } from '@/lib/utils';

type RangeKey = 7 | 30 | 365;
type HeatmapMetric = 'quran' | 'dhikr' | 'salah';

interface DayRow {
  key: string;
  shortLabel: string;
  monthKey: string;
  monthLabel: string;
  prayers: number;
  dhikr: number;
  quranAyahs: number;
  quranMinutes: number;
  surahs: number[];
  focus: number;
}

function computeStreak(days: DayRow[], activeFn: (d: DayRow) => boolean): { current: number; best: number } {
  let best = 0;
  let running = 0;
  for (const d of days) {
    if (activeFn(d)) {
      running++;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (activeFn(days[i])) current++;
    else if (i < days.length - 1) break; // Allow today still in progress
  }
  return { current, best };
}

export default function ProgressPage() {
  const { mounted, now, settings, qazaLedger } = useApp();
  const [range, setRange] = useState<RangeKey>(365);
  const [heatMetric, setHeatMetric] = useState<HeatmapMetric>('quran');
  const [chartMetric, setChartMetric] = useState<HeatmapMetric>('quran');
  const [inspectedDay, setInspectedDay] = useState<DayRow | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick((v) => v + 1);
    window.addEventListener('alisha:salah-changed', refresh);
    window.addEventListener('alisha:dhikr-changed', refresh);
    window.addEventListener('alisha:quran-changed', refresh);
    window.addEventListener('alisha:tasks-changed', refresh);
    return () => {
      window.removeEventListener('alisha:salah-changed', refresh);
      window.removeEventListener('alisha:dhikr-changed', refresh);
      window.removeEventListener('alisha:quran-changed', refresh);
      window.removeEventListener('alisha:tasks-changed', refresh);
    };
  }, []);

  const stats = useMemo(() => {
    void tick;
    if (!mounted) return null;
    const tz = settings.location.timeZone;
    const prayerLogs = loadPrayerLogs();
    const dhikrHist = loadDhikrHistory();
    const quranMap = loadQuranActivity();
    const focusMap = loadFocusMinutes();
    const tasks = loadTasks();
    const muhasabah = loadMuhasabah();
    const sakinah = loadSakinahSessions();
    const savedVerses = loadQuranBookmarks().length;
    const savedDuas = loadDuaBookmarks().length;
    const savedHadiths = loadHadithBookmarks().length;

    const all365: DayRow[] = [];
    const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: tz });
    const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: tz });
    const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: tz });

    for (let i = 364; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const key = getDateKey(d, tz);
      const pLog = prayerLogs[key];
      const pCount = pLog ? Object.values(pLog.prayed).filter(Boolean).length : 0;
      const dCount = dhikrHist[key]
        ? Object.values(dhikrHist[key].counts).reduce((a, b) => a + b, 0)
        : 0;
      const qRec = quranMap[key];
      const qAyahs = qRec?.ayahs || 0;
      const qMins = qRec ? Math.round(qRec.seconds / 60) : 0;
      const fCount = focusMap[key] || 0;

      all365.push({
        key,
        shortLabel: range === 7 ? weekdayFmt.format(d) : dayFmt.format(d),
        monthKey: key.slice(0, 7),
        monthLabel: monthFmt.format(d),
        prayers: pCount,
        dhikr: dCount,
        quranAyahs: qAyahs,
        quranMinutes: qMins,
        surahs: qRec?.surahs || [],
        focus: fCount,
      });
    }

    const slice = all365.slice(-range);
    const totalPrayers = slice.reduce((a, d) => a + d.prayers, 0);
    const totalDhikr = slice.reduce((a, d) => a + d.dhikr, 0);
    const totalQuranAyahs = slice.reduce((a, d) => a + d.quranAyahs, 0);
    const totalQuranMinutes = slice.reduce((a, d) => a + d.quranMinutes, 0);
    const uniqueSurahsSet = new Set<number>();
    slice.forEach((d) => d.surahs.forEach((s) => uniqueSurahsSet.add(s)));
    const totalFocus = slice.reduce((a, d) => a + d.focus, 0);

    const activeQuranDays = slice.filter((d) => d.quranAyahs > 0).length;
    const activeDhikrDays = slice.filter((d) => d.dhikr > 0).length;
    const activeSalahDays = slice.filter((d) => d.prayers > 0).length;
    const bestDhikrDay = slice.reduce((m, d) => Math.max(m, d.dhikr), 0);

    const quranStreak = computeStreak(all365, (d) => d.quranAyahs > 0);
    const dhikrStreak = computeStreak(all365, (d) => d.dhikr > 0);
    const salahStreak = computeStreak(all365, (d) => d.prayers >= 5);

    // 12-month aggregation for Year chart
    const monthBuckets = new Map<string, { label: string; quran: number; dhikr: number; salah: number }>();
    for (const d of all365) {
      const existing = monthBuckets.get(d.monthKey) || { label: d.monthLabel, quran: 0, dhikr: 0, salah: 0 };
      existing.quran += d.quranAyahs;
      existing.dhikr += d.dhikr;
      existing.salah += d.prayers;
      monthBuckets.set(d.monthKey, existing);
    }

    const qazaPending = qazaLedger.filter((q) => !q.completedAt).length;
    const qazaCompleted = qazaLedger.filter((q) => Boolean(q.completedAt)).length;
    const umri = loadQazaUmri();
    const umriRemaining = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.remaining[k] || 0), 0);
    const umriCompleted = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.completed[k] || 0), 0);
    const fastsKept = Object.values(loadFastLogs()).filter(Boolean).length;
    const namesTotal = Object.values(loadNamesCounts()).reduce((a, b) => a + b, 0);
    const completedTasks = tasks.filter((t) => t.completed).length;

    return {
      all365,
      slice,
      monthlyData: Array.from(monthBuckets.values()),
      totalPrayers,
      totalDhikr,
      totalQuranAyahs,
      totalQuranMinutes,
      uniqueSurahsCount: uniqueSurahsSet.size,
      totalFocus,
      activeQuranDays,
      activeDhikrDays,
      activeSalahDays,
      bestDhikrDay,
      quranStreak,
      dhikrStreak,
      salahStreak,
      qazaPending,
      qazaCompleted,
      umriRemaining,
      umriCompleted,
      fastsKept,
      namesTotal,
      completedTasks,
      totalTasks: tasks.length,
      muhasabahCount: muhasabah.length,
      sakinahCount: sakinah.length,
      bookmarks: savedVerses + savedDuas + savedHadiths,
    };
  }, [mounted, now, qazaLedger, range, settings.location.timeZone, tick]);

  if (!stats) {
    return <div className="py-16 text-center text-sm text-muted">Loading your analytics…</div>;
  }

  const chartData =
    range === 365
      ? stats.monthlyData
      : stats.slice.map((d) => ({
          label: d.shortLabel,
          quran: d.quranAyahs,
          dhikr: d.dhikr,
          salah: d.prayers,
        }));

  const cellClass = (d: DayRow, metric: HeatmapMetric) => {
    const val = metric === 'quran' ? d.quranAyahs : metric === 'dhikr' ? d.dhikr : d.prayers;
    if (val <= 0) return 'bg-raised/60 border-hairline/40';
    if (metric === 'salah') {
      if (val <= 2) return 'bg-brass/25 border-brass/35';
      if (val <= 4) return 'bg-brass/55 border-brass/65';
      return 'bg-sacred/80 border-sacred';
    }
    if (metric === 'quran') {
      if (val <= 5) return 'bg-sacred/25 border-sacred/40';
      if (val <= 20) return 'bg-sacred/55 border-sacred/65';
      return 'bg-sacred border-sacred';
    }
    // dhikr
    if (val < 33) return 'bg-brass/25 border-brass/35';
    if (val < 100) return 'bg-brass/55 border-brass/65';
    return 'bg-brass border-brass-strong';
  };

  const rangeLabel = range === 365 ? 'Past Year (365 Days)' : `Last ${range} Days`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="100% real Qur’an, Adhkar & Salah activity logged privately on this device"
        title="Progress & Analytics"
        arabicWatermark="الاستقامة"
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 7, label: '7 Days' },
                { id: 30, label: '30 Days' },
                { id: 365, label: '1 Year' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  range === r.id
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline bg-surface text-muted hover:text-ivory'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Primary KPIs: Qur'an, Adhkar, Salah, Focus */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-wider text-sacred">Qur’an ({rangeLabel})</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ivory">
            {stats.totalQuranAyahs.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            ayahs · {stats.totalQuranMinutes}m · {stats.uniqueSurahsCount} surahs · streak {stats.quranStreak.current}d (best {stats.quranStreak.best}d)
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-wider text-brass">Adhkar ({rangeLabel})</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ivory">
            {stats.totalDhikr.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {stats.activeDhikrDays} active days · best {stats.bestDhikrDay.toLocaleString()} · streak {stats.dhikrStreak.current}d
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-wider text-brass">Salah ({rangeLabel})</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ivory">
            {stats.totalPrayers.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {stats.activeSalahDays} active days · 5+/day streak {stats.salahStreak.current}d (best {stats.salahStreak.best}d)
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-[11px] uppercase tracking-wider text-muted">Focus &amp; Qaza</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ivory">
            {stats.totalFocus}m
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {stats.completedTasks}/{stats.totalTasks} tasks · {stats.qazaPending} Qaza pending ({stats.qazaCompleted} cleared)
          </div>
        </div>
      </div>

      {/* 365-Day Full Year Contribution Heatmap */}
      <section className="instrument-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">365-Day Consistency Heatmap</h2>
            <p className="text-xs text-muted">
              Full year at a glance — tap any tile to inspect that day’s exact count.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'quran', label: 'Qur’an' },
                { id: 'dhikr', label: 'Adhkar' },
                { id: 'salah', label: 'Salah' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setHeatMetric(m.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  heatMetric === m.id
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto pb-2" data-lenis-prevent>
          <div
            className="grid w-max gap-[3px]"
            style={{ gridTemplateRows: 'repeat(7, 13px)', gridAutoFlow: 'column', gridAutoColumns: '13px' }}
          >
            {stats.all365.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setInspectedDay(d)}
                title={`${d.key} — Qur’an: ${d.quranAyahs}v, Adhkar: ${d.dhikr}, Salah: ${d.prayers}/6`}
                aria-label={`${d.key}: ${d.quranAyahs} ayahs, ${d.dhikr} adhkar, ${d.prayers} prayers`}
                className={cn(
                  'h-[13px] w-[13px] rounded-[3px] border transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-brass',
                  cellClass(d, heatMetric),
                  inspectedDay?.key === d.key && 'ring-2 ring-ivory'
                )}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/40 pt-3 text-xs text-muted">
          {inspectedDay ? (
            <span className="font-mono text-ivory">
              {inspectedDay.key} · Qur’an <strong className="text-sacred">{inspectedDay.quranAyahs}v</strong> ({inspectedDay.quranMinutes}m) · Adhkar <strong className="text-brass">{inspectedDay.dhikr}</strong> · Salah <strong>{inspectedDay.prayers}/6</strong>
            </span>
          ) : (
            <span>Showing all 365 days ending {stats.all365[stats.all365.length - 1]?.key}</span>
          )}
          <span className="flex items-center gap-1.5 text-[11px]">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-[2px] border border-hairline/50 bg-raised/60" />
            <span className={cn('h-2.5 w-2.5 rounded-[2px]', heatMetric === 'quran' ? 'bg-sacred/30' : 'bg-brass/30')} />
            <span className={cn('h-2.5 w-2.5 rounded-[2px]', heatMetric === 'quran' ? 'bg-sacred/60' : 'bg-brass/60')} />
            <span className={cn('h-2.5 w-2.5 rounded-[2px]', heatMetric === 'quran' ? 'bg-sacred' : 'bg-brass')} />
            <span>More</span>
          </span>
        </div>
      </section>

      {/* Interactive Trend Chart (Daily for 7d/30d, Monthly Totals for 1 Year) */}
      <section className="instrument-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-ivory">
            {chartMetric === 'quran' ? 'Qur’an Ayahs' : chartMetric === 'dhikr' ? 'Adhkar Counted' : 'Salah Logged'} — {range === 365 ? 'Monthly (1 Year)' : rangeLabel}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'quran', label: 'Qur’an' },
                { id: 'dhikr', label: 'Adhkar' },
                { id: 'salah', label: 'Salah' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setChartMetric(m.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  chartMetric === m.id
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis
                dataKey="label"
                stroke="rgb(var(--muted-rgb))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval={range === 30 ? 4 : 0}
              />
              <YAxis stroke="rgb(var(--subtle-rgb))" fontSize={11} tickLine={false} axisLine={false} width={38} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  background: 'rgb(var(--surface-rgb))',
                  border: '1px solid rgb(var(--border-rgb))',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'rgb(var(--text-rgb))',
                }}
              />
              <Bar
                dataKey={chartMetric}
                fill={chartMetric === 'quran' ? 'rgb(var(--sacred-rgb))' : 'rgb(var(--accent-rgb))'}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Lifetime Archive & Saved Knowledge Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-xs text-muted">Qaza-e-Umri</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-ivory">
            {stats.umriCompleted.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-subtle">
            cleared · {stats.umriRemaining.toLocaleString()} left
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-xs text-muted">Fasts Kept</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-ivory">{stats.fastsKept}</div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-xs text-muted">99 Names Invoked</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-ivory">{stats.namesTotal.toLocaleString()}</div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-xs text-muted">Muhasabah / Sakinah</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-ivory">
            {stats.muhasabahCount} / {stats.sakinahCount}
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-5">
          <div className="text-xs text-muted">Saved Bookmarks</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-ivory">{stats.bookmarks}</div>
        </div>
      </div>
    </motion.div>
  );
}
