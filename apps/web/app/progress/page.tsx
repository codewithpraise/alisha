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
import { Flame, TrendingUp } from 'lucide-react';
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

type RangeKey = 7 | 30 | 90 | 365;
type MetricKey = 'all' | 'quran' | 'dhikr' | 'salah';

interface DayRow {
  key: string;
  weekday: number; // 0 Sun..6 Sat
  shortLabel: string;
  monthKey: string;
  monthLabel: string;
  prayers: number;
  dhikr: number;
  quranAyahs: number;
  quranMinutes: number;
  focus: number;
  combinedScore: number;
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
    else if (i < days.length - 1) break;
  }
  return { current, best };
}

function heatBg(d: DayRow, metric: MetricKey): string {
  const val =
    metric === 'all'
      ? d.combinedScore
      : metric === 'quran'
      ? d.quranAyahs
      : metric === 'dhikr'
      ? d.dhikr
      : d.prayers;
  if (val <= 0) return 'rgb(var(--raised-rgb) / 0.9)';
  if (metric === 'salah') {
    if (val <= 2) return 'rgb(var(--accent-rgb) / 0.35)';
    if (val <= 4) return 'rgb(var(--accent-rgb) / 0.65)';
    return 'rgb(var(--sacred-rgb))';
  }
  if (metric === 'quran') {
    if (val <= 5) return 'rgb(var(--sacred-rgb) / 0.35)';
    if (val <= 20) return 'rgb(var(--sacred-rgb) / 0.68)';
    return 'rgb(var(--sacred-rgb))';
  }
  if (metric === 'dhikr') {
    if (val < 33) return 'rgb(var(--accent-rgb) / 0.35)';
    if (val < 100) return 'rgb(var(--accent-rgb) / 0.68)';
    return 'rgb(var(--accent-rgb))';
  }
  // Combined score (0..10+)
  if (val <= 2) return 'rgb(var(--accent-rgb) / 0.35)';
  if (val <= 5) return 'rgb(var(--accent-rgb) / 0.65)';
  if (val <= 8) return 'rgb(var(--sacred-rgb) / 0.72)';
  return 'rgb(var(--sacred-rgb))';
}

