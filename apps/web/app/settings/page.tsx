'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Calendar, Download, Loader2, MapPin, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import {
  generateSalahIcs,
  METHOD_LABELS,
  PRESET_LOCATIONS,
  resolveEffectiveMethod,
} from '@/lib/salah-engine';
import { RECITERS } from '@/lib/reciters';
import {
  exportAllData,
  importAllData,
  resetAllLocalData,
} from '@/lib/storage';
import {
  isNativeAndroid,
  requestWebNotificationPermission,
  showWebNotification,
} from '@/lib/native-bridge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CalcMethodId, PrayerName, SoundMode, ThemePreference } from '@/lib/types';

export default function SettingsPage() {
  const { settings, updateSettings, refreshLocationFromGps, refreshAll } = useApp();
  const audio = useQuranAudio();
  const [locating, setLocating] = useState(false);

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
    const res = importAllData(text);
    if (res.ok) {
      refreshAll();
      toast.success('Backup restored');
    } else {
      toast.error(res.error || 'Could not import backup');
    }
    e.target.value = '';
  };

  const offlineEntries = Object.values(audio.offlineMap);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          Preferences, prayer calculation, notifications & offline storage
        </p>
        <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
          Settings
        </h1>
      </div>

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
      <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Notifications & Live Shade Timer</h2>
            <p className="text-xs text-muted">
              {isNativeAndroid()
                ? 'Running natively on Android with exact AlarmManager & ongoing shade bar.'
                : 'Browser mode: use Test Alert, export .ics alarms, or install the Android APK for exact background alarms & widgets.'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="subtle"
              size="xs"
              onClick={async () => {
                const perm = await requestWebNotificationPermission();
                if (perm === 'granted') {
                  await showWebNotification('Alisha · Salah Reminder', 'Notifications are active on this device.');
                  toast.success('Test notification sent');
                } else {
                  toast.error(`Notification permission: ${perm}`);
                }
              }}
            >
              <Bell className="h-3.5 w-3.5" /> Test Alert
            </Button>
            <Button variant="subtle" size="xs" onClick={handleExportIcs}>
              <Calendar className="h-3.5 w-3.5" /> Export .ics
            </Button>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              { key: 'liveShadeCountdown', label: 'Ongoing Live Salah Countdown (Android Shade)' },
              { key: 'onEntry', label: 'Alert when prayer window opens' },
              { key: 'warning10m', label: '10-minute cut-off warning' },
              { key: 'makruhStart', label: 'Makruh / Forbidden window start' },
              { key: 'morningAdhkar', label: 'Morning Adhkar reminder (after Ishraq)' },
              { key: 'eveningAdhkar', label: 'Evening Adhkar reminder (after Asr)' },
              { key: 'tahajjudWindow', label: 'Last Third · Tahajjud reminder' },
              { key: 'taskReminders', label: 'Daily task reminders' },
            ] as const
          ).map((item) => {
            const on = settings.notifications[item.key];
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
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-2xl text-ivory">Appearance & Scale</h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Auto Living Sky' },
                { id: 'midnight', label: 'Midnight Ink' },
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
            <div className="mb-2 text-xs text-muted">Interface Text Size</div>
            <div className="flex gap-2">
              {(['compact', 'normal', 'large'] as const).map((sz) => (
                <button
                  key={sz}
                  onClick={() => updateSettings({ ...settings, uiScale: sz })}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs capitalize',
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
        </section>

        <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-2xl text-ivory">Recitation Default</h2>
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
          <p className="text-xs text-muted">
            Full 114-surah Qur’an text, Mufti Taqi Usmani translation, Ma’ariful Qur’an, Al-Mukhtasar, Bukhari, Muslim, Nawawi 40, and 54 Duas are stored offline.
          </p>
        </section>
      </div>

      {/* Offline Audio & Local Backup */}
      <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">Offline Audio & Data Backup</h2>
            <p className="text-xs text-muted">
              {offlineEntries.length} surah audio pack{offlineEntries.length === 1 ? '' : 's'} saved on this device.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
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
