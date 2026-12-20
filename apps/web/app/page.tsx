'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  Compass,
  HandHeart,
  HeartHandshake,
  ListChecks,
  MapPin,
  MoonStar,
  Play,
  Scale,
  ScrollText,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { CURATED_DAILY_AYAT } from '@/lib/adhkar-knowledge';
import { getHijriParts } from '@/lib/hijri-calendar';
import { getPrayerLabel } from '@/lib/salah-engine';
import { getTodayDhikrCounts, loadTasks, saveTasks } from '@/lib/storage';
import { SolarArcCanvas } from '@/components/salah/SolarArcCanvas';
import { DayTimelineRibbon } from '@/components/salah/DayTimelineRibbon';
import { CraftSurface } from '@/components/ui/CraftSurface';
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
  const completedTasks = tasks.filter((t) => t.completed).length;

  const statusTone =
    salahState.severity === 'forbidden'
      ? 'text-danger border-danger/55 bg-danger/12'
      : salahState.severity === 'makruh' || salahState.severity === 'warning'
      ? 'text-warn border-warn/55 bg-warn/12'
      : salahState.severity === 'preferred'
      ? 'text-sacred border-sacred/45 bg-sacred/12'
      : 'text-brass border-brass/45 bg-brass/12';

  const dateLabel = mounted
    ? new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: tz,
      }).format(now)
    : '';
  const hijriLabel = mounted ? getHijriParts(now, settings.hijriOffsetDays || 0).formatted : '';

  const methodTag = mounted
    ? sch.effectiveMethod === 'karachi'
      ? 'Karachi 18°'
      : sch.effectiveMethod === 'moonsighting'
      ? 'Moonsighting'
      : sch.methodLabel
    : '';

  const toggleTask = (id: string) => {
    const next = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null } : t
    );
    setTasks(next);
    saveTasks(next);
  };

  const exploreItems = [
    { href: '/duas', title: 'Duas', ar: 'الأدعية', sub: '54+ Prophetic & Qur’anic', icon: ScrollText },
    { href: '/hadith', title: 'Hadith', ar: 'الحديث', sub: 'Six Books, Malik & Sharh', icon: Scale },
    { href: '/names', title: '99 Names', ar: 'الأسماء', sub: 'Asma al-Husna & meaning', icon: MoonStar },
    { href: '/calendar', title: 'Calendar', ar: 'التقويم', sub: 'Hijri, fasts & sacred days', icon: CalendarDays },
    { href: '/muhasabah', title: 'Muhasabah', ar: 'المحاسبة', sub: 'Tawbah & 8 Akhlaq traits', icon: HeartHandshake },
    { href: '/sakinah', title: 'Sakinah', ar: 'السكينة', sub: 'Breath & Tadabbur flow', icon: Wind },
    { href: '/progress', title: 'Progress', ar: 'الاستقامة', sub: 'Real logged consistency', icon: TrendingUp },
  ];

  return (
    <div className="min-w-0 max-w-full">
      {/* ================================================================
          DEDICATED MOBILE LAYOUT (Thumb-first, sky-immersive story flow)
         ================================================================ */}
      <div className="space-y-5 md:hidden">
        {/* Full-bleed mobile hero */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[28px] border border-brass/30 bg-gradient-to-b from-surface/90 via-deep/85 to-void/95 px-4 pb-5 pt-4 shadow-instrument"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 right-2 font-arabic text-7xl leading-none text-brass/[0.08]"
          >
            الصلاة
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold uppercase tracking-wider', statusTone)}>
              {mounted ? salahState.shortBadge : 'Salah'}
              {pendingQazaCount > 0 ? ` · ${pendingQazaCount}Q` : ''}
            </span>
            <Link href="/salah" className="inline-flex min-w-0 items-center gap-1 text-muted">
              <MapPin className="h-3 w-3 shrink-0 text-brass" />
              <span className="truncate">{mounted ? settings.location.label.split(',')[0] : ''}</span>
            </Link>
          </div>

          <div className="mt-3 text-center">
            <p className="text-[11px] text-muted">
              {dateLabel}
              {hijriLabel ? ` · ${hijriLabel}` : ''}
            </p>
            <h1 className="mt-1 font-serif text-[40px] leading-[1] tracking-tight text-ivory">
              {mounted ? salahState.headline : 'Salah'}
            </h1>
            <div className="mt-2 font-mono text-[44px] font-semibold leading-none tabular-nums tracking-tight text-brass">
              {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              Next: {mounted ? `${getPrayerLabel(salahState.nextPrayer)} · ${formatClock(salahState.nextPrayerTime, tz, settings.hour12)}` : '--:--'}
            </p>
          </div>

          <div className="mt-3">
            {mounted && (
              <SolarArcCanvas salahState={salahState} timeZone={tz} hour12={settings.hour12} compact />
            )}
          </div>

          <div className="mt-3 flex gap-2">
            {mounted && salahState.currentPrayer ? (
              <Button
                variant={todayLog.prayed[salahState.currentPrayer] ? 'sacred' : 'primary'}
                className="flex-1"
                onClick={() => markPrayer(salahState.currentPrayer!)}
              >
                <Check className="h-4 w-4" />
                {todayLog.prayed[salahState.currentPrayer]
                  ? `${getPrayerLabel(salahState.currentPrayer)} Done`
                  : `Mark ${getPrayerLabel(salahState.currentPrayer)}`}
              </Button>
            ) : (
              <Link href="/salah" className="flex-1">
                <Button variant="primary" className="w-full">
                  <Compass className="h-4 w-4" /> Open Times
                </Button>
              </Link>
            )}
            <Link href="/salah">
              <Button variant="subtle" size="icon" className="h-10 w-10" aria-label="Qibla and prayer times">
                <Compass className="h-4 w-4 text-brass" />
              </Button>
            </Link>
          </div>
        </motion.section>

        {/* Mobile 6-Prayer Compact Check Grid */}
        <section className="grid grid-cols-3 gap-2">
          {prayerList.map((p) => {
            const done = Boolean(todayLog.prayed[p.key]);
            const missed = salahState.missedSinceLastCheck.includes(p.key);
            return (
              <button
                key={p.key}
                onClick={() => markPrayer(p.key)}
                className={cn(
                  'min-w-0 rounded-2xl border px-3 py-2.5 text-left transition-transform active:scale-95',
                  done
                    ? 'border-sacred/50 bg-sacred/14'
                    : missed
                    ? 'border-danger/55 bg-danger/12'
                    : 'border-hairline/65 bg-surface/80'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-ivory">
                    {p.key === 'witr' ? 'Witr' : getPrayerLabel(p.key)}
                  </span>
                  {done && <Check className="h-3 w-3 shrink-0 text-sacred" />}
                  {!done && missed && <span className="text-[10px] font-bold text-danger">Q</span>}
                </div>
                <div className="mt-0.5 font-mono text-[10px] tabular-nums text-muted">
                  {mounted ? p.time : '--:--'}
                </div>
              </button>
            );
          })}
        </section>

        {/* Mobile Split Pulse (Tasks + Tasbih) */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link href="/dhikr" className="instrument-card flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between text-brass">
              <HandHeart className="h-4 w-4" />
              <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
            </div>
            <div className="mt-3">
              <div className="font-mono text-2xl font-semibold tabular-nums text-ivory">
                {mounted ? dhikrTotal : 0}
              </div>
              <div className="text-[11px] text-muted">Adhkar today</div>
            </div>
          </Link>

          <Link href="/tasks" className="instrument-card flex flex-col justify-between rounded-2xl p-4">
            <div className="flex items-center justify-between text-brass">
              <ListChecks className="h-4 w-4" />
              <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
            </div>
            <div className="mt-3">
              <div className="font-mono text-2xl font-semibold tabular-nums text-ivory">
                {completedTasks}/{tasks.length}
              </div>
              <div className="text-[11px] text-muted">Tasks done</div>
            </div>
          </Link>
        </div>

        {/* Mobile Verse of the Day */}
        <CraftSurface className="p-5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-brass">
            <span className="truncate">{dailyAyah.surahName} {dailyAyah.surahNumber}:{dailyAyah.ayahRange}</span>
            <span className="shrink-0 text-muted">{dailyAyah.theme}</span>
          </div>
          <p className="font-arabic-script selectable mt-4 text-right text-2xl text-ivory">
            {dailyAyah.arabic}
          </p>
          <p className="selectable mt-3 text-xs leading-relaxed text-ivory/90">
            {dailyAyah.translation}
          </p>
          <div className="mt-4 flex gap-2">
            <Button
              variant="primary"
              size="sm"
              className="flex-1"
              onClick={() => audio.playRange({ ...dailyAyah.audio, contextLabel: `${dailyAyah.surahName} ${dailyAyah.ayahRange}` })}
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Listen
            </Button>
            <Link href={`/quran?surah=${dailyAyah.surahNumber}&ayah=${dailyAyah.audio.startAyah}`}>
              <Button variant="subtle" size="sm">
                <BookOpen className="h-3.5 w-3.5" /> Read
              </Button>
            </Link>
          </div>
        </CraftSurface>

        {/* Mobile Today's Tasks Quick Check */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Next Steps</h2>
            <Link href="/tasks" className="text-[11px] text-brass">All tasks</Link>
          </div>
          {tasks.slice(0, 2).map((t) => (
            <button
              key={t.id}
              onClick={() => toggleTask(t.id)}
              className="flex w-full items-center gap-3 rounded-2xl border border-hairline/60 bg-surface/80 px-3.5 py-3 text-left"
            >
              <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded border', t.completed ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted')}>
                {t.completed && <Check className="h-3 w-3" />}
              </span>
              <span className={cn('min-w-0 flex-1 truncate text-xs font-medium', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                {t.title}
              </span>
            </button>
          ))}
        </section>
      </div>

      {/* ================================================================
          DEDICATED DESKTOP EDITORIAL SPREAD (Open, monumental, anti-box)
         ================================================================ */}
      <div className="hidden space-y-12 md:block">
        {/* Top Meta Rule */}
        <div className="flex items-center justify-between border-b border-hairline/55 pb-3 text-[11px] uppercase tracking-[0.18em] text-muted">
          <span>
            {dateLabel}
            {hijriLabel ? <span className="ml-2 text-brass">· {hijriLabel}</span> : null}
          </span>
          <Link href="/salah" className="inline-flex items-center gap-2 transition-colors hover:text-brass">
            <MapPin className="h-3 w-3 text-brass" />
            <span>{mounted ? settings.location.label : ''}</span>
            <span className="text-subtle">·</span>
            <span className="text-brass">{methodTag}</span>
          </Link>
        </div>

        {/* Monumental Open-Canvas Astronomical Hero */}
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            <div className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]', statusTone)}>
              <span>{mounted ? salahState.shortBadge : 'Salah'}</span>
              {pendingQazaCount > 0 && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="text-danger">{pendingQazaCount} Qaza Pending</span>
                </>
              )}
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 font-serif text-[clamp(3.6rem,6.5vw,5.8rem)] leading-[0.94] tracking-[-0.025em] text-ivory"
            >
              {mounted ? salahState.headline : 'Preparing'}
            </motion.h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-4">
              <span className="font-mono text-[clamp(2.5rem,4.8vw,4.1rem)] font-medium leading-none tabular-nums tracking-tight text-brass">
                {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
              </span>
              <div className="text-xs leading-relaxed text-muted">
                <div>until window closes</div>
                <div className="text-ivory/85">
                  Next: {mounted ? `${getPrayerLabel(salahState.nextPrayer)} at ${formatClock(salahState.nextPrayerTime, tz, settings.hour12)}` : '--:--'}
                </div>
              </div>
            </div>

            <p className="mt-5 max-w-xl border-l-2 border-brass/55 pl-4 text-sm leading-relaxed text-muted">
              {mounted ? salahState.fiqhNote : ''}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {mounted && salahState.currentPrayer && (
                <Button
                  variant={todayLog.prayed[salahState.currentPrayer] ? 'sacred' : 'primary'}
                  size="lg"
                  onClick={() => markPrayer(salahState.currentPrayer!)}
                >
                  <Check className="h-4 w-4" />
                  {todayLog.prayed[salahState.currentPrayer]
                    ? `${getPrayerLabel(salahState.currentPrayer)} Logged`
                    : `Mark ${getPrayerLabel(salahState.currentPrayer)} Prayed`}
                </Button>
              )}
              <Link href="/salah">
                <Button variant="outline" size="lg">
                  <Compass className="h-4 w-4 text-brass" />
                  Times, Qibla & Qaza
                </Button>
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            {mounted && (
              <SolarArcCanvas salahState={salahState} timeZone={tz} hour12={settings.hour12} />
            )}
          </div>
        </section>

        {/* Live 24-Hour Day Timeline Ribbon (open, hairline-framed) */}
        <section className="border-y border-hairline/55 py-6">
          <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-subtle">
            <span>Solar Day Cycle · Hanafi Boundaries</span>
            <span className="font-mono text-ivory">{completedPrayers}/6 logged</span>
          </div>
          {mounted && (
            <DayTimelineRibbon salahState={salahState} now={now} timeZone={tz} hour12={settings.hour12} />
          )}

          {/* Open hairline-divided 6-prayer strip */}
          <div className="mt-5 grid grid-cols-6 divide-x divide-hairline/45 border-t border-hairline/40 pt-4">
            {prayerList.map((p) => {
              const done = Boolean(todayLog.prayed[p.key]);
              const missed = salahState.missedSinceLastCheck.includes(p.key);
              const isCur = salahState.currentPrayer === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => markPrayer(p.key)}
                  className="group flex min-w-0 flex-col items-start px-3 py-1 text-left transition-colors hover:bg-brass/[0.05]"
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className={cn('truncate text-xs font-semibold', isCur ? 'text-brass' : 'text-ivory')}>
                      {p.key === 'witr' ? 'Witr' : getPrayerLabel(p.key)}
                    </span>
                    {done && <Check className="h-3.5 w-3.5 shrink-0 text-sacred" />}
                    {!done && missed && <span className="font-mono text-[10px] font-bold text-danger">Q</span>}
                  </div>
                  <span className="mt-1 font-mono text-[11px] tabular-nums text-muted">
                    {mounted ? p.time : '--:--'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Monumental Verse of the Day Illuminated Spread (items-start prevents uneven stretching!) */}
        <section className="grid items-start gap-8 lg:grid-cols-[1.35fr_0.9fr]">
          <CraftSurface elevated className="p-8 lg:p-10">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                Verse of the Day · {dailyAyah.surahName} {dailyAyah.surahNumber}:{dailyAyah.ayahRange}
              </span>
              <span className="text-xs text-muted">{dailyAyah.theme}</span>
            </div>

            <p className="font-arabic-script selectable mt-7 text-right text-[clamp(1.85rem,3vw,2.6rem)] text-ivory">
              {dailyAyah.arabic}
            </p>
            <p className="selectable mt-5 font-serif text-2xl leading-snug text-ivory/95">
              {dailyAyah.translation}
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
              {dailyAyah.whyItMatters}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={() => audio.playRange({ ...dailyAyah.audio, contextLabel: `${dailyAyah.surahName} ${dailyAyah.ayahRange}` })}
              >
                <Play className="h-4 w-4 fill-current" />
                Recite ({audio.reciter.id === 'alafasy' ? 'Alafasy' : audio.reciter.name.split(' ')[0]})
              </Button>
              <Link href={`/quran?surah=${dailyAyah.surahNumber}&ayah=${dailyAyah.audio.startAyah}`}>
                <Button variant="subtle" size="md">
                  <BookOpen className="h-4 w-4" />
                  Open in Al-Qur’an
                </Button>
              </Link>
            </div>
          </CraftSurface>

          {/* Open typographic Daily Discipline Stack */}
          <div className="flex min-w-0 flex-col gap-6">
            <div className="border-b border-hairline/55 pb-6">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
                  Today’s Adhkar
                </span>
                <Link href="/dhikr" className="text-xs text-muted hover:text-brass">
                  Open Tasbih →
                </Link>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-serif text-6xl leading-none tabular-nums text-ivory">
                  {mounted ? dhikrTotal : 0}
                </span>
                <span className="text-xs text-muted">remembrances counted today</span>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
                  Focus Tasks · {completedTasks}/{tasks.length}
                </span>
                <Link href="/tasks" className="text-xs text-muted hover:text-brass">
                  Manage →
                </Link>
              </div>
              <div className="divide-y divide-hairline/45">
                {tasks.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => toggleTask(t.id)}
                    className="flex w-full items-start gap-3 py-3 text-left transition-colors hover:text-brass"
                  >
                    <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border', t.completed ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted')}>
                      {t.completed && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={cn('text-sm font-medium', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                        {t.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-subtle">
                        {t.durationMinutes}m{t.anchorPrayer && t.anchorPrayer !== 'any' ? ` · After ${getPrayerLabel(t.anchorPrayer)}` : ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Andalusian Arched Constellation Portals */}
        <section>
          <div className="mb-4 flex items-center gap-3">
            <span className="h-[1px] w-8 bg-brass/70" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
              Library & Reflection
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
            {exploreItems.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link key={tile.href} href={tile.href} className="block min-w-0">
                  <CraftSurface className="flex h-full flex-col justify-between rounded-t-[44px] rounded-b-2xl p-4 pt-6">
                    <div className="flex items-start justify-between gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-brass" />
                      <span className="font-arabic text-lg leading-none text-brass/40 transition-colors group-hover:text-brass/80">
                        {tile.ar}
                      </span>
                    </div>
                    <div className="mt-7">
                      <div className="font-serif text-xl text-ivory">{tile.title}</div>
                      <div className="mt-1 text-[11px] leading-snug text-muted">{tile.sub}</div>
                    </div>
                  </CraftSurface>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
