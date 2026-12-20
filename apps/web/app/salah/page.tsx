'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Ban,
  Bell,
  Check,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import {
  getPrayerLabel,
  getQiblaCardinal,
  PRESET_LOCATIONS,
} from '@/lib/salah-engine';
import {
  completeQazaEntry,
  removeQazaEntry,
} from '@/lib/storage';
import { SolarArcCanvas } from '@/components/salah/SolarArcCanvas';
import { Button } from '@/components/ui/button';
import { cn, formatClock, formatCountdown } from '@/lib/utils';
import type { ObligatoryKey } from '@/lib/types';

export default function SalahPage() {
  const {
    mounted,
    settings,
    todayLog,
    salahState,
    qazaLedger,
    dateKey,
    markPrayer,
    updateSettings,
    refreshLocationFromGps,
    refreshAll,
  } = useApp();
  const audio = useQuranAudio();
  const [locating, setLocating] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  // Sync live companion MediaSession countdown if pinned in browser
  useEffect(() => {
    if (!audio.companion || audio.companion.kind !== 'salah') return;
    const total = Math.max(1, (salahState.targetEnd.getTime() - salahState.windowStart.getTime()) / 1000);
    const elapsed = Math.max(0, total - salahState.remainingSeconds);
    audio.updateCompanionTimer({
      title: `${formatCountdown(salahState.remainingSeconds)} left · ${salahState.shortBadge}`,
      subtitle: `${settings.location.label} · Next: ${getPrayerLabel(salahState.nextPrayer)}`,
      totalSeconds: total,
      elapsedSeconds: elapsed,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salahState.remainingSeconds, salahState.shortBadge]);

  const enableCompassHeading = () => {
    if (typeof window === 'undefined') return;
    const listener = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const h = e.webkitCompassHeading ?? (typeof e.alpha === 'number' ? 360 - e.alpha : null);
      if (h !== null) setDeviceHeading(h);
    };
    const devOrd = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrd.requestPermission === 'function') {
      devOrd.requestPermission().then((res) => {
        if (res === 'granted') window.addEventListener('deviceorientation', listener as EventListener);
      });
    } else {
      window.addEventListener('deviceorientation', listener as EventListener);
    }
    toast.success('Compass listening (move phone in a figure-8 if needed)');
  };

  const handleGps = async () => {
    setLocating(true);
    const ok = await refreshLocationFromGps();
    setLocating(false);
    if (ok) toast.success('Location saved — kept even if GPS is turned off later');
    else toast.error('Could not read GPS — keeping your last saved location');
  };

  const pinLiveShade = () => {
    if (audio.companion?.kind === 'salah') {
      audio.stopCompanionTimer();
      toast('Live Salah shade timer stopped');
      return;
    }
    const total = Math.max(1, (salahState.targetEnd.getTime() - salahState.windowStart.getTime()) / 1000);
    audio.startCompanionTimer({
      kind: 'salah',
      title: `${formatCountdown(salahState.remainingSeconds)} left · ${salahState.shortBadge}`,
      subtitle: `${settings.location.label} · Next: ${getPrayerLabel(salahState.nextPrayer)}`,
      totalSeconds: total,
      elapsedSeconds: Math.max(0, total - salahState.remainingSeconds),
    });
    toast.success('Pinned live countdown to your phone notification shade');
  };

  const sch = salahState.schedule;
  const tz = settings.location.timeZone;
  const qiblaDeg = sch.qiblaBearing;
  const arrowAngle = deviceHeading !== null ? qiblaDeg - deviceHeading : qiblaDeg;

  const scheduleRows: { key: ObligatoryKey; label: string; entry: string; end: string; rakahs: string }[] = [
    { key: 'fajr', label: 'Fajr', entry: formatClock(sch.fajr, tz, settings.hour12), end: formatClock(sch.sunrise, tz, settings.hour12), rakahs: '2 Sunnah · 2 Fard' },
    { key: 'dhuhr', label: 'Dhuhr', entry: formatClock(sch.dhuhr, tz, settings.hour12), end: formatClock(sch.asr, tz, settings.hour12), rakahs: '4 Sunnah · 4 Fard · 2 Sunnah' },
    { key: 'asr', label: 'Asr', entry: formatClock(sch.asr, tz, settings.hour12), end: formatClock(sch.maghrib, tz, settings.hour12), rakahs: settings.madhab === 'hanafi' ? '4 Fard · 2× Shadow' : '4 Fard · 1× Shadow' },
    { key: 'maghrib', label: 'Maghrib', entry: formatClock(sch.maghrib, tz, settings.hour12), end: formatClock(sch.isha, tz, settings.hour12), rakahs: '3 Fard · 2 Sunnah' },
    { key: 'isha', label: 'Isha', entry: formatClock(sch.isha, tz, settings.hour12), end: formatClock(sch.islamicMidnight, tz, settings.hour12) + ' pref.', rakahs: '4 Fard · 2 Sunnah' },
    { key: 'witr', label: 'Witr (Wajib)', entry: 'After Isha', end: formatClock(sch.nextFajr, tz, settings.hour12), rakahs: '3 Wajib (Hanafi)' },
  ];

  const pendingQaza = qazaLedger.filter((i) => !i.completedAt);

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
      {/* Header + Location Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">
            {mounted ? `${sch.methodLabel} · ${settings.madhab === 'hanafi' ? 'Hanafi' : 'Shafi’i'}` : 'Prayer windows'}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
            Salah
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory focus:border-brass focus:outline-none"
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
            variant={audio.companion?.kind === 'salah' ? 'primary' : 'outline'}
            size="sm"
            onClick={pinLiveShade}
          >
            <Bell className="h-3.5 w-3.5" />
            {audio.companion?.kind === 'salah' ? 'Shade Active' : 'Pin Shade Timer'}
          </Button>
        </div>
      </div>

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

            <div className="mt-3 font-mono text-5xl font-semibold tabular-nums tracking-tight text-ivory sm:text-6xl">
              {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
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

      {/* Main Grid: Prayer Checklist + Qibla & Forbidden Windows */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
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
          {/* Qibla Compass Dial */}
          <section className="instrument-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-ivory">Qibla Direction</h2>
              <span className="font-mono text-sm font-semibold text-brass">
                {qiblaDeg.toFixed(1)}° {getQiblaCardinal(qiblaDeg)}
              </span>
            </div>
            <div className="my-4 flex items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-hairline bg-deep/70">
                <div className="absolute inset-3 rounded-full border border-dashed border-hairline/70" />
                <span className="absolute top-2 font-mono text-[10px] text-brass">N</span>
                <span className="absolute bottom-2 font-mono text-[10px] text-subtle">S</span>
                <span className="absolute right-2.5 font-mono text-[10px] text-subtle">E</span>
                <span className="absolute left-2.5 font-mono text-[10px] text-subtle">W</span>
                <div
                  className="flex h-32 w-32 items-center justify-center transition-transform duration-300"
                  style={{ transform: `rotate(${arrowAngle}deg)` }}
                >
                  <div className="flex flex-col items-center">
                    <Navigation className="h-8 w-8 fill-brass text-brass" />
                    <span className="mt-1 rounded bg-brass/20 px-1.5 py-0.5 font-mono text-[9px] text-brass">
                      Ka’bah
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span>{deviceHeading !== null ? `Heading ${Math.round(deviceHeading)}°` : 'Bearing from true North'}</span>
              <Button variant="subtle" size="xs" onClick={enableCompassHeading}>
                Live Compass
              </Button>
            </div>
          </section>

          {/* 3 Prohibited Hanafi Windows Reference */}
          <section className="instrument-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-serif text-xl text-ivory">Three Forbidden Windows (Hanafi)</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              During these transitions, all salah — Fard, Wajib Witr, Qaza, and Nafl — is invalid (Sahih Muslim 831), with one exception: today’s Asr during Isfirar.
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-xl border border-danger/35 bg-danger/10 p-3">
                <div className="flex justify-between font-medium text-danger">
                  <span>1. Sunrise (Tulu’)</span>
                  <span className="font-mono tabular-nums">
                    {formatClock(sch.sunrise, tz, settings.hour12)} – {formatClock(sch.ishraqEnd, tz, settings.hour12)}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-danger/35 bg-danger/10 p-3">
                <div className="flex justify-between font-medium text-danger">
                  <span>2. Solar Noon (Istiwa’ / Zawal)</span>
                  <span className="font-mono tabular-nums">
                    {formatClock(sch.zawalStart, tz, settings.hour12)} – {formatClock(sch.dhuhr, tz, settings.hour12)}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-warn/40 bg-warn/10 p-3">
                <div className="flex justify-between font-medium text-warn">
                  <span>3. Pre-Sunset (Isfirar)</span>
                  <span className="font-mono tabular-nums">
                    {formatClock(sch.isfirarStart, tz, settings.hour12)} – {formatClock(sch.maghrib, tz, settings.hour12)}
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

      {/* Qaza Ledger */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Qaza Ledger</h2>
            <p className="mt-0.5 text-xs text-muted">
              Missed prayers roll here automatically when a window ends. Makeup button locks automatically during forbidden windows.
            </p>
          </div>
          <span className="rounded-full border border-hairline bg-raised px-3 py-1 font-mono text-xs text-ivory">
            {pendingQaza.length} pending
          </span>
        </div>

        {pendingQaza.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-hairline/70 px-4 py-6 text-center text-sm text-muted">
            No pending Qaza prayers recorded.
          </p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {pendingQaza.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-semibold text-ivory">{getPrayerLabel(item.prayer)}</div>
                  <div className="font-mono text-[11px] text-muted">{item.date}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant={salahState.qazaAllowed ? 'sacred' : 'subtle'}
                    size="xs"
                    disabled={!salahState.qazaAllowed}
                    onClick={() => {
                      completeQazaEntry(item.id);
                      refreshAll();
                      toast.success(`Completed Qaza for ${getPrayerLabel(item.prayer)} (${item.date})`);
                    }}
                  >
                    {salahState.qazaAllowed ? 'Prayed Qaza' : 'Locked now'}
                  </Button>
                  <button
                    onClick={() => {
                      removeQazaEntry(item.id);
                      refreshAll();
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-danger"
                    aria-label="Remove entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
