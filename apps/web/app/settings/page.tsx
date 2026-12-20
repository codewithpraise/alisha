'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Bell, Calendar, Check, Download, Loader2, MapPin, ShieldCheck, Smartphone, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import {
  buildUpcomingAlerts,
  generateSalahIcs,
  METHOD_LABELS,
  PRESET_LOCATIONS,
  resolveEffectiveMethod,
} from '@/lib/salah-engine';
import { RECITERS } from '@/lib/reciters';
import { ARABIC_FONTS } from '@/components/quran/TajweedText';
import {
  exportAllData,
  importAllData,
  resetAllLocalData,
  STORAGE_SCHEMA_VERSION,
} from '@/lib/storage';
import {
  isNativeAndroid,
  requestNativeNotificationPermissions,
  showWebNotification,
} from '@/lib/native-bridge';
import { Button } from '@/components/ui/button';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, formatClock } from '@/lib/utils';
import type {
  AccentPaletteId,
  ArabicFontId,
  CalcMethodId,
  HighLatRuleId,
  PrayerName,
  SoundMode,
  ThemePreference,
} from '@/lib/types';

const ACCENT_SWATCHES: { id: AccentPaletteId; label: string; color: string }[] = [
  { id: 'brass', label: 'Brass', color: '#d6ac5c' },
  { id: 'gold', label: 'Gold', color: '#eac054' },
  { id: 'emerald', label: 'Emerald', color: '#3ec68e' },
  { id: 'sapphire', label: 'Sapphire', color: '#6ca8f2' },
  { id: 'copper', label: 'Copper', color: '#e28a60' },
];

