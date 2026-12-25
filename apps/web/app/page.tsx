'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  Check,
  Compass,
  Droplets,
  HeartHandshake,
  Landmark,
  Layers,
  ListChecks,
  MapPin,
  Mic,
  MoonStar,
  Play,
  Scale,
  ScrollText,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { getMadhabLabelLocalized, getPrayerNameLocalized, useI18n } from '@/lib/i18n';
import { SALAH_KIND_UR } from '@/lib/urdu-ui-map';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { CURATED_DAILY_AYAT, CURATED_DAILY_HADITHS } from '@/lib/adhkar-knowledge';
import { getHijriParts } from '@/lib/hijri-calendar';
import { getPrayerLabel } from '@/lib/salah-engine';
import { getTodayDhikrCounts, loadTasks, saveTasks } from '@/lib/storage';
import { SolarArcCanvas } from '@/components/salah/SolarArcCanvas';
import { DayTimelineRibbon } from '@/components/salah/DayTimelineRibbon';
import { SalahChronometer } from '@/components/salah/SalahChronometer';
import { Button } from '@/components/ui/button';
import { cn, formatClock } from '@/lib/utils';
import type { ObligatoryKey, TaskItem } from '@/lib/types';

export default function TodayPage() {
  const {
    mounted,
    now,
    dateKey,
    settings,
    todayLog,
    salahState,
    activePurityCycle,
    pendingQazaCount,
    markPrayer,
  } = useApp();
  const audio = useQuranAudio();
  const { isUr, lang, t } = useI18n();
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

  const dailyHadith = useMemo(() => {
    const dayIndex = Math.floor(now.getTime() / 86_400_000) % CURATED_DAILY_HADITHS.length;
    return CURATED_DAILY_HADITHS[dayIndex];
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
  const excused = Boolean(activePurityCycle);

  const eyebrowTone = excused
    ? 'text-sacred'
    : salahState.severity === 'forbidden'
    ? 'text-danger'
    : salahState.severity === 'makruh' || salahState.severity === 'warning'
    ? 'text-warn'
    : salahState.severity === 'preferred'
    ? 'text-sacred'
    : 'text-brass';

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
    { href: '/duas', title: t('duas'), ar: 'الأدعية', sub: isUr ? 'رزق، برکت، خوبصورتی اور نور · مسنون اور 40 ربنا دعائیں' : 'Rizq, Barakah, Beauty & Noor · Sahih, 40 Rabbana & Hisn', icon: ScrollText },
    { href: '/hadith', title: t('hadith'), ar: 'الحديث', sub: isUr ? '37,000 سے زائد مستند احادیث اور تشریحات' : '37,000+ records & 761 explained', icon: Scale },
    { href: '/masail', title: t('masail'), ar: 'المسائل', sub: isUr ? '61 مستند مسائل، 30 غلط فہمیاں اور زکوٰۃ کیلکولیٹر' : '61 verified rulings, 30 misconceptions & Zakat calculator', icon: Scale },
    { href: '/qiraat', title: t('qiraat'), ar: 'القراءات', sub: isUr ? '17 مخارج، تجوید، قراءات عشرہ اور تلفظ مشق' : '17 Makharij, Tajweed, 10 Qira’at & voice mirror', icon: Mic },
    { href: '/topics', title: t('topics'), ar: 'الحياة', sub: isUr ? '81 تفصیلی ابواب: نکاح، عقیدہ، اخلاقیات اور جدید مسائل' : '81 chapters: Marriage, Qur’an, Bioethics, Digital Ethics, Epistemology & More', icon: Layers },
    { href: '/knowledge', title: t('knowledge'), ar: 'التاريخ', sub: isUr ? '58 ابواب: سیرت، تاریخِ اسلام، مغالطے اور عالمیہ نصاب' : '58 chapters: Zero-to-Alim, Glossary, 24 Fallacies, Seerah & Renewal', icon: Landmark },
    { href: '/names', title: t('names'), ar: 'الأسماء', sub: isUr ? 'اللہ کے 99 خوبصورت نام اور معانی' : 'Asma al-Husna & contemplation', icon: MoonStar },
    { href: '/calendar', title: t('calendar'), ar: 'التقويم', sub: isUr ? 'رمضان، شوال، شعبان اور خاص ایام کے اذکار' : 'Ramadan, Shawwal, Sha’ban & Special Adhkar', icon: CalendarDays },
    ...(settings.showWomensFiqh !== false
      ? [{ href: '/purity', title: t('purity'), ar: 'الطهارة', sub: isUr ? 'حیض و نفاس، غسل اور درد میں آسانی کی دعائیں' : 'Hayd/Nifas auto-skip, Ghusl & pain duas', icon: Droplets }]
      : []),
    { href: '/tasks', title: t('tasks'), ar: 'العمل', sub: isUr ? 'نماز کے اوقات کے مطابق روزمرہ منصوبہ بندی' : 'Daily focus anchored around Salah', icon: ListChecks },
    { href: '/muhasabah', title: t('muhasabah'), ar: 'المحاسبة', sub: isUr ? 'ذاتی محاسبہ، توبہ اور اخلاقی جائزہ' : 'Private tawbah & 8 Akhlaq traits', icon: HeartHandshake },
    { href: '/sakinah', title: t('sakinah'), ar: 'السكينة', sub: isUr ? 'پرسکون سانس اور تدبر کا وقفہ' : 'Breathing rhythm & tadabbur flow', icon: Wind },
    { href: '/progress', title: t('progress'), ar: 'الاستقامة', sub: isUr ? 'سالانہ جائزہ اور استقامت کا ریکارڈ' : 'Real logged consistency on device', icon: TrendingUp },
  ];

  return (
    <div className="min-w-0 max-w-full">
      {/* ================================================================
          OPEN-CANVAS EDITORIAL MOBILE LAYOUT (Zero Box Soup!)
         ================================================================ */}
      <div className="space-y-8 md:hidden">
        {/* Borderless Full-Bleed Sky Hero */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative pt-2"
        >
          <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.18em]">
            <span className={cn('font-semibold', eyebrowTone)}>
              {mounted ? (excused ? `Excused · ${activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd'}` : salahState.shortBadge) : 'Salah'}
            </span>
            <Link href="/salah" className="inline-flex items-center gap-1 text-right text-muted">
              <MapPin className="h-3 w-3 shrink-0 text-brass" />
              <span className="break-words">{mounted ? settings.location.label.split(',')[0] : ''}</span>
            </Link>
          </div>

          <h1 className="mt-3 font-serif text-[clamp(2.9rem,12vw,3.9rem)] leading-[0.95] tracking-[-0.025em] text-ivory">
            {mounted
              ? excused
                ? t('restAndDhikr')
                : isUr
                ? SALAH_KIND_UR[salahState.kind]?.headline || salahState.headline
                : salahState.headline
              : 'أَلِيشَا'}
          </h1>
          {mounted && settings.userName && (
            <p className="mt-1.5 text-xs text-brass">
              {isUr ? `السلام علیکم، ${settings.userName}` : `Assalamu Alaikum, ${settings.userName}`}
            </p>
          )}

          <div className="mt-4">
            {mounted ? (
              <SalahChronometer
                remainingSeconds={salahState.remainingSeconds}
                windowStart={salahState.windowStart}
                windowEnd={salahState.targetEnd}
                nowMs={now.getTime()}
                timeZone={tz}
                hour12={settings.hour12}
                severity={salahState.severity}
                excused={excused}
                excusedLabel={activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd'}
                compact
              />
            ) : (
              <span className="font-mono text-3xl text-brass">--:--:--</span>
            )}
            {mounted && !excused && (
              <p className="mt-2 text-[11px] text-muted">
                {t('next')}: {getPrayerNameLocalized(salahState.nextPrayer, lang)} · {formatClock(salahState.nextPrayerTime, tz, settings.hour12)}
              </p>
            )}
          </div>

          <p className="mt-2 text-[11px] text-subtle">
            {dateLabel}{hijriLabel ? ` · ${hijriLabel}` : ''}
          </p>

          <div className="mt-4">
            {mounted && (
              <SolarArcCanvas salahState={salahState} timeZone={tz} hour12={settings.hour12} compact />
            )}
          </div>

          <div className="mt-4 flex gap-2.5">
            {excused ? (
              <Link href="/purity" className="flex-1">
                <Button variant="sacred" className="w-full">
                  <Droplets className="h-4 w-4" /> Pain Duas & Purity
                </Button>
              </Link>
            ) : mounted && salahState.currentPrayer ? (
              <Button
                variant={todayLog.prayed[salahState.currentPrayer] ? 'sacred' : 'primary'}
                className="flex-1"
                onClick={() => markPrayer(salahState.currentPrayer!)}
              >
                <Check className="h-4 w-4" />
                {todayLog.prayed[salahState.currentPrayer]
                  ? t('prayerLogged', { p: getPrayerNameLocalized(salahState.currentPrayer, lang) })
                  : t('markPrayed', { p: getPrayerNameLocalized(salahState.currentPrayer, lang) })}
              </Button>
            ) : (
              <Link href="/salah" className="flex-1">
                <Button variant="primary" className="w-full">
                  <Compass className="h-4 w-4" /> Prayer Times
                </Button>
              </Link>
            )}
            <Link href="/salah">
              <Button variant="outline" size="icon" className="h-10 w-10" aria-label="Qibla and prayer times">
                <Compass className="h-4 w-4 text-brass" />
              </Button>
            </Link>
          </div>
        </motion.section>

        {/* Open Hairline Prayer Ledger (Zero red card boxes!) */}
        <section className="divide-y divide-hairline/40 border-y border-hairline/55">
          {prayerList.map((p) => {
            const done = Boolean(todayLog.prayed[p.key]);
            const missed = !excused && salahState.missedSinceLastCheck.includes(p.key);
            return (
              <button
                key={p.key}
                onClick={() => markPrayer(p.key)}
                className="flex w-full items-center justify-between py-3 text-left transition-colors active:bg-brass/[0.05]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      excused
                        ? 'border-sacred/55 text-sacred'
                        : done
                        ? 'border-sacred bg-sacred text-sacred-contrast'
                        : missed
                        ? 'border-danger/70'
                        : 'border-hairline'
                    )}
                  >
                    {done && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className={cn('text-sm font-medium', done ? 'text-muted' : 'text-ivory')}>
                    {p.key === 'witr' ? (isUr ? 'وتر (واجب)' : 'Witr (Wajib)') : getPrayerNameLocalized(p.key, lang)}
                  </span>
                  {excused && <span className="text-[10px] text-sacred">excused</span>}
                  {missed && !done && <span className="font-mono text-[10px] text-danger">qaza</span>}
                </div>
                <span className="font-mono text-xs tabular-nums text-muted">
                  {mounted ? p.time : '--:--'}
                </span>
              </button>
            );
          })}
        </section>

        {/* Open Hairline Daily Pulse */}
        <section className="grid grid-cols-2 divide-x divide-hairline/45 border-b border-hairline/45 pb-6">
          <Link href="/dhikr" className="pr-4">
            <div className="text-[10px] uppercase tracking-[0.18em] text-brass">{t('adhkar')}</div>
            <div className="mt-1 font-serif text-4xl leading-none tabular-nums text-ivory">
              {mounted ? dhikrTotal : 0}
            </div>
            <div className="mt-1 text-[11px] text-muted">{t('countedToday')}</div>
          </Link>
          <Link href="/tasks" className={isUr ? 'pr-5' : 'pl-5'}>
            <div className="text-[10px] uppercase tracking-[0.18em] text-brass">{t('tasks')}</div>
            <div className="mt-1 font-serif text-4xl leading-none tabular-nums text-ivory">
              {completedTasks}/{tasks.length}
            </div>
            <div className="mt-1 text-[11px] text-muted">{t('completed')}</div>
          </Link>
        </section>

        {/* Open Editorial Verse of the Day (No rounded box!) */}
        <section className="space-y-4 border-b border-hairline/55 pb-8">
          <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em] text-brass">
            <span>{dailyAyah.surahName} {dailyAyah.surahNumber}:{dailyAyah.ayahRange}</span>
            <span className="text-muted">{dailyAyah.theme}</span>
          </div>
          <p className="font-arabic-script selectable text-right text-[27px] leading-[2.05] text-ivory">
            {dailyAyah.arabic}
          </p>
          <p className="selectable font-serif text-xl leading-snug text-ivory/95">
            {dailyAyah.translation}
          </p>
          <div className="flex gap-2.5 pt-1">
            <Button
              variant="primary"
              size="sm"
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
        </section>

        {/* Mobile Daily Hadith Learning */}
        <section className="space-y-2.5 border-t border-hairline/40 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.18em] text-sacred">
            <span>Daily Hadith · {dailyHadith.collection}</span>
            <span className="text-muted">{dailyHadith.grade}</span>
          </div>
          <p className="font-arabic-script selectable text-right text-xl leading-[2.0] text-ivory">
            {dailyHadith.arabic}
          </p>
          <p className="selectable font-serif text-lg leading-snug text-ivory/95">
            {dailyHadith.translation}
          </p>
          <p className="text-xs leading-relaxed text-muted">{dailyHadith.commentary}</p>
          <Link href="/hadith" className="inline-block text-xs text-brass hover:underline">
            Explore Hadith Library →
          </Link>
        </section>

        {/* Mobile Next Steps (Untruncated hairline rows!) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-brass">Next Steps</h2>
            <Link href="/tasks" className="text-[11px] text-muted">All tasks →</Link>
          </div>
          <div className="divide-y divide-hairline/40 border-t border-hairline/40">
            {tasks.slice(0, 3).map((t) => (
              <button
                key={t.id}
                onClick={() => toggleTask(t.id)}
                className="flex w-full items-start gap-3 py-3.5 text-left"
              >
                <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border', t.completed ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted')}>
                  {t.completed && <Check className="h-3 w-3" />}
                </span>
                <span className={cn('text-sm leading-snug', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                  {t.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* ================================================================
          OPEN-CANVAS DESKTOP EDITORIAL MONOGRAPH (BAARRO / BBF Inspired)
         ================================================================ */}
      <div className="hidden space-y-16 md:block">
        {/* Whisper-quiet top metadata rule */}
        <div className="flex items-center justify-between border-b border-hairline/45 pb-3 text-[11px] uppercase tracking-[0.2em] text-muted">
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

        {/* Monumental Hero (Inverted scale contrast: giant Serif H1, calm chronometer) */}
        <section className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0">
            <div className={cn('flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em]', eyebrowTone)}>
              <span className="h-[1px] w-7 bg-current opacity-70" />
              <span>
                {mounted ? (excused ? `Excused · ${activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd'}` : salahState.shortBadge) : 'Salah'}
              </span>
              {!excused && pendingQazaCount > 0 && (
                <span className="text-danger">· {pendingQazaCount} Qaza</span>
              )}
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 font-serif text-[clamp(4rem,7vw,6.2rem)] leading-[0.92] tracking-[-0.03em] text-ivory"
            >
              {mounted
                ? excused
                  ? t('restAndDhikr')
                  : isUr
                  ? SALAH_KIND_UR[salahState.kind]?.headline || salahState.headline
                  : salahState.headline
                : 'أَلِيشَا'}
            </motion.h1>

            <div className="mt-6">
              {mounted ? (
                <SalahChronometer
                  remainingSeconds={salahState.remainingSeconds}
                  windowStart={salahState.windowStart}
                  windowEnd={salahState.targetEnd}
                  nowMs={now.getTime()}
                  timeZone={tz}
                  hour12={settings.hour12}
                  severity={salahState.severity}
                  excused={excused}
                  excusedLabel={activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd'}
                />
              ) : (
                <span className="font-mono text-4xl text-brass">--:--:--</span>
              )}
              {mounted && !excused && (
                <div className="mt-2.5 text-xs text-muted">
                  {t('next')}: <span className="text-ivory/90">{getPrayerNameLocalized(salahState.nextPrayer, lang)} · {formatClock(salahState.nextPrayerTime, tz, settings.hour12)}</span>
                </div>
              )}
            </div>

            <p className={cn('mt-6 max-w-xl text-sm leading-relaxed text-muted', isUr ? 'border-r border-brass/55 pr-4' : 'border-l border-brass/55 pl-4')}>
              {mounted
                ? excused
                  ? t('excusedNote')
                  : isUr
                  ? SALAH_KIND_UR[salahState.kind]?.fiqhNote || salahState.fiqhNote
                  : salahState.fiqhNote
                : ''}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {excused ? (
                <Link href="/purity">
                  <Button variant="sacred" size="lg">
                    <Droplets className="h-4 w-4" />
                    {t('periodCareDuas')}
                  </Button>
                </Link>
              ) : (
                mounted && salahState.currentPrayer && (
                  <Button
                    variant={todayLog.prayed[salahState.currentPrayer] ? 'sacred' : 'primary'}
                    size="lg"
                    onClick={() => markPrayer(salahState.currentPrayer!)}
                  >
                    <Check className="h-4 w-4" />
                    {todayLog.prayed[salahState.currentPrayer]
                      ? t('prayerLogged', { p: getPrayerNameLocalized(salahState.currentPrayer, lang) })
                      : t('markPrayed', { p: getPrayerNameLocalized(salahState.currentPrayer, lang) })}
                  </Button>
                )
              )}
              <Link href="/salah">
                <Button variant="outline" size="lg">
                  <Compass className="h-4 w-4 text-brass" />
                  {t('timesQiblaQaza')}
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

        {/* Live 24-Hour Day Timeline Ribbon */}
        <section className="border-y border-hairline/45 py-6">
          <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-subtle">
            <span>{t('solarDayCycle')} · {getMadhabLabelLocalized(settings.madhab, lang)} {t('boundaries')}</span>
            <span className="font-mono text-ivory">
              {excused ? t('excused') : `${completedPrayers}/6 ${t('logged')}`}
            </span>
          </div>
          {mounted && (
            <DayTimelineRibbon salahState={salahState} now={now} timeZone={tz} hour12={settings.hour12} />
          )}

          <div className="mt-5 grid grid-cols-6 divide-x divide-hairline/35 border-t border-hairline/35 pt-4">
            {prayerList.map((p) => {
              const done = Boolean(todayLog.prayed[p.key]);
              const missed = !excused && salahState.missedSinceLastCheck.includes(p.key);
              const isCur = !excused && salahState.currentPrayer === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => markPrayer(p.key)}
                  className="group flex min-w-0 flex-col items-start px-3 py-1 text-left transition-colors hover:bg-brass/[0.04]"
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className={cn('text-xs font-semibold', isCur ? 'text-brass' : 'text-ivory')}>
                      {p.key === 'witr' ? 'Witr' : getPrayerLabel(p.key)}
                    </span>
                    {done && <Check className="h-3.5 w-3.5 shrink-0 text-sacred" />}
                    {!done && missed && <span className="text-[9.5px] font-medium text-danger">qaza</span>}
                  </div>
                  <span className="mt-1 font-mono text-[11px] tabular-nums text-muted">
                    {mounted ? p.time : '--:--'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Open Borderless Verse of the Day Spread (Matches Adhkar & Tasks columns!) */}
        <section className="grid items-start gap-12 lg:grid-cols-[1.45fr_0.95fr]">
          <div className="min-w-0 space-y-6 border-t border-brass/50 pt-7">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brass">
                {t('verseOfTheDay')} · {dailyAyah.surahName} {dailyAyah.surahNumber}:{dailyAyah.ayahRange}
              </span>
              <span className="text-xs text-muted">{dailyAyah.theme}</span>
            </div>

            <p className="font-arabic-script selectable text-right text-[clamp(1.9rem,3.1vw,2.75rem)] leading-[2.1] text-ivory">
              {dailyAyah.arabic}
            </p>
            <p className="selectable font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-snug text-ivory/95">
              {dailyAyah.translation}
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              {dailyAyah.whyItMatters}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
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

            {/* Daily Hadith Learning (Desktop) */}
            <div className="mt-8 space-y-3 border-t border-hairline/45 pt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sacred">
                  {t('dailyHadith')} · {dailyHadith.collection} #{dailyHadith.hadithNumber}
                </span>
                <span className="text-xs text-muted">{dailyHadith.grade}</span>
              </div>
              <p className="font-arabic-script selectable text-right text-2xl leading-[2.05] text-ivory">
                {dailyHadith.arabic}
              </p>
              <p className="selectable font-serif text-xl leading-snug text-ivory/95">
                {dailyHadith.translation}
              </p>
              <p className="max-w-2xl text-sm leading-relaxed text-muted">
                {dailyHadith.commentary}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/hadith" className="text-xs font-medium text-brass hover:underline">
                  Open Hadith Library →
                </Link>
                <span className="font-mono text-[10.5px] text-subtle">
                  {dailyHadith.narrator}
                </span>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-8 border-t border-hairline/50 pt-7">
            <div className="border-b border-hairline/45 pb-7">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                  {t('todaysAdhkar')}
                </span>
                <Link href="/dhikr" className="text-xs text-muted hover:text-brass">
                  {t('openTasbih')}
                </Link>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-serif text-6xl leading-none tabular-nums text-ivory">
                  {mounted ? dhikrTotal : 0}
                </span>
                <span className="text-xs text-muted">{t('countedToday')}</span>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                  {t('focusTasks')} · {completedTasks}/{tasks.length}
                </span>
                <Link href="/tasks" className="text-xs text-muted hover:text-brass">
                  {t('manage')}
                </Link>
              </div>
              <div className="divide-y divide-hairline/40">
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

        {/* BAARRO-Inspired Full-Width Hairline Directory (Zero Card Soup!) */}
        <section>
          <div className="mb-3 flex items-center gap-3">
            <span className="h-[1px] w-8 bg-brass/75" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brass">
              {t('directory')}
            </h2>
          </div>
          <div className="divide-y divide-hairline/40 border-y border-hairline/55">
            {exploreItems.map((tile, idx) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className="group relative flex items-center justify-between gap-6 px-2 py-4 transition-colors hover:bg-brass/[0.04]"
                >
                  <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[2px] origin-center scale-y-0 rounded-full bg-brass transition-transform duration-300 ease-out group-hover:scale-y-100" />
                  <div className="flex min-w-0 items-center gap-5">
                    <span className="w-6 shrink-0 font-mono text-[11px] text-subtle group-hover:text-brass transition-colors">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Icon className="h-4 w-4 shrink-0 text-brass/80 group-hover:text-brass transition-colors" />
                    <div className="min-w-0">
                      <div className="font-serif text-2xl leading-tight text-ivory group-hover:translate-x-1 transition-transform duration-200">
                        {tile.title}
                      </div>
                      <div className="mt-0.5 text-xs leading-snug text-muted lg:hidden">
                        {tile.sub}
                      </div>
                    </div>
                    <span className="hidden text-xs leading-snug text-muted lg:inline">
                      — {tile.sub}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-5">
                    <span className="font-arabic text-2xl leading-none text-brass/80 group-hover:text-brass transition-colors">
                      {tile.ar}
                    </span>
                    <span className="font-mono text-sm text-subtle transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brass">
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
