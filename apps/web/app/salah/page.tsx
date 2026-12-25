'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  AlertTriangle,
  Archive,
  Ban,
  Bell,
  Check,
  Compass,
  Droplets,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { getMadhabLabelLocalized, getPrayerNameLocalized, useI18n } from '@/lib/i18n';
import {
  isNativeAndroid,
  openNativeNotificationSettings,
  requestNativeNotificationPermissions,
  setNativeLiveNotification,
} from '@/lib/native-bridge';
import { getHijriParts } from '@/lib/hijri-calendar';
import {
  getMadhabMeta,
  getPrayerLabel,
  PRESET_LOCATIONS,
} from '@/lib/salah-engine';
import {
  addQazaEntry,
  bulkSetQazaUmriDays,
  completeQazaEntry,
  EMPTY_UMRI,
  loadQazaUmri,
  logQazaUmriDone,
  OBLIGATORY_KEYS,
  reopenQazaEntry,
  updateQazaUmriRemaining,
} from '@/lib/storage';
import { SolarArcCanvas } from '@/components/salah/SolarArcCanvas';
import { DayTimelineRibbon } from '@/components/salah/DayTimelineRibbon';
import { QiblaCompass } from '@/components/salah/QiblaCompass';
import { SalahChronometer } from '@/components/salah/SalahChronometer';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn, formatClock } from '@/lib/utils';
import type { ObligatoryKey, QazaUmriCounts } from '@/lib/types';

