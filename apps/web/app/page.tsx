'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  HandHeart,
  HeartHandshake,
  ListChecks,
  MapPin,
  Play,
  Scale,
  ScrollText,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { CURATED_DAILY_AYAT } from '@/lib/adhkar-knowledge';
import { getPrayerLabel } from '@/lib/salah-engine';
import { getTodayDhikrCounts, loadTasks, saveTasks } from '@/lib/storage';
import { SolarArcCanvas } from '@/components/salah/SolarArcCanvas';
import { Button } from '@/components/ui/button';
import { cn, formatClock, formatCountdown } from '@/lib/utils';
import type { ObligatoryKey, TaskItem } from '@/lib/types';

export default function TodayPage() {
  const { mounted, now, dateKey, settings, todayLog, salahState, pendingQazaCount, markPrayer } = useApp();
  const audio = useQuranAudio();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [dhikrTotal, setDhikrTotal] = useState(0);

  useEffect(() => {
    if (!mounted) return;
    const sync = () => {
      setTasks(loadTasks());
      const counts = getTodayDhikrCounts(dateKey);
      setDhikrTotal(Object.values(counts).reduce((a, b) => a + b, 0));
    };
    sync();
    window.addEventListener('alisha:tasks-changed', sync);
    window.addEventListener('alisha:dhikr-changed', sync);
    return () => {
      window.removeEventListener('alisha:tasks-changed', sync);
      window.removeEventListener('alisha:dhikr-changed', sync);
    };
  }, [mounted, dateKey]);

  const dailyAyah = useMemo(() => {
    const dayIndex = Math.floor(now.getTime() / 86_400_000) % CURATED_DAILY_AYAT.length;
    return CURATED_DAILY_AYAT[dayIndex];
  }, [now]);

  const sch = salahState.schedule;
  const tz = settings.location.timeZone;
  const prayerList: { key: ObligatoryKey; time: string }[] = [
    { key: 'fajr', time: formatClock(sch.fajr, tz, settings.hour12) },
    { key: 'dhuhr', time: formatClock(sch.dhuhr, tz, settings.hour12) },
    { key: 'asr', time: formatClock(sch.asr, tz, settings.hour12) },
    { key: 'maghrib', time: formatClock(sch.maghrib, tz, settings.hour12) },
    { key: 'isha', time: formatClock(sch.isha, tz, settings.hour12) },
    { key: 'witr', time: 'Wajib' },
  ];

  const completedPrayers = prayerList.filter((p) => Boolean(todayLog.prayed[p.key])).length;
  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.length - pendingTasks.length;

  const statusTone =
    salahState.severity === 'forbidden'
      ? 'text-danger border-danger/50 bg-danger/12'
      : salahState.severity === 'makruh' || salahState.severity === 'warning'
      ? 'text-warn border-warn/50 bg-warn/12'
      : salahState.severity === 'preferred'
      ? 'text-sacred border-sacred/45 bg-sacred/12'
      : 'text-brass border-brass/40 bg-brass/10';

  const dateLabel = mounted
    ? new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: tz,
      }).format(now)
    : '';

  const toggleTask = (id: string) => {
    const next = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null } : t
    );
    setTasks(next);
    saveTasks(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">
            {dateLabel || 'Daily rhythm'}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-none tracking-tight text-ivory sm:text-5xl">
            Today
          </h1>
        </div>
        <Link
          href="/salah"
          className="inline-flex items-center gap-2 rounded-full border border-hairline/80 bg-surface/80 px-3.5 py-2 text-xs text-muted transition-colors hover:border-brass/50 hover:text-ivory"
        >
          <MapPin className="h-3.5 w-3.5 text-brass" />
          <span className="max-w-[180px] truncate">{mounted ? settings.location.label : 'Loading…'}</span>
          <span className="text-subtle">·</span>
          <span className="font-mono text-[11px] text-brass">
            {mounted ? sch.effectiveMethod === 'karachi' ? 'Karachi 18°' : sch.effectiveMethod === 'moonsighting' ? 'Moonsighting' : sch.methodLabel : ''}
          </span>
        </Link>
      </div>

      {/* Asymmetric Hero: Living Solar Arc & Active Prayer State */}
      <section className="instrument-card brass-frame overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <div className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium', statusTone)}>
              <span>{mounted ? salahState.shortBadge : 'Salah'}</span>
              {pendingQazaCount > 0 && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="font-semibold text-danger">{pendingQazaCount} Qaza</span>
                </>
              )}
            </div>

            <h2 className="mt-4 font-serif text-3xl leading-[1.08] text-ivory sm:text-4xl">
              {mounted ? salahState.headline : 'Preparing schedule…'}
            </h2>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-4xl font-semibold tabular-nums tracking-tight text-brass sm:text-5xl">
                {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
              </span>
              <span className="text-sm text-muted">
                remaining · next: {mounted ? `${getPrayerLabel(salahState.nextPrayer)} at ${formatClock(salahState.nextPrayerTime, tz, settings.hour12)}` : '--:--'}
              </span>
            </div>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
              {mounted ? salahState.fiqhNote : ''}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {mounted && salahState.currentPrayer && (
                <Button
                  variant={todayLog.prayed[salahState.currentPrayer] ? 'sacred' : 'primary'}
                  onClick={() => markPrayer(salahState.currentPrayer!)}
                >
                  <Check className="h-4 w-4" />
                  {todayLog.prayed[salahState.currentPrayer]
                    ? `${getPrayerLabel(salahState.currentPrayer)} Logged`
                    : `Mark ${getPrayerLabel(salahState.currentPrayer)} Prayed`}
                </Button>
              )}
              <Link href="/salah">
                <Button variant="subtle">
                  <Compass className="h-4 w-4 text-brass" />
                  Full Times & Qibla
                </Button>
              </Link>
            </div>
          </div>

          <div className="pt-1">
            {mounted && (
              <SolarArcCanvas salahState={salahState} timeZone={tz} hour12={settings.hour12} />
            )}
          </div>
        </div>

        {/* 5 Fard + Wajib Witr Strip */}
        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-hairline/55 pt-5 sm:grid-cols-6">
          {prayerList.map((p) => {
            const done = Boolean(todayLog.prayed[p.key]);
            const missed = salahState.missedSinceLastCheck.includes(p.key);
            return (
              <button
                key={p.key}
                onClick={() => markPrayer(p.key)}
                className={cn(
                  'flex flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98]',
                  done
                    ? 'border-sacred/50 bg-sacred/12 text-ivory'
                    : missed
                    ? 'border-danger/50 bg-danger/10 text-ivory'
                    : 'border-hairline/65 bg-raised/45 text-ivory hover:border-brass/50'
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-medium">{p.key === 'witr' ? 'Witr' : getPrayerLabel(p.key)}</span>
                  {done && <Check className="h-3.5 w-3.5 text-sacred" />}
                  {!done && missed && <span className="text-[10px] font-semibold text-danger">Q</span>}
                </div>
                <span className="mt-1 font-mono text-[11px] tabular-nums text-muted">
                  {mounted ? p.time : '--:--'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Editorial 2-Column Core: Today's Ayah + Focus Tasks & Adhkar */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Daily Ayah Manuscript Card */}
        <section className="instrument-card flex flex-col justify-between rounded-3xl p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-brass">
                Verse of the Day · {dailyAyah.surahName} {dailyAyah.surahNumber}:{dailyAyah.ayahRange}
              </span>
              <span className="rounded-full border border-hairline/70 px-2.5 py-0.5 text-[11px] text-muted">
                {dailyAyah.theme}
              </span>
            </div>

            <p className="font-arabic-script selectable mt-5 text-right text-2xl text-ivory sm:text-[30px]">
              {dailyAyah.arabic}
            </p>
            <p className="selectable mt-4 text-sm leading-relaxed text-ivory/90 sm:text-[15px]">
              {dailyAyah.translation}
            </p>
            <p className="mt-3 border-l-2 border-brass/50 pl-3.5 text-xs leading-relaxed text-muted">
              {dailyAyah.whyItMatters}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                audio.playRange({
                  ...dailyAyah.audio,
                  contextLabel: `${dailyAyah.surahName} ${dailyAyah.ayahRange}`,
                })
              }
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Recite ({audio.reciter.id === 'alafasy' ? 'Alafasy' : audio.reciter.name.split(' ')[0]})
            </Button>
            <Link href={`/quran?surah=${dailyAyah.surahNumber}&ayah=${dailyAyah.audio.startAyah}`}>
              <Button variant="subtle" size="sm">
                <BookOpen className="h-3.5 w-3.5" />
                Read in Surah
              </Button>
            </Link>
            <Link href="/hadith">
              <Button variant="ghost" size="sm">
                Tafsir & Hadith
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Right Stack: Tasks + Adhkar Rhythm */}
        <div className="flex flex-col gap-5">
          <section className="instrument-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-brass" />
                <h2 className="text-sm font-semibold text-ivory">Focus Tasks</h2>
              </div>
              <Link href="/tasks" className="text-xs font-medium text-brass hover:underline">
                {completedTasks}/{tasks.length} done
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {tasks.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTask(t.id)}
                  className="flex w-full items-start gap-3 rounded-xl border border-hairline/55 bg-raised/40 px-3 py-2.5 text-left transition-colors hover:border-brass/40"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border',
                      t.completed ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                    )}
                  >
                    {t.completed && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-sm leading-snug', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                      {t.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-subtle">
                      {t.durationMinutes}m{t.anchorPrayer && t.anchorPrayer !== 'any' ? ` · ${getPrayerLabel(t.anchorPrayer)}` : ''}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="instrument-card flex flex-1 items-center justify-between gap-4 rounded-3xl p-5">
            <div>
              <div className="flex items-center gap-2">
                <HandHeart className="h-4 w-4 text-brass" />
                <h2 className="text-sm font-semibold text-ivory">Today’s Adhkar</h2>
              </div>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-ivory">
                {mounted ? dhikrTotal : 0}
              </p>
              <p className="mt-1 text-xs text-muted">
                {completedPrayers}/6 prayers logged today
              </p>
            </div>
            <Link href="/dhikr">
              <Button variant="primary" size="sm">
                Open Tasbih
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </section>
        </div>
      </div>

      {/* Dedicated 5-Tile Constellation — Every Library & Reflection Page Clearly Visible */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          Explore
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { href: '/duas', title: 'Duas', sub: '54+ Prophetic & Qur’anic', icon: ScrollText },
            { href: '/hadith', title: 'Hadith & Tafsir', sub: 'Bukhari, Muslim & Sharh', icon: Scale },
            { href: '/muhasabah', title: 'Muhasabah', sub: 'Tawbah & 8 Akhlaq traits', icon: HeartHandshake },
            { href: '/sakinah', title: 'Sakinah', sub: 'Breath & Tadabbur stillness', icon: Wind },
            { href: '/progress', title: 'Progress', sub: 'Your real daily logs', icon: TrendingUp },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="group instrument-card flex flex-col justify-between rounded-2xl p-4 transition-all hover:border-brass/55 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline/80 bg-raised/70 text-brass">
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brass" />
                </div>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-ivory">{tile.title}</div>
                  <div className="mt-0.5 text-xs text-muted">{tile.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
