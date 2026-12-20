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
  loadQuranBookmarks,
  loadSakinahSessions,
  loadTasks,
  OBLIGATORY_KEYS,
} from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { getDateKey } from '@/lib/utils';

export default function ProgressPage() {
  const { mounted, now, settings, qazaLedger } = useApp();
  const [range, setRange] = useState<7 | 28>(28);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick((v) => v + 1);
    window.addEventListener('alisha:salah-changed', refresh);
    window.addEventListener('alisha:dhikr-changed', refresh);
    window.addEventListener('alisha:tasks-changed', refresh);
    return () => {
      window.removeEventListener('alisha:salah-changed', refresh);
      window.removeEventListener('alisha:dhikr-changed', refresh);
      window.removeEventListener('alisha:tasks-changed', refresh);
    };
  }, []);

  const stats = useMemo(() => {
    void tick;
    if (!mounted) return null;
    const prayerLogs = loadPrayerLogs();
    const dhikrHist = loadDhikrHistory();
    const focusMap = loadFocusMinutes();
    const tasks = loadTasks();
    const muhasabah = loadMuhasabah();
    const sakinah = loadSakinahSessions();
    const savedVerses = loadQuranBookmarks().length;
    const savedDuas = loadDuaBookmarks().length;
    const savedHadiths = loadHadithBookmarks().length;

    const days: { key: string; label: string; prayers: number; dhikr: number; focus: number }[] = [];
    let totalPrayers = 0;
    let totalDhikr = 0;
    let totalFocus = 0;

    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const key = getDateKey(d, settings.location.timeZone);
      const pLog = prayerLogs[key];
      const pCount = pLog ? Object.values(pLog.prayed).filter(Boolean).length : 0;
      const dCount = dhikrHist[key]
        ? Object.values(dhikrHist[key].counts).reduce((a, b) => a + b, 0)
        : 0;
      const fCount = focusMap[key] || 0;
      totalPrayers += pCount;
      totalDhikr += dCount;
      totalFocus += fCount;
      days.push({
        key,
        label: new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: settings.location.timeZone }).format(d),
        prayers: pCount,
        dhikr: dCount,
        focus: fCount,
      });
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
      days,
      totalPrayers,
      totalDhikr,
      totalFocus,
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
    return <div className="py-16 text-center text-sm text-muted">Loading your logs…</div>;
  }

  const last7 = stats.days.slice(-7);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="100% real activity logged on this device"
        title="Progress"
        arabicWatermark="الاستقامة"
        rightSlot={
          <div className="flex gap-1.5">
            {([7, 28] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                  range === r
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline bg-surface text-muted hover:text-ivory'
                }`}
              >
                Last {r} days
              </button>
            ))}
          </div>
        }
      />

      {/* Real Metric Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Prayers Logged', val: stats.totalPrayers, sub: `Last ${range} days` },
          { label: 'Adhkar Counted', val: stats.totalDhikr.toLocaleString(), sub: `Last ${range} days` },
          { label: 'Focus Minutes', val: `${stats.totalFocus}m`, sub: `${stats.completedTasks}/${stats.totalTasks} tasks done` },
          { label: 'Qaza Pending', val: stats.qazaPending, sub: `${stats.qazaCompleted} cleared` },
        ].map((card) => (
          <div key={card.label} className="instrument-card rounded-2xl p-5">
            <div className="text-xs text-muted">{card.label}</div>
            <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-ivory">
              {card.val}
            </div>
            <div className="mt-1 text-[11px] text-subtle">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Salah Heatmap */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl text-ivory">Salah Consistency ({range} Days)</h2>
          <span className="text-xs text-muted">0 → 6 prayers (incl. Witr)</span>
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {stats.days.map((d) => {
            const intensity =
              d.prayers === 0
                ? 'bg-raised/60 border-hairline/50'
                : d.prayers <= 2
                ? 'bg-brass/25 border-brass/35'
                : d.prayers <= 4
                ? 'bg-brass/55 border-brass/60'
                : 'bg-sacred/75 border-sacred';
            return (
              <div
                key={d.key}
                title={`${d.key}: ${d.prayers}/6 prayers`}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-[11px] font-mono ${intensity}`}
              >
                <span className={d.prayers >= 5 ? 'text-sacred-contrast font-semibold' : 'text-ivory'}>
                  {d.prayers}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recharts 7-Day Adhkar Bar Chart */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6">
        <h2 className="mb-4 font-serif text-2xl text-ivory">Adhkar — Last 7 Days</h2>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last7}>
              <XAxis dataKey="label" stroke="rgb(var(--muted-rgb))" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="rgb(var(--subtle-rgb))" fontSize={11} tickLine={false} axisLine={false} width={36} />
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
              <Bar dataKey="dhikr" fill="rgb(var(--accent-rgb))" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Reflection & Saved Knowledge Summary */}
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