export default function ProgressPage() {
  const { mounted, dateKey, settings, qazaLedger } = useApp();
  const [range, setRange] = useState<RangeKey>(365);
  const [heatMetric, setHeatMetric] = useState<MetricKey>('all');
  const [chartMetric, setChartMetric] = useState<Exclude<MetricKey, 'all'>>('quran');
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
    const baseDate = new Date(`${dateKey}T12:00:00Z`);
    const prayerLogs = loadPrayerLogs();
    const dhikrHist = loadDhikrHistory();
    const quranMap = loadQuranActivity();
    const focusMap = loadFocusMinutes();
    const tasks = loadTasks();
    const muhasabah = loadMuhasabah();
    const sakinah = loadSakinahSessions();
    const bookmarks = loadQuranBookmarks().length + loadDuaBookmarks().length + loadHadithBookmarks().length;

    const all365: DayRow[] = [];
    const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: tz });
    const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: tz });
    const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: tz });

    for (let i = 364; i >= 0; i--) {
      const d = new Date(baseDate.getTime() - i * 86_400_000);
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
      const combinedScore = pCount + (qAyahs > 0 ? 2 : 0) + (dCount >= 33 ? 2 : dCount > 0 ? 1 : 0) + (fCount > 0 ? 1 : 0);

      all365.push({
        key,
        weekday: d.getUTCDay(),
        shortLabel: range === 7 ? weekdayFmt.format(d) : dayFmt.format(d),
        monthKey: key.slice(0, 7),
        monthLabel: monthFmt.format(d),
        prayers: pCount,
        dhikr: dCount,
        quranAyahs: qAyahs,
        quranMinutes: qMins,
        focus: fCount,
        combinedScore,
      });
    }

    // Pad leading empty cells so columns align cleanly Sun..Sat
    const leadingPad = all365[0]?.weekday || 0;
    const weeks: (DayRow | null)[][] = [];
    let currentWeek: (DayRow | null)[] = Array.from({ length: leadingPad }, () => null);
    for (const d of all365) {
      currentWeek.push(d);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }

    const slice = all365.slice(-range);
    const totalPrayers = slice.reduce((a, d) => a + d.prayers, 0);
    const totalDhikr = slice.reduce((a, d) => a + d.dhikr, 0);
    const totalQuranAyahs = slice.reduce((a, d) => a + d.quranAyahs, 0);
    const totalQuranMinutes = slice.reduce((a, d) => a + d.quranMinutes, 0);
    const totalFocus = slice.reduce((a, d) => a + d.focus, 0);
    const activeAnyDays = slice.filter((d) => d.combinedScore > 0).length;

    const anyStreak = computeStreak(all365, (d) => d.combinedScore > 0);
    const quranStreak = computeStreak(all365, (d) => d.quranAyahs > 0);
    const dhikrStreak = computeStreak(all365, (d) => d.dhikr > 0);
    const salahStreak = computeStreak(all365, (d) => d.prayers >= 5);

    const monthBuckets = new Map<string, { label: string; quran: number; dhikr: number; salah: number }>();
    for (const d of all365) {
      const existing = monthBuckets.get(d.monthKey) || { label: d.monthLabel, quran: 0, dhikr: 0, salah: 0 };
      existing.quran += d.quranAyahs;
      existing.dhikr += d.dhikr;
      existing.salah += d.prayers;
      monthBuckets.set(d.monthKey, existing);
    }

    const umri = loadQazaUmri();
    const umriRemaining = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.remaining[k] || 0), 0);
    const umriCompleted = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.completed[k] || 0), 0);

    return {
      all365,
      weeks,
      slice,
      monthlyData: Array.from(monthBuckets.values()),
      totalPrayers,
      totalDhikr,
      totalQuranAyahs,
      totalQuranMinutes,
      totalFocus,
      activeAnyDays,
      anyStreak,
      quranStreak,
      dhikrStreak,
      salahStreak,
      qazaPending: qazaLedger.filter((q) => !q.completedAt).length,
      umriRemaining,
      umriCompleted,
      fastsKept: Object.values(loadFastLogs()).filter(Boolean).length,
      namesTotal: Object.values(loadNamesCounts()).reduce((a, b) => a + b, 0),
      completedTasks: tasks.filter((t) => t.completed).length,
      totalTasks: tasks.length,
      muhasabahCount: muhasabah.length,
      sakinahCount: sakinah.length,
      bookmarks,
      recentActive: all365.slice(-30).filter((d) => d.combinedScore > 0).reverse().slice(0, 7),
    };
  }, [dateKey, mounted, qazaLedger, range, settings.location.timeZone, tick]);

  if (!stats) {
    return <div className="py-16 text-center text-sm text-muted">Loading analytics…</div>;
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

  const selectedDay = inspectedDay || stats.all365[stats.all365.length - 1];
  const monthMarkers: { weekIdx: number; label: string }[] = [];
  let lastMonth = '';
  stats.weeks.forEach((wk, wi) => {
    const firstValid = wk.find(Boolean);
    if (firstValid && firstValid.monthKey !== lastMonth) {
      lastMonth = firstValid.monthKey;
      monthMarkers.push({ weekIdx: wi, label: firstValid.monthLabel });
    }
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <EditorialHeader
        title="Progress & Analytics"
        arabicWatermark="الاستقامة"
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 7, label: '7D' },
                { id: 30, label: '30D' },
                { id: 90, label: '90D' },
                { id: 365, label: '1 Year' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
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

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="instrument-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-brass">
            <Flame className="h-3.5 w-3.5" /> Consistency
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ivory">
            {stats.anyStreak.current}d
          </div>
          <div className="mt-1 text-[11px] text-muted">
            best {stats.anyStreak.best}d · {stats.activeAnyDays} active days
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] uppercase tracking-wider text-sacred">Qur’an Ayahs</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ivory">
            {stats.totalQuranAyahs.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {stats.totalQuranMinutes}m · streak {stats.quranStreak.current}d
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] uppercase tracking-wider text-brass">Adhkar Counted</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ivory">
            {stats.totalDhikr.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            streak {stats.dhikrStreak.current}d (best {stats.dhikrStreak.best}d)
          </div>
        </div>
        <div className="instrument-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] uppercase tracking-wider text-muted">Salah Logged</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ivory">
            {stats.totalPrayers.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            5+/day streak {stats.salahStreak.current}d · {stats.totalFocus}m focus
          </div>
        </div>
      </div>

      {/* Fixed Interactive 365-Day Heatmap (Month Headers + Weekday Labels + Inline Safe Colors) */}
      <section className="instrument-card space-y-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">365-Day Worship Heatmap</h2>
            <p className="text-xs text-muted">Tap any square to inspect exact Salah, Qur’an, Adhkar &amp; Focus counts.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'salah', label: 'Salah' },
                { id: 'quran', label: 'Qur’an' },
                { id: 'dhikr', label: 'Adhkar' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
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
          <div className="inline-block min-w-max">
            {/* Month Labels */}
            <div className="relative mb-1.5 ml-8 h-4">
              {monthMarkers.map((mm) => (
                <span
                  key={mm.weekIdx}
                  className="absolute font-mono text-[10px] text-subtle"
                  style={{ left: `${mm.weekIdx * 16}px` }}
                >
                  {mm.label}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              {/* Weekday Labels */}
              <div className="grid w-6 grid-rows-7 gap-[3px] pr-1 font-mono text-[9px] text-subtle">
                <span />
                <span className="leading-[13px]">M</span>
                <span />
                <span className="leading-[13px]">W</span>
                <span />
                <span className="leading-[13px]">F</span>
                <span />
              </div>
              {/* Weeks Grid */}
              <div className="flex gap-[3px]">
                {stats.weeks.map((wk, wi) => (
                  <div key={wi} className="grid grid-rows-7 gap-[3px]">
                    {wk.map((d, di) =>
                      d ? (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setInspectedDay(d)}
                          title={`${d.key} · Salah ${d.prayers}/6 · Qur’an ${d.quranAyahs}v · Adhkar ${d.dhikr}`}
                          aria-label={`${d.key}`}
                          className={cn(
                            'h-[13px] w-[13px] rounded-[3px] border border-hairline/35 transition-transform hover:scale-125 focus:outline-none',
                            selectedDay?.key === d.key && 'ring-2 ring-ivory'
                          )}
                          style={{ backgroundColor: heatBg(d, heatMetric) }}
                        />
                      ) : (
                        <span key={`pad-${wi}-${di}`} className="h-[13px] w-[13px]" />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Inspected Day Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline/55 bg-raised/50 px-3.5 py-2.5 text-xs">
          {selectedDay && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-ivory">
              <strong className="text-brass">{selectedDay.key}</strong>
              <span>Salah: {selectedDay.prayers}/6</span>
              <span>Qur’an: {selectedDay.quranAyahs}v ({selectedDay.quranMinutes}m)</span>
              <span>Adhkar: {selectedDay.dhikr}</span>
              <span>Focus: {selectedDay.focus}m</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[10.5px] text-subtle">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-[2px] border border-hairline/50" style={{ backgroundColor: 'rgb(var(--raised-rgb) / 0.9)' }} />
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: 'rgb(var(--accent-rgb) / 0.35)' }} />
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: 'rgb(var(--accent-rgb) / 0.68)' }} />
            <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: 'rgb(var(--sacred-rgb))' }} />
            <span>More</span>
          </div>
        </div>
      </section>

      {/* Trend Chart */}
      <section className="instrument-card space-y-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-serif text-2xl text-ivory">
            <TrendingUp className="h-5 w-5 text-brass" />
            {chartMetric === 'quran' ? 'Qur’an Ayahs' : chartMetric === 'dhikr' ? 'Adhkar Counted' : 'Salah Logged'}
          </h2>
          <div className="flex gap-1.5">
            {(['quran', 'dhikr', 'salah'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMetric(m)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors',
                  chartMetric === m
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {m}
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
                interval={range === 30 ? 4 : range === 90 ? 12 : 0}
              />
              <YAxis stroke="rgb(var(--subtle-rgb))" fontSize={11} tickLine={false} axisLine={false} width={36} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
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

      {/* Recent Active Days + Lifetime Totals */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="instrument-card rounded-2xl p-5 space-y-3">
          <h2 className="font-serif text-xl text-ivory">Recent Active Days</h2>
          {stats.recentActive.length === 0 ? (
            <p className="text-xs text-muted">Log a Salah, read a Surah, or count Dhikr — your daily log fills automatically here.</p>
          ) : (
            <div className="divide-y divide-hairline/40 text-xs">
              {stats.recentActive.map((d) => (
                <div key={d.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="font-mono text-ivory">{d.key}</span>
                  <div className="flex flex-wrap gap-3 font-mono text-muted">
                    <span>Salah {d.prayers}/6</span>
                    <span className="text-sacred">{d.quranAyahs}v</span>
                    <span className="text-brass">{d.dhikr} dhikr</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className="instrument-card rounded-2xl p-4">
            <div className="text-[11px] text-muted">Qaza-e-Umri</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ivory">{stats.umriCompleted.toLocaleString()}</div>
            <div className="text-[10.5px] text-subtle">{stats.umriRemaining.toLocaleString()} left</div>
          </div>
          <div className="instrument-card rounded-2xl p-4">
            <div className="text-[11px] text-muted">Fasts Kept</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ivory">{stats.fastsKept}</div>
          </div>
          <div className="instrument-card rounded-2xl p-4">
            <div className="text-[11px] text-muted">99 Names</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ivory">{stats.namesTotal.toLocaleString()}</div>
          </div>
          <div className="instrument-card rounded-2xl p-4">
            <div className="text-[11px] text-muted">Saved Items</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ivory">{stats.bookmarks}</div>
            <div className="text-[10.5px] text-subtle">{stats.muhasabahCount} Muhasabah</div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