export default function SettingsPage() {
  const {
    now,
    settings,
    updateSettings,
    refreshLocationFromGps,
    refreshAll,
    canInstallPwa,
    isStandalone,
    triggerPwaInstall,
  } = useApp();
  const audio = useQuranAudio();
  const [locating, setLocating] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [manualLabel, setManualLabel] = useState(settings.location.label);
  const [manualLat, setManualLat] = useState(String(settings.location.lat));
  const [manualLon, setManualLon] = useState(String(settings.location.lon));

  const upcoming24h = useMemo(() => {
    const cutoff = now.getTime() + 24 * 3_600_000;
    return buildUpcomingAlerts(now, settings).filter((a) => a.at <= cutoff);
  }, [now, settings]);

  const effectiveMethod = resolveEffectiveMethod(settings);

  const handleGps = async () => {
    setLocating(true);
    const ok = await refreshLocationFromGps();
    setLocating(false);
    if (ok) toast.success('GPS location saved for offline use');
    else toast.error('Location unavailable — keeping your last saved coordinates');
  };

  const handleExportIcs = () => {
    const ics = generateSalahIcs(new Date(), settings);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alisha-salah-alarms.ics';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported 3-day Salah alarm calendar');
  };

  const handleExportBackup = () => {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alisha-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup downloaded');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importAllData(text, importMode);
    if (res.ok) {
      refreshAll();
      toast.success(`Backup restored (${importMode} mode)`);
    } else {
      toast.error(res.error || 'Could not import backup');
    }
    e.target.value = '';
  };

  const applyManualCoords = () => {
    const lat = Number(manualLat);
    const lon = Number(manualLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      toast.error('Enter valid latitude (-90..90) and longitude (-180..180)');
      return;
    }
    updateSettings({
      ...settings,
      location: {
        lat,
        lon,
        label: manualLabel.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        countryCode: settings.location.countryCode,
        timeZone: settings.location.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        source: 'manual',
        updatedAt: new Date().toISOString(),
      },
    });
    toast.success('Manual coordinates saved');
  };

  const offlineEntries = Object.values(audio.offlineMap);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Preferences, installation, alerts, prayer calculation & local backup"
        title="Settings"
        arabicWatermark="الإعدادات"
      />

      {/* Install App on Phone Card */}
      <section className="instrument-card brass-frame rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brass/45 bg-brass/15 text-brass">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-2xl text-ivory">Install Alisha on Your Phone</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {isStandalone
                  ? 'Alisha is already installed as an app on this device.'
                  : canInstallPwa
                  ? 'Add Alisha straight to your home screen for full-screen offline access, faster startup, and live notification center reminders.'
                  : 'On Android Chrome/Edge: tap menu (⋮) → “Install app” / “Add to Home screen”. On iPhone Safari: tap Share → “Add to Home Screen”.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {isStandalone ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sacred/45 bg-sacred/14 px-3.5 py-2 text-xs font-semibold text-sacred">
                <Check className="h-3.5 w-3.5" /> Installed
              </span>
            ) : canInstallPwa ? (
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  const res = await triggerPwaInstall();
                  if (res === 'accepted') toast.success('Installing Alisha on your device');
                  else if (res === 'unavailable') toast('Use browser menu → Add to Home screen');
                }}
              >
                <Download className="h-4 w-4" /> Install App on Phone
              </Button>
            ) : (
              <Button
                variant="subtle"
                size="sm"
                onClick={() =>
                  toast('Android Chrome: ⋮ → Install app · iPhone Safari: Share → Add to Home Screen')
                }
              >
                How to Install
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Women's Fiqh / Period Mode Menu Toggle */}
      <section className="instrument-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="min-w-0">
          <h2 className="font-serif text-xl text-ivory">Women’s Purity & Period Section</h2>
          <p className="mt-0.5 text-xs text-muted">
            Shows the private Hayd/Nifas tracker, auto-skipping prayers (no Qaza owed), Ramadan fast linking, and period pain Duas in the menu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/purity" className="text-xs text-brass hover:underline">
            Open →
          </Link>
          <button
            onClick={() =>
              updateSettings({ ...settings, showWomensFiqh: settings.showWomensFiqh === false })
            }
            className={cn(
              'rounded-full border px-3 py-1 font-mono text-[10px] font-semibold',
              settings.showWomensFiqh !== false
                ? 'border-brass bg-brass text-brass-contrast'
                : 'border-hairline bg-raised text-subtle'
            )}
          >
            {settings.showWomensFiqh !== false ? 'SHOWN' : 'HIDDEN'}
          </button>
        </div>
      </section>

      {/* Location & Calculation Method */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Location & Prayer Method</h2>
            <p className="text-xs text-muted">
              Active: <strong className="text-ivory">{settings.location.label}</strong> ·{' '}
              {METHOD_LABELS[effectiveMethod]}
              {settings.method === 'auto' ? ' (Auto)' : ''}
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={handleGps} disabled={locating}>
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
            {locating ? 'Locating…' : 'Save Current GPS'}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-muted">
            City Preset
            <select
              value={PRESET_LOCATIONS.find((l) => l.label === settings.location.label)?.label || ''}
              onChange={(e) => {
                const found = PRESET_LOCATIONS.find((l) => l.label === e.target.value);
                if (found) updateSettings({ ...settings, location: { ...found, updatedAt: new Date().toISOString() } });
              }}
              className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
            >
              {!PRESET_LOCATIONS.some((l) => l.label === settings.location.label) && (
                <option value="">{settings.location.label} (Saved GPS)</option>
              )}
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc.label} value={loc.label}>
                  {loc.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-muted">
            Calculation Method
            <select
              value={settings.method}
              onChange={(e) => updateSettings({ ...settings, method: e.target.value as CalcMethodId })}
              className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
            >
              <option value="auto">Auto (Karachi 18° in PK · Moonsighting in UK)</option>
              <option value="karachi">Karachi (18° / 18°)</option>
              <option value="moonsighting">Moonsighting Committee (UK / High Latitude)</option>
              <option value="mwl">Muslim World League</option>
              <option value="isna">ISNA</option>
              <option value="ummalqura">Umm al-Qura</option>
              <option value="egyptian">Egyptian General Authority</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['hanafi', 'shafi'] as const).map((m) => (
            <button
              key={m}
              onClick={() => updateSettings({ ...settings, madhab: m })}
              className={cn(
                'rounded-full border px-4 py-1.5 text-xs font-medium capitalize',
                settings.madhab === m
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline text-muted hover:text-ivory'
              )}
            >
              {m === 'hanafi' ? 'Hanafi Asr (2× Shadow)' : 'Shafi’i Asr (1× Shadow)'}
            </button>
          ))}
          <button
            onClick={() => updateSettings({ ...settings, hour12: !settings.hour12 })}
            className="rounded-full border border-hairline bg-raised/60 px-4 py-1.5 text-xs text-ivory"
          >
            Clock: {settings.hour12 ? '12-hour' : '24-hour'}
          </button>
          <select
            aria-label="High-latitude rule"
            value={settings.highLatRule || 'auto'}
            onChange={(e) => updateSettings({ ...settings, highLatRule: e.target.value as HighLatRuleId })}
            className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory"
          >
            <option value="auto">High Lat: Auto</option>
            <option value="seventh">High Lat: Seventh of Night</option>
            <option value="middle">High Lat: Middle of Night</option>
            <option value="twilight">High Lat: Twilight Angle</option>
          </select>
          <select
            aria-label="Hijri moonsighting offset"
            value={settings.hijriOffsetDays || 0}
            onChange={(e) => updateSettings({ ...settings, hijriOffsetDays: Number(e.target.value) })}
            className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory"
          >
            {[-2, -1, 0, 1, 2].map((o) => (
              <option key={o} value={o}>
                Hijri Offset: {o === 0 ? '±0 days' : o > 0 ? `+${o}d` : `${o}d`}
              </option>
            ))}
          </select>
        </div>

        {/* Manual Coordinates */}
        <div className="grid gap-2 border-t border-hairline/55 pt-4 sm:grid-cols-[1.4fr_0.8fr_0.8fr_auto] items-end">
          <label className="text-xs text-muted">
            Custom City / Label
            <input
              value={manualLabel}
              onChange={(e) => setManualLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
            />
          </label>
          <label className="text-xs text-muted">
            Latitude
            <input
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
            />
          </label>
          <label className="text-xs text-muted">
            Longitude
            <input
              value={manualLon}
              onChange={(e) => setManualLon(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
            />
          </label>
          <Button variant="subtle" size="sm" onClick={applyManualCoords}>
            Save Coords
          </Button>
        </div>

        {/* Qaza Daily Target */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/55 pt-4 text-xs">
          <label className="flex items-center gap-3 text-muted">
            Daily Qaza-e-Umri Target
            <input
              type="number"
              min={1}
              max={20}
              value={settings.qazaDailyTarget || 1}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  qazaDailyTarget: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                })
              }
              className="h-9 w-20 rounded-xl border border-hairline bg-raised px-2 font-mono text-ivory"
            />
            <span>prayers / day</span>
          </label>
          <Link href="/salah" className="text-brass hover:underline">
            Manage Qaza-e-Umri Backlog →
          </Link>
        </div>

        {/* Forbidden windows & Masjid offsets */}
        <div className="grid grid-cols-2 gap-3 border-t border-hairline/55 pt-4 sm:grid-cols-4">
          {[
            { key: 'sunriseForbiddenMinutes', label: 'Sunrise lock (m)' },
            { key: 'zawalForbiddenMinutes', label: 'Zawal lock (m)' },
            { key: 'isfirarForbiddenMinutes', label: 'Isfirar window (m)' },
            { key: 'warningLeadMinutes', label: 'Cutoff warning (m)' },
          ].map((f) => (
            <label key={f.key} className="text-xs text-muted">
              {f.label}
              <input
                type="number"
                min={5}
                max={45}
                value={settings[f.key as keyof Pick<typeof settings, 'sunriseForbiddenMinutes' | 'zawalForbiddenMinutes' | 'isfirarForbiddenMinutes' | 'warningLeadMinutes'>]}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    [f.key]: Math.max(5, Math.min(45, Number(e.target.value) || 10)),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
              />
            </label>
          ))}
        </div>

        <div className="border-t border-hairline/55 pt-4">
          <div className="mb-2 text-xs font-medium text-muted">
            Local Masjid Adjustments (±minutes)
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => (
              <label key={k} className="text-[11px] capitalize text-muted">
                {k}
                <input
                  type="number"
                  min={-30}
                  max={30}
                  value={settings.offsets[k]}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      offsets: { ...settings.offsets, [k]: Number(e.target.value) || 0 },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-2 font-mono text-xs text-ivory"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications & Live Shade Controls */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-ivory">All Salah & Adhkar Reminders</h2>
            <p className="text-xs text-muted">
              {isNativeAndroid()
                ? 'Exact Android AlarmManager schedules all Salah & Adhkar reminders offline across 3 days.'
                : 'Live alerts fire while Alisha is open; export .ics to sync all Salah & Adhkar alarms to your phone Calendar app too.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="xs"
              onClick={async () => {
                const res = await requestNativeNotificationPermissions();
                if (res.granted) {
                  if (!isNativeAndroid()) {
                    await showWebNotification(
                      'Alisha · Salah & Adhkar Active',
                      `${upcoming24h.length} reminders queued over the next 24 hours.`
                    );
                  }
                  toast.success(
                    isNativeAndroid()
                      ? res.exactAlarms
                        ? 'Notifications & exact alarms active'
                        : 'Notifications enabled (grant Exact Alarms in Android settings for exact minutes)'
                      : 'Notifications enabled — test alert sent'
                  );
                } else {
                  toast.error('Please allow notifications in browser/phone settings');
                }
              }}
            >
              <Bell className="h-3.5 w-3.5" /> Enable Alerts
            </Button>
            <Button
              variant="subtle"
              size="xs"
              onClick={async () => {
                await showWebNotification(
                  'Evening Adhkar (Full Set)',
                  'Sayyidul Istighfar, A’udhu bikalimatillah (3×), Bismillahilladhi la yadurru (3×), and 3 Quls (3×).',
                  '/dhikr?situation=evening'
                );
                toast.success('Sent sample Adhkar reminder');
              }}
            >
              Test Adhkar
            </Button>
            <Button variant="subtle" size="xs" onClick={handleExportIcs}>
              <Calendar className="h-3.5 w-3.5" /> Export .ics
            </Button>
          </div>
        </div>

        {/* Salah & Window Alerts */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
            Salah & Fiqh Window Alerts
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                { key: 'liveShadeCountdown', label: 'Ongoing Live Salah Countdown (Android Shade)' },
                { key: 'onEntry', label: 'All 5 Prayer Entries (Fajr, Dhuhr, Asr, Maghrib, Isha)' },
                { key: 'warning10m', label: `${settings.warningLeadMinutes}-min cut-off warnings (incl. Fajr & Midnight)` },
                { key: 'makruhStart', label: 'Forbidden / Makruh starts (Tulu’, Zawal, Isfirar)' },
                { key: 'ishraqReminder', label: 'Ishraq & Duha opening reminder' },
                { key: 'witrReminder', label: 'Witr (Wajib) reminder (45m before midnight)' },
                { key: 'tahajjudWindow', label: 'Last Third · Tahajjud & pre-dawn Istighfar' },
                { key: 'taskReminders', label: 'Daily task reminders' },
              ] as const
            ).map((item) => {
              const on = Boolean(settings.notifications[item.key]);
              return (
                <button
                  key={item.key}
                  onClick={() =>
                    updateSettings({
                      ...settings,
                      notifications: { ...settings.notifications, [item.key]: !on },
                    })
                  }
                  className={cn(
                    'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
                    on ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
                  )}
                >
                  <span className="pr-3">{item.label}</span>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                      on ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle'
                    )}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* All Daily Adhkar Reminders */}
        <div className="space-y-2 border-t border-hairline/55 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sacred">
              Daily Adhkar Reminders
            </div>
            <label className="flex items-center gap-2 text-xs text-muted">
              Sleep Adhkar time
              <input
                type="time"
                value={settings.notifications.sleepReminderTime || '22:30'}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    notifications: { ...settings.notifications, sleepReminderTime: e.target.value || '22:30' },
                  })
                }
                className="h-8 rounded-lg border border-hairline bg-raised px-2 font-mono text-xs text-ivory"
              />
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                { key: 'morningAdhkar', label: 'Morning Adhkar (Sayyidul Istighfar, 3 Quls, Protection)' },
                { key: 'postSalahAdhkar', label: 'Post-Salah Adhkar (+15m after all 5 prayers)' },
                { key: 'middayIstighfar', label: 'Midday Istighfar & Tawakkul check-in' },
                { key: 'eveningAdhkar', label: 'Evening Adhkar (after Asr before sunset)' },
                { key: 'fridayAdhkar', label: 'Jumu’ah · Surah Al-Kahf & Hour of Acceptance' },
                { key: 'sleepAdhkar', label: 'Before Sleep · Surah Al-Mulk, Ayat al-Kursi & 33/33/34' },
              ] as const
            ).map((item) => {
              const on = Boolean(settings.notifications[item.key]);
              return (
                <button
                  key={item.key}
                  onClick={() =>
                    updateSettings({
                      ...settings,
                      notifications: { ...settings.notifications, [item.key]: !on },
                    })
                  }
                  className={cn(
                    'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
                    on ? 'border-sacred/45 bg-sacred/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
                  )}
                >
                  <span className="pr-3">{item.label}</span>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                      on ? 'bg-sacred text-sacred-contrast' : 'bg-raised text-subtle'
                    )}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live 24-Hour Reminder Schedule Preview */}
        <div className="border-t border-hairline/55 pt-4">
          <button
            onClick={() => setShowSchedule((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-hairline/60 bg-raised/35 px-4 py-2.5 text-left text-xs font-medium text-ivory hover:border-brass/45"
          >
            <span>
              Next 24 Hours Schedule · <strong className="text-brass">{upcoming24h.length} reminders</strong> queued
            </span>
            <span className="text-brass">{showSchedule ? 'Hide' : 'Preview'}</span>
          </button>
          {showSchedule && (
            <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {upcoming24h.map((a) => (
                <div
                  key={`${a.id}-${a.at}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-hairline/45 bg-deep/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ivory">{a.title}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 font-mono text-[9px] uppercase',
                          a.kind === 'adhkar' || a.kind === 'tahajjud'
                            ? 'bg-sacred/18 text-sacred'
                            : a.kind === 'makruh'
                            ? 'bg-danger/18 text-danger'
                            : a.kind === 'warning'
                            ? 'bg-warn/18 text-warn'
                            : 'bg-brass/18 text-brass'
                        )}
                      >
                        {a.kind}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-muted">{a.body}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-brass">
                    {formatClock(new Date(a.at), settings.location.timeZone, settings.hour12)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-hairline/55 pt-4">
          <div className="mb-2 text-xs font-medium text-muted">Sound per Prayer</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerName[]).map((p) => (
              <label key={p} className="text-[11px] capitalize text-muted">
                {p}
                <select
                  value={settings.notifications.prayerSound[p]}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        prayerSound: {
                          ...settings.notifications.prayerSound,
                          [p]: e.target.value as SoundMode,
                        },
                      },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-2 text-xs text-ivory"
                >
                  <option value="takbir">Takbir cue</option>
                  <option value="chime">Soft chime</option>
                  <option value="vibrate">Vibrate only</option>
                  <option value="silent">Silent</option>
                </select>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Appearance & Audio Defaults */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-5">
          <h2 className="font-serif text-2xl text-ivory">Appearance, Accent & Motion</h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Auto Living Sky' },
                { id: 'midnight', label: 'Midnight Ink' },
                { id: 'lapis', label: 'Royal Lapis' },
                { id: 'emerald', label: 'Emerald Night' },
                { id: 'stone', label: 'Andalusian Stone' },
                { id: 'parchment', label: 'Parchment Daylight' },
              ] as { id: ThemePreference; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => updateSettings({ ...settings, theme: t.id })}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium',
                  settings.theme === t.id
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <div className="mb-2 text-xs text-muted">Accent Palette</div>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  onClick={() =>
                    updateSettings({
                      ...settings,
                      visual: { ...settings.visual, accent: sw.id },
                    })
                  }
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium',
                    (settings.visual?.accent || 'brass') === sw.id
                      ? 'border-brass bg-brass/18 text-ivory'
                      : 'border-hairline text-muted hover:text-ivory'
                  )}
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: sw.color }} />
                  {sw.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs text-muted">Interface Text Size</div>
              <div className="flex gap-1.5">
                {(['compact', 'normal', 'large'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => updateSettings({ ...settings, uiScale: sz })}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs capitalize',
                      settings.uiScale === sz
                        ? 'border-brass bg-brass/20 text-brass font-medium'
                        : 'border-hairline text-muted hover:text-ivory'
                    )}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs text-muted">Motion Preference</div>
              <div className="flex gap-1.5">
                {(['full', 'subtle'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, motion: m },
                      })
                    }
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs capitalize',
                      (settings.visual?.motion || 'full') === m
                        ? 'border-brass bg-brass/20 text-brass font-medium'
                        : 'border-hairline text-muted hover:text-ivory'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() =>
              updateSettings({
                ...settings,
                visual: { ...settings.visual, touchGlow: !(settings.visual?.touchGlow ?? true) },
              })
            }
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
              (settings.visual?.touchGlow ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
            )}
          >
            <span>Border Beam, Corner Reticles & Glow (Hover / Touch-Hold)</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                (settings.visual?.touchGlow ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle'
              )}
            >
              {(settings.visual?.touchGlow ?? true) ? 'ON' : 'OFF'}
            </span>
          </button>
        </section>

        <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-2xl text-ivory">Recitation & Arabic Script</h2>
          <label className="block text-xs text-muted">
            Default Reciter
            <select
              value={settings.audio.defaultReciterId}
              onChange={(e) => audio.setReciterById(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.style})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-muted">
            Arabic Font (Global)
            <select
              value={settings.audio.arabicFont || 'scheherazade'}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  audio: { ...settings.audio, arabicFont: e.target.value as ArabicFontId },
                })
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {f.region}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() =>
              updateSettings({
                ...settings,
                audio: { ...settings.audio, tajweedColors: !(settings.audio.tajweedColors ?? true) },
              })
            }
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
              (settings.audio.tajweedColors ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
            )}
          >
            <span>Color-Coded Tajweed Rules (Al-Qur’an)</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                (settings.audio.tajweedColors ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle'
              )}
            >
              {(settings.audio.tajweedColors ?? true) ? 'ON' : 'OFF'}
            </span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-muted">
              Default Speed
              <select
                value={settings.audio.defaultSpeed || 1}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    audio: { ...settings.audio, defaultSpeed: Number(e.target.value) },
                  })
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
              >
                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((sp) => (
                  <option key={sp} value={sp}>{sp}×</option>
                ))}
              </select>
            </label>
            <label className="block text-xs text-muted">
              Hifz Pause Mode
              <select
                value={settings.audio.hifzPauseMode || '0'}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    audio: { ...settings.audio, hifzPauseMode: e.target.value as '0' | '2' | '5' | 'auto' },
                  })
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
              >
                <option value="0">Off</option>
                <option value="2">2 seconds</option>
                <option value="5">5 seconds</option>
                <option value="auto">Auto (match ayah)</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() =>
                updateSettings({
                  ...settings,
                  audio: { ...settings.audio, showTranslation: !(settings.audio.showTranslation ?? true) },
                })
              }
              className={cn(
                'flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors',
                (settings.audio.showTranslation ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
              )}
            >
              <span className="truncate pr-2">Show English</span>
              <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold', (settings.audio.showTranslation ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle')}>
                {(settings.audio.showTranslation ?? true) ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              onClick={() =>
                updateSettings({
                  ...settings,
                  audio: { ...settings.audio, showTafsirInline: !(settings.audio.showTafsirInline ?? true) },
                })
              }
              className={cn(
                'flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors',
                (settings.audio.showTafsirInline ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
              )}
            >
              <span className="truncate pr-2">Inline Tafsir</span>
              <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold', (settings.audio.showTafsirInline ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle')}>
                {(settings.audio.showTafsirInline ?? true) ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
          <button
            onClick={() =>
              updateSettings({
                ...settings,
                audio: { ...settings.audio, autoScroll: !(settings.audio.autoScroll ?? true) },
              })
            }
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
              (settings.audio.autoScroll ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
            )}
          >
            <span>Auto-Scroll Verse During Recitation</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                (settings.audio.autoScroll ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle'
              )}
            >
              {(settings.audio.autoScroll ?? true) ? 'ON' : 'OFF'}
            </span>
          </button>
          <p className="text-xs text-muted">
            Full 114-surah Qur’an + Tajweed, 5 Tafsirs (Al-Mukhtasar, Ma’ariful Qur’an, Ibn Kathir, Al-Jalalayn, Asbab al-Nuzul), Kutub al-Sittah + Muwatta Malik + 370+ explained hadiths, 99 Names, Hijri calendar, and 54 Duas are stored offline.
          </p>
        </section>
      </div>

      {/* Offline Audio & Local Backup */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Offline Audio & Data Safety</h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-sacred">
              <ShieldCheck className="h-3.5 w-3.5" />
              Schema v{STORAGE_SCHEMA_VERSION} · IndexedDB durability mirror active — logs persist across app updates.
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {offlineEntries.length} surah audio pack{offlineEntries.length === 1 ? '' : 's'} saved on this device.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Backup import mode"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory"
            >
              <option value="merge">Import: Safe Merge</option>
              <option value="replace">Import: Replace All</option>
            </select>
            <Button variant="subtle" size="sm" onClick={handleExportBackup}>
              <Download className="h-3.5 w-3.5" /> Export Backup
            </Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-raised/80 px-3.5 text-xs font-medium text-ivory hover:border-brass/50">
              <Upload className="h-3.5 w-3.5" /> Import Backup
              <input type="file" accept="application/json" className="hidden" onChange={handleImportBackup} />
            </label>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (confirm('Reset all local prayers, tasks, dhikr logs, and bookmarks?')) {
                  resetAllLocalData();
                  refreshAll();
                  toast.success('Local logs reset');
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Reset Logs
            </Button>
          </div>
        </div>

        {offlineEntries.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {offlineEntries.map((item) => (
              <div
                key={`${item.reciterId}:${item.surah}`}
                className="flex items-center justify-between rounded-xl border border-hairline/60 bg-raised/40 px-3.5 py-2.5 text-xs"
              >
                <span>
                  Surah {item.surah} · {RECITERS.find((r) => r.id === item.reciterId)?.name || item.reciterId}
                </span>
                <button
                  onClick={async () => {
                    await audio.deleteSurahOffline(item.surah, item.reciterId);
                    toast('Removed offline surah');
                  }}
                  className="text-muted hover:text-danger"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