export default function SalahPage() {
  const {
    mounted,
    now,
    settings,
    todayLog,
    salahState,
    qazaLedger,
    activePurityCycle,
    dateKey,
    markPrayer,
    updateSettings,
    refreshLocationFromGps,
    refreshAll,
  } = useApp();
  const { isUr, lang, t } = useI18n();
  const [locating, setLocating] = useState(false);
  const [qazaTab, setQazaTab] = useState<'pending' | 'archive'>('pending');
  const [umri, setUmri] = useState<QazaUmriCounts>(EMPTY_UMRI);
  const [showUmriSetup, setShowUmriSetup] = useState(false);
  const [bulkYears, setBulkYears] = useState(0);
  const [bulkMonths, setBulkMonths] = useState(0);
  const [bulkDays, setBulkDays] = useState(0);
  const [manualDate, setManualDate] = useState('');
  const [manualPrayer, setManualPrayer] = useState<ObligatoryKey>('fajr');

  useEffect(() => {
    if (!mounted) return;
    setManualDate(dateKey);
    const sync = () => setUmri(loadQazaUmri());
    sync();
    window.addEventListener('alisha:salah-changed', sync);
    return () => window.removeEventListener('alisha:salah-changed', sync);
  }, [mounted, dateKey]);

  const handleGps = async () => {
    setLocating(true);
    const ok = await refreshLocationFromGps();
    setLocating(false);
    if (ok) toast.success('Location saved — kept even if GPS is turned off later');
    else toast.error('Could not read GPS — keeping your last saved location');
  };

  const togglePhoneShadeTimer = async () => {
    const nextOn = !settings.notifications.liveShadeCountdown;
    if (nextOn) {
      const perm = await requestNativeNotificationPermissions();
      if (!perm.granted) {
        toast.error('Allow notifications so the Salah timer can appear in your phone’s notification center.');
        if (isNativeAndroid()) openNativeNotificationSettings();
        return;
      }
      updateSettings({
        ...settings,
        notifications: { ...settings.notifications, liveShadeCountdown: true },
      });
      await setNativeLiveNotification(true);
      toast.success(
        isNativeAndroid()
          ? 'Live Salah countdown active in your phone’s notification center'
          : 'Live Salah countdown enabled in browser notification center'
      );
      return;
    }
    updateSettings({
      ...settings,
      notifications: { ...settings.notifications, liveShadeCountdown: false },
    });
    await setNativeLiveNotification(false);
    toast('Removed Salah timer from notification center');
  };

  const sch = salahState.schedule;
  const tz = settings.location.timeZone;

  const scheduleRows: { key: ObligatoryKey; label: string; entry: string; end: string; rakahs: string }[] = [
    { key: 'fajr', label: 'Fajr', entry: formatClock(sch.fajr, tz, settings.hour12), end: formatClock(sch.sunrise, tz, settings.hour12), rakahs: '2 Sunnah · 2 Fard' },
    { key: 'dhuhr', label: 'Dhuhr', entry: formatClock(sch.dhuhr, tz, settings.hour12), end: formatClock(sch.asr, tz, settings.hour12), rakahs: '4 Sunnah · 4 Fard · 2 Sunnah' },
    { key: 'asr', label: 'Asr', entry: formatClock(sch.asr, tz, settings.hour12), end: formatClock(sch.maghrib, tz, settings.hour12), rakahs: settings.madhab === 'hanafi' ? '4 Fard · 2× Shadow' : '4 Fard · 1× Shadow' },
    { key: 'maghrib', label: 'Maghrib', entry: formatClock(sch.maghrib, tz, settings.hour12), end: formatClock(sch.isha, tz, settings.hour12), rakahs: '3 Fard · 2 Sunnah' },
  ];

  const pendingQaza = qazaLedger.filter((i) => !i.completedAt);
  const completedQaza = qazaLedger.filter((i) => Boolean(i.completedAt));
  const hijriToday = mounted ? getHijriParts(now, settings.hijriOffsetDays || 0) : null;
  const umriTotalRemaining = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.remaining[k] || 0), 0);
  const umriTotalDone = OBLIGATORY_KEYS.reduce((s, k) => s + (umri.completed[k] || 0), 0);
  const dailyPace = Math.max(1, settings.qazaDailyTarget || 1);
  const umriEtaDays = Math.ceil(umriTotalRemaining / dailyPace);

  const bannerTone =
    salahState.severity === 'forbidden'
      ? 'border-danger/60 bg-danger/12'
      : salahState.severity === 'makruh' || salahState.severity === 'warning'
      ? 'border-warn/60 bg-warn/12'
      : salahState.severity === 'preferred'
      ? 'border-sacred/50 bg-sacred/12'
      : 'border-brass/40 bg-surface';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Editorial Header + Location Controls */}
      <EditorialHeader
        eyebrow={
          mounted
            ? `${sch.methodLabel} · ${getMadhabMeta(settings.madhab).label}${hijriToday ? ` · ${hijriToday.formatted}` : ''}`
            : 'Salah prayer windows'
        }
        title={t('salah')}
        arabicWatermark="الصلاة"
        rightSlot={
          <>
            <Button variant="subtle" size="sm" onClick={handleGps} disabled={locating}>
              {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5 text-brass" />}
              {locating ? 'Locating…' : 'Update GPS'}
            </Button>
            <select
              aria-label="Select city preset"
              value={PRESET_LOCATIONS.find((l) => l.label === settings.location.label)?.label || ''}
              onChange={(e) => {
                const found = PRESET_LOCATIONS.find((l) => l.label === e.target.value);
                if (found) {
                  updateSettings({ ...settings, location: { ...found, updatedAt: new Date().toISOString() } });
                  toast.success(`Switched to ${found.label}`);
                }
              }}
              className="h-8 max-w-full rounded-full border border-hairline bg-raised px-3 text-xs text-ivory focus:border-brass focus:outline-none"
            >
              {!PRESET_LOCATIONS.some((l) => l.label === settings.location.label) && (
                <option value="">{settings.location.label}</option>
              )}
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc.label} value={loc.label}>
                  {loc.label}
                </option>
              ))}
            </select>
            <Button
              variant={settings.notifications.liveShadeCountdown ? 'primary' : 'outline'}
              size="sm"
              onClick={togglePhoneShadeTimer}
              title="Keep the live Salah countdown timer inside your phone's notification center (never inside the app screen)"
            >
              <Bell className="h-3.5 w-3.5" />
              {settings.notifications.liveShadeCountdown
                ? 'Notification Timer On'
                : 'Show Timer in Notifications'}
            </Button>
          </>
        }
      />

      {/* 4-Madhhab Filter & Exact Location Coordinates Strip */}
      <div className="instrument-card flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['hanafi', 'shafi', 'maliki', 'hanbali'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                updateSettings({ ...settings, madhab: m });
                toast.success(`Switched timings to ${getMadhabMeta(m).label}`);
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                settings.madhab === m
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline text-muted hover:text-ivory'
              )}
            >
              {getMadhabLabelLocalized(m, lang)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          <span>
            Asr: <strong className="text-ivory">{getMadhabMeta(settings.madhab).asrRule}</strong>
          </span>
          <span>
            Witr: <strong className="text-ivory">{getMadhabMeta(settings.madhab).witrStatus}</strong>
          </span>
          {mounted && (
            <span className="font-mono text-[10.5px] text-subtle">
              {settings.location.lat.toFixed(4)}°, {settings.location.lon.toFixed(4)}°
            </span>
          )}
        </div>
      </div>

      {/* Calm Period / Post-Natal Excused Banner */}
      {mounted && activePurityCycle && (
        <CraftSurface className="border-sacred/45 bg-sacred/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Droplets className="mt-0.5 h-5 w-5 shrink-0 text-sacred" />
              <div>
                <div className="text-sm font-semibold text-ivory">
                  Salah Automatically Excused · {activePurityCycle.kind === 'nifas' ? 'Post-Natal (Nifas)' : 'Menstruation (Hayd)'}
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  Zero Qaza is owed for these prayers (Sahih al-Bukhari 321). Dhikr, Duas, Istighfar, and listening to Qur’an remain deeply rewarded.
                </p>
              </div>
            </div>
            <Link href="/purity">
              <Button variant="sacred" size="xs">
                Manage & Pain Duas →
              </Button>
            </Link>
          </div>
        </CraftSurface>
      )}

      {/* Full-Day Live Timeline Ribbon */}
      {mounted && (
        <CraftSurface className="p-4 sm:p-5">
          <DayTimelineRibbon salahState={salahState} now={now} timeZone={tz} hour12={settings.hour12} />
        </CraftSurface>
      )}

      {/* Live Status Banner + Solar Arc */}
      <section className={cn('instrument-card rounded-3xl border p-5 sm:p-7', bannerTone)}>
        <div className="grid items-center gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]">
              {salahState.severity === 'forbidden' ? (
                <Ban className="h-4 w-4 text-danger" />
              ) : salahState.severity === 'makruh' || salahState.severity === 'warning' ? (
                <AlertTriangle className="h-4 w-4 text-warn" />
              ) : (
                <Compass className="h-4 w-4 text-brass" />
              )}
              <span
                className={cn(
                  salahState.severity === 'forbidden'
                    ? 'text-danger'
                    : salahState.severity === 'makruh' || salahState.severity === 'warning'
                    ? 'text-warn'
                    : salahState.severity === 'preferred'
                    ? 'text-sacred'
                    : 'text-brass'
                )}
              >
                {mounted ? salahState.headline : 'Calculating…'}
              </span>
            </div>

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
                  excused={Boolean(activePurityCycle)}
                  excusedLabel={activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd'}
                />
              ) : (
                <div className="font-mono text-5xl font-semibold text-ivory">--:--:--</div>
              )}
            </div>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ivory/85">
              {mounted ? salahState.fiqhNote : ''}
            </p>

            {/* Explicit Qaza & Nafl Validity Indicators */}
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span
                className={cn(
                  'rounded-full border px-3 py-1 font-medium',
                  salahState.qazaAllowed
                    ? 'border-sacred/45 bg-sacred/15 text-sacred'
                    : 'border-danger/50 bg-danger/15 text-danger'
                )}
              >
                Qaza: {salahState.qazaAllowed ? 'Valid now' : 'Invalid now'}
              </span>
              <span
                className={cn(
                  'rounded-full border px-3 py-1 font-medium',
                  salahState.naflAllowed
                    ? 'border-sacred/45 bg-sacred/15 text-sacred'
                    : 'border-warn/50 bg-warn/15 text-warn'
                )}
              >
                Nafl: {salahState.naflAllowed ? 'Allowed now' : 'Avoid / Forbidden'}
              </span>
              <span className="rounded-full border border-hairline/70 bg-raised/60 px-3 py-1 text-muted">
                Saved: {settings.location.source.toUpperCase()} · {settings.location.timeZone}
              </span>
            </div>
          </div>

          {mounted && <SolarArcCanvas salahState={salahState} timeZone={tz} hour12={settings.hour12} />}
        </div>
      </section>

      {/* Main Grid: Prayer Checklist + Qibla & Forbidden Windows (items-start stops stretching!) */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
        {/* Daily Prayer Times & Check-off */}
        <section className="instrument-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl text-ivory">Today’s Windows</h2>
            <span className="font-mono text-xs text-muted">{dateKey}</span>
          </div>

          <div className="space-y-2">
            {scheduleRows.map((row) => {
              const done = Boolean(todayLog.prayed[row.key]);
              const isCurrent = salahState.currentPrayer === row.key;
              const isMissed = salahState.missedSinceLastCheck.includes(row.key);
              return (
                <div
                  key={row.key}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-colors',
                    done
                      ? 'border-sacred/45 bg-sacred/10'
                      : isMissed
                      ? 'border-danger/50 bg-danger/10'
                      : isCurrent
                      ? 'border-brass/60 bg-brass/10'
                      : 'border-hairline/60 bg-raised/35'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-ivory">{row.label}</span>
                      {isCurrent && !done && (
                        <span className="rounded-full bg-brass px-2 py-0.5 text-[10px] font-semibold text-brass-contrast">
                          Active
                        </span>
                      )}
                      {isMissed && !done && (
                        <span className="rounded-full bg-danger px-2 py-0.5 text-[10px] font-semibold text-danger-contrast">
                          Missed → Qaza
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">{row.rakahs}</div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-semibold text-ivory">{mounted ? row.entry : '--:--'}</div>
                      <div className="text-[11px] text-subtle">ends {mounted ? row.end : '--:--'}</div>
                    </div>
                    <button
                      onClick={() => markPrayer(row.key)}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-95',
                        done
                          ? 'border-sacred bg-sacred text-sacred-contrast'
                          : 'border-hairline bg-surface text-muted hover:border-brass hover:text-brass'
                      )}
                      aria-label={done ? `Unmark ${row.label}` : `Mark ${row.label} prayed`}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Combined Isha & Witr Night Window (Valid all night until Fajr across all 4 Madhhabs!) */}
            {(() => {
              const ishaDone = Boolean(todayLog.prayed.isha);
              const witrDone = Boolean(todayLog.prayed.witr);
              const bothDone = ishaDone && witrDone;
              const isCurrent = salahState.currentPrayer === 'isha';
              const mMeta = getMadhabMeta(settings.madhab);
              return (
                <div
                  className={cn(
                    'space-y-3 rounded-2xl border px-4 py-3.5 transition-colors',
                    bothDone
                      ? 'border-sacred/45 bg-sacred/10'
                      : isCurrent
                      ? 'border-brass/60 bg-brass/10'
                      : 'border-hairline/60 bg-raised/35'
                  )}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-ivory">Isha &amp; Witr</span>
                        {isCurrent && !bothDone && (
                          <span className="rounded-full bg-brass px-2 py-0.5 text-[10px] font-semibold text-brass-contrast">
                            Active
                          </span>
                        )}
                        <span className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-[10px] font-medium text-sacred">
                          Valid till Fajr
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        4 Fard · 2 Sunnah · Witr: {mMeta.witrStatus}
                      </div>
                      <div className="mt-1 text-[11px] text-subtle">
                        {mMeta.ishaPreferredNote}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-semibold text-ivory">
                        {mounted ? formatClock(sch.isha, tz, settings.hour12) : '--:--'}
                      </div>
                      <div className="text-[11px] text-subtle">
                        until {mounted ? formatClock(sch.nextFajr, tz, settings.hour12) : '--:--'}
                      </div>
                      <div className="text-[10px] text-muted">
                        pref. {mounted ? formatClock(sch.islamicMidnight, tz, settings.hour12) : '--:--'}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t border-hairline/40 pt-2.5">
                    <button
                      type="button"
                      onClick={() => markPrayer('isha')}
                      className={cn(
                        'flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-colors active:scale-[0.98]',
                        ishaDone
                          ? 'border-sacred bg-sacred text-sacred-contrast font-semibold'
                          : 'border-hairline bg-surface text-ivory hover:border-brass'
                      )}
                    >
                      <Check className="h-3.5 w-3.5" /> {ishaDone ? 'Isha Prayed' : 'Mark Isha'}
                    </button>
                    <button
                      type="button"
                      onClick={() => markPrayer('witr')}
                      className={cn(
                        'flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-colors active:scale-[0.98]',
                        witrDone
                          ? 'border-sacred bg-sacred text-sacred-contrast font-semibold'
                          : 'border-hairline bg-surface text-ivory hover:border-brass'
                      )}
                    >
                      <Check className="h-3.5 w-3.5" /> {witrDone ? 'Witr Prayed' : 'Mark Witr'}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-hairline/55 pt-4 text-xs sm:grid-cols-4">
            {[
              { label: 'Sunrise', time: formatClock(sch.sunrise, tz, settings.hour12) },
              { label: 'Ishraq Opens', time: formatClock(sch.ishraqEnd, tz, settings.hour12) },
              { label: 'Islamic Midnight', time: formatClock(sch.islamicMidnight, tz, settings.hour12) },
              { label: 'Tahajjud (1/3)', time: formatClock(sch.lastThirdStart, tz, settings.hour12) },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-hairline/50 bg-raised/30 px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-subtle">{m.label}</div>
                <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ivory">
                  {mounted ? m.time : '--:--'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Stack: Qibla Dial + 3 Forbidden Windows */}
        <div className="flex flex-col gap-5">
          {/* Survey-Grade Qibla Compass + Sun Check Verification */}
          <CraftSurface className="rounded-3xl p-5 sm:p-6">
            <QiblaCompass
              lat={settings.location.lat}
              lon={settings.location.lon}
              now={now}
              locationLabel={settings.location.label}
            />
          </CraftSurface>

          {/* 3 Prohibited Hanafi Windows Reference */}
          <section className="instrument-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-serif text-xl text-ivory">Three Forbidden Windows ({settings.madhab.charAt(0).toUpperCase() + settings.madhab.slice(1)})</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              During these transitions, all salah — Fard, Wajib Witr, Qaza, and Nafl — is invalid (Sahih Muslim 831), with one exception: today’s Asr during Isfirar.
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-xl border border-danger/35 bg-danger/10 p-3">
                <div className="flex justify-between font-medium text-danger">
                  <span>1. Sunrise (Tulu’)</span>
                  <span className="font-mono tabular-nums">
                    {mounted ? `${formatClock(sch.sunrise, tz, settings.hour12)} – ${formatClock(sch.ishraqEnd, tz, settings.hour12)}` : '--:--'}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-danger/35 bg-danger/10 p-3">
                <div className="flex justify-between font-medium text-danger">
                  <span>2. Solar Noon (Istiwa’ / Zawal)</span>
                  <span className="font-mono tabular-nums">
                    {mounted ? `${formatClock(sch.zawalStart, tz, settings.hour12)} – ${formatClock(sch.dhuhr, tz, settings.hour12)}` : '--:--'}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-warn/40 bg-warn/10 p-3">
                <div className="flex justify-between font-medium text-warn">
                  <span>3. Pre-Sunset (Isfirar)</span>
                  <span className="font-mono tabular-nums">
                    {mounted ? `${formatClock(sch.isfirarStart, tz, settings.hour12)} – ${formatClock(sch.maghrib, tz, settings.hour12)}` : '--:--'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ivory/80">
                  Only today’s Asr Fard may be prayed here (Makruh Tahrimi). Old Qaza & Nafl remain invalid.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Qaza-e-Umri (Lifetime Backlog Tracker — All 6 Prayers, Never Deleted) */}
      <CraftSurface className="rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Qaza-e-Umri (Lifetime Backlog)</h2>
            <p className="mt-0.5 text-xs text-muted">
              Tracks all 6 obligatory prayers (including Wajib Witr). Cleared prayers increment permanently — history is never erased.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-brass/40 bg-brass/10 px-3 py-1 font-mono text-xs text-brass">
              {umriTotalRemaining.toLocaleString()} left · {umriTotalDone.toLocaleString()} cleared
            </span>
            <Button variant="subtle" size="xs" onClick={() => setShowUmriSetup((v) => !v)}>
              {showUmriSetup ? 'Hide Setup' : 'Bulk Setup'}
            </Button>
          </div>
        </div>

        {showUmriSetup && (
          <div className="rounded-2xl border border-hairline/70 bg-raised/45 p-4 space-y-3">
            <div className="text-xs text-muted">
              Estimate past missed days (applied equally to all 6 prayers). Or adjust individual prayers directly below.
            </div>
            <div className="flex flex-wrap items-end gap-3 text-xs text-muted">
              <label htmlFor="umri-bulk-years">
                Years
                <input
                  id="umri-bulk-years"
                  name="umri-bulk-years"
                  type="number"
                  min={0}
                  max={60}
                  value={bulkYears}
                  onChange={(e) => setBulkYears(Math.max(0, Number(e.target.value) || 0))}
                  className="ml-2 h-9 w-16 rounded-xl border border-hairline bg-deep px-2 font-mono text-ivory"
                />
              </label>
              <label htmlFor="umri-bulk-months">
                Months
                <input
                  id="umri-bulk-months"
                  name="umri-bulk-months"
                  type="number"
                  min={0}
                  max={11}
                  value={bulkMonths}
                  onChange={(e) => setBulkMonths(Math.max(0, Number(e.target.value) || 0))}
                  className="ml-2 h-9 w-16 rounded-xl border border-hairline bg-deep px-2 font-mono text-ivory"
                />
              </label>
              <label htmlFor="umri-bulk-days">
                Days
                <input
                  id="umri-bulk-days"
                  name="umri-bulk-days"
                  type="number"
                  min={0}
                  max={30}
                  value={bulkDays}
                  onChange={(e) => setBulkDays(Math.max(0, Number(e.target.value) || 0))}
                  className="ml-2 h-9 w-16 rounded-xl border border-hairline bg-deep px-2 font-mono text-ivory"
                />
              </label>
              <Button
                variant="primary"
                size="xs"
                onClick={() => {
                  const total = bulkYears * 365 + bulkMonths * 30 + bulkDays;
                  setUmri(bulkSetQazaUmriDays(total));
                  setShowUmriSetup(false);
                  toast.success(`Set Qaza-e-Umri remaining to ${total.toLocaleString()} per prayer`);
                }}
              >
                Apply ({(bulkYears * 365 + bulkMonths * 30 + bulkDays).toLocaleString()} each)
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {OBLIGATORY_KEYS.map((k) => {
            const rem = umri.remaining[k] || 0;
            const done = umri.completed[k] || 0;
            return (
              <div key={k} className="rounded-2xl border border-hairline/65 bg-raised/35 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ivory">{k === 'witr' ? 'Witr' : getPrayerLabel(k)}</span>
                  <span className="font-mono text-[10px] text-sacred">+{done}</span>
                </div>
                <input
                  id={`umri-rem-${k}`}
                  name={`umri-rem-${k}`}
                  type="number"
                  min={0}
                  aria-label={`${k} remaining Qaza-e-Umri`}
                  value={rem}
                  onChange={(e) => setUmri(updateQazaUmriRemaining(k, Number(e.target.value) || 0))}
                  className="h-9 w-full rounded-xl border border-hairline/60 bg-deep px-2 text-center font-mono text-sm font-semibold text-ivory focus:border-brass focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    variant={salahState.qazaAllowed && rem > 0 ? 'sacred' : 'subtle'}
                    size="xs"
                    className="min-w-0 flex-1 px-2"
                    disabled={!salahState.qazaAllowed || rem <= 0}
                    onClick={() => {
                      setUmri(logQazaUmriDone(k, 1));
                      toast.success(`Logged 1 Qaza ${k === 'witr' ? 'Witr' : getPrayerLabel(k)}`);
                    }}
                  >
                    {!salahState.qazaAllowed ? 'Locked' : rem > 0 ? '-1 Prayed' : 'Clear'}
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    className="shrink-0 px-2.5 font-mono"
                    aria-label={`Add 1 missed ${k === 'witr' ? 'Witr' : getPrayerLabel(k)}`}
                    onClick={() => {
                      setUmri(updateQazaUmriRemaining(k, rem + 1));
                      toast(`Added +1 missed ${k === 'witr' ? 'Witr' : getPrayerLabel(k)}`);
                    }}
                  >
                    +1
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {umriTotalRemaining > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/45 pt-3 text-xs text-muted">
            <span>
              At your daily pace of <strong className="text-ivory">{dailyPace}</strong> makeup prayer{dailyPace === 1 ? '' : 's'}/day (adjustable in Settings):
            </span>
            <span className="font-mono text-brass">
              Estimated completion in ~{umriEtaDays.toLocaleString()} day{umriEtaDays === 1 ? '' : 's'}
            </span>
          </div>
        )}
      </CraftSurface>

      {/* Daily Qaza Ledger (Non-Deleting: Pending + Completed Archive) */}
      <CraftSurface className="rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Qaza Ledger & Permanent Archive</h2>
            <p className="mt-0.5 text-xs text-muted">
              Missed prayers roll here automatically across missed days. Completed entries move to Archive — nothing is deleted.
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setQazaTab('pending')}
              className={cn(
                'rounded-full border px-3 py-1 font-mono text-xs',
                qazaTab === 'pending'
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline text-muted hover:text-ivory'
              )}
            >
              Pending ({pendingQaza.length})
            </button>
            <button
              onClick={() => setQazaTab('archive')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-xs',
                qazaTab === 'archive'
                  ? 'border-sacred bg-sacred text-sacred-contrast font-semibold'
                  : 'border-hairline text-muted hover:text-ivory'
              )}
            >
              <Archive className="h-3 w-3" /> Archive ({completedQaza.length})
            </button>
          </div>
        </div>

        {/* Manual Past Missed Entry */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-hairline/55 bg-raised/35 p-3 text-xs">
          <span className="text-muted">Log missed prayer:</span>
          <input
            id="qaza-manual-date"
            name="qaza-manual-date"
            type="date"
            aria-label="Missed prayer date"
            value={manualDate}
            onChange={(e) => setManualDate(e.target.value)}
            className="h-8 rounded-lg border border-hairline bg-deep px-2 font-mono text-ivory"
          />
          <select
            id="qaza-manual-prayer"
            name="qaza-manual-prayer"
            aria-label="Missed prayer name"
            value={manualPrayer}
            onChange={(e) => setManualPrayer(e.target.value as ObligatoryKey)}
            className="h-8 rounded-lg border border-hairline bg-deep px-2 text-ivory"
          >
            {OBLIGATORY_KEYS.map((k) => (
              <option key={k} value={k}>
                {k === 'witr' ? 'Witr (Wajib)' : getPrayerLabel(k)}
              </option>
            ))}
          </select>
          <Button
            variant="subtle"
            size="xs"
            onClick={() => {
              if (!manualDate) return;
              addQazaEntry(manualDate, manualPrayer, 'manual');
              refreshAll();
              toast.success(`Added ${getPrayerLabel(manualPrayer)} (${manualDate}) to Qaza ledger`);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Add Entry
          </Button>
        </div>

        {qazaTab === 'pending' ? (
          pendingQaza.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-hairline/70 px-4 py-6 text-center text-sm text-muted">
              No pending Qaza prayers in the daily ledger.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {pendingQaza.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-ivory">{item.prayer === 'witr' ? 'Witr (Wajib)' : getPrayerLabel(item.prayer)}</div>
                    <div className="font-mono text-[11px] text-muted">{item.date} · {item.reason}</div>
                  </div>
                  <Button
                    variant={salahState.qazaAllowed ? 'sacred' : 'subtle'}
                    size="xs"
                    disabled={!salahState.qazaAllowed}
                    onClick={() => {
                      completeQazaEntry(item.id);
                      refreshAll();
                      toast.success(`Archived cleared Qaza: ${getPrayerLabel(item.prayer)} (${item.date})`);
                    }}
                  >
                    {salahState.qazaAllowed ? 'Prayed Qaza' : 'Locked now'}
                  </Button>
                </div>
              ))}
            </div>
          )
        ) : completedQaza.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-hairline/70 px-4 py-6 text-center text-sm text-muted">
            Cleared Qaza prayers will be permanently recorded here.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {completedQaza.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-sacred/35 bg-sacred/10 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-semibold text-ivory">{item.prayer === 'witr' ? 'Witr (Wajib)' : getPrayerLabel(item.prayer)}</div>
                  <div className="font-mono text-[11px] text-muted">
                    Missed {item.date} · Cleared {item.completedAt?.slice(0, 10)}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    reopenQazaEntry(item.id);
                    refreshAll();
                    toast('Moved back to Pending');
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reopen
                </Button>
              </div>
            ))}
          </div>
        )}
      </CraftSurface>
    </motion.div>
  );
}
