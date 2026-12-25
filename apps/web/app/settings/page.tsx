'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Bell, Calendar, Check, Download, Globe, Loader2, MapPin, ShieldCheck, Smartphone, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useI18n } from '@/lib/i18n';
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
  APP_BUILD_DATE,
  APP_VERSION,
  APP_VERSION_CODE,
  APK_DOWNLOAD_URL,
  checkForAppUpdate,
  type RemoteVersionManifest,
} from '@/lib/app-version';
import {
  installNativeApkUpdate,
  isNativeAndroid,
  openNativeNotificationSettings,
  requestNativeNotificationPermissions,
  setNativeLiveNotification,
  showWebNotification,
} from '@/lib/native-bridge';
import { Button } from '@/components/ui/button';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, formatClock } from '@/lib/utils';
import type {
  AccentPaletteId,
  ArabicFontId,
  BodyFontId,
  CalcMethodId,
  CardStyleId,
  DisplayFontId,
  FontTrackingId,
  HighLatRuleId,
  PrayerName,
  SoundMode,
  TextColorPresetId,
  ThemePreference,
  TranslationModeId,
  UrduFontId,
  UserGender,
} from '@/lib/types';

const URDU_FONTS: { id: UrduFontId; label: string; styleHint: string; cssVar: string }[] = [
  { id: 'nastaliq', label: 'Noto Nastaliq Urdu', styleHint: 'Classic Pakistani Nastaliq', cssVar: 'var(--font-nastaliq)' },
  { id: 'gulzar', label: 'Gulzar', styleHint: 'Modern Legible Nastaliq', cssVar: 'var(--font-gulzar)' },
  { id: 'naskh', label: 'Noto Naskh Arabic', styleHint: 'Crisp Horizontal UI', cssVar: 'var(--font-naskh)' },
  { id: 'lateef', label: 'Lateef', styleHint: 'Flowing Indo-Pak Script', cssVar: 'var(--font-lateef)' },
  { id: 'vazirmatn', label: 'Vazirmatn', styleHint: 'Clean Modern Sans', cssVar: 'var(--font-vazirmatn)' },
  { id: 'amiri', label: 'Amiri', styleHint: 'Dignified Literary Naskh', cssVar: 'var(--font-amiri)' },
];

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
  const { isUr, t } = useI18n();
  const audio = useQuranAudio();
  const [locating, setLocating] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showPwaGuide, setShowPwaGuide] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [manualLabel, setManualLabel] = useState(settings.location.label);
  const [manualLat, setManualLat] = useState(String(settings.location.lat));
  const [manualLon, setManualLon] = useState(String(settings.location.lon));
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<{
    available: boolean;
    remote: RemoteVersionManifest | null;
    error?: string;
  } | null>(null);
  const [installingUpdate, setInstallingUpdate] = useState(false);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const res = await checkForAppUpdate();
    setUpdateResult(res);
    setCheckingUpdate(false);
    if (res.error) toast.error(res.error);
    else if (res.available) toast.success(`Update v${res.remote?.version} available!`);
    else toast.success(`You are on the latest version (v${APP_VERSION})`);
  };

  const handleInstallUpdate = async () => {
    const url = updateResult?.remote?.apkUrl || APK_DOWNLOAD_URL;
    if (isNativeAndroid()) {
      setInstallingUpdate(true);
      const res = await installNativeApkUpdate(url, `alisha-v${updateResult?.remote?.version || APP_VERSION}.apk`);
      setInstallingUpdate(false);
      if (res.ok) toast.success(res.message || 'Downloading update…');
      else toast.error(res.message || 'Could not start update');
      return;
    }
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
      window.location.reload();
    }
  };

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
        title={t('settingsTitle')}
        arabicWatermark="الإعدادات"
      />

      {/* Language Switcher (English ↔ اردو RTL) */}
      <section className="instrument-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-ivory">{t('languageLabel')}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {isUr
                ? 'پوری ایپ، نیویگیشن اور قرآن مجید کا ترجمہ اردو (دائیں سے بائیں) میں تبدیل ہو گیا ہے'
                : 'Switch the entire app interface, RTL layout, and Qur’an translation between English & Urdu (اردو).'}
            </p>
          </div>
          <span className="rounded-full border border-brass/40 bg-brass/12 px-3 py-1 font-mono text-[11px] font-semibold text-brass">
            {isUr ? 'RTL · اردو' : 'LTR · EN'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ ...settings, language: 'en' })}
            className={cn(
              'flex flex-col items-start rounded-2xl border p-4 text-left transition-colors',
              !isUr ? 'border-brass bg-brass/16' : 'border-hairline bg-surface hover:border-brass/45'
            )}
          >
            <span className="text-base font-semibold text-ivory">English</span>
            <span className="mt-0.5 text-xs text-muted">Left-to-right · Mufti Taqi Usmani</span>
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ ...settings, language: 'ur' })}
            className={cn(
              'flex flex-col items-end rounded-2xl border p-4 text-right transition-colors',
              isUr ? 'border-brass bg-brass/16' : 'border-hairline bg-surface hover:border-brass/45'
            )}
          >
            <span className="text-lg font-semibold text-ivory" style={{ fontFamily: 'var(--font-nastaliq), serif' }}>
              اردو
            </span>
            <span className="mt-0.5 text-xs text-muted" style={{ fontFamily: 'var(--font-vazirmatn), sans-serif' }}>
              دائیں سے بائیں · بیان القرآن (آف لائن)
            </span>
          </button>
        </div>
      </section>

      {/* Dual Install Options: PWA (Browser App) vs Standalone Offline Android APK */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl text-ivory">Install أَلِيشَا on Your Phone</h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-brass">
            Choose Your Edition
          </span>
        </div>

        <div className="grid items-stretch gap-4 md:grid-cols-2">
          {/* Option 1: PWA (Browser-connected Web App) */}
          <div className="instrument-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-raised text-ivory">
                  <Globe className="h-5 w-5 text-brass" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                    Edition 1 · Browser App
                  </div>
                  <h3 className="font-serif text-xl leading-tight text-ivory">
                    Install as PWA
                  </h3>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {isStandalone && !isNativeAndroid()
                  ? 'أَلِيشَا is already installed as a browser app on this device.'
                  : 'Lightweight home-screen web app managed by your browser. Ideal for iPhone (Safari) and quick desktop/mobile updates.'}
              </p>
              <ul className="space-y-1 text-[11.5px] text-ivory/80">
                <li>· Works on iPhone, Android & Desktop</li>
                <li>· Auto-updates silently whenever you visit online</li>
                <li>· Browser-based notifications while active</li>
              </ul>
            </div>

            <div className="space-y-3 pt-1">
              {isStandalone && !isNativeAndroid() ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sacred/45 bg-sacred/14 px-3.5 py-2 text-xs font-semibold text-sacred">
                  <Check className="h-3.5 w-3.5" /> Running as Installed PWA
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={async () => {
                      if (canInstallPwa) {
                        const res = await triggerPwaInstall();
                        if (res === 'accepted') {
                          toast.success('Installing أَلِيشَا PWA on your device');
                          setShowPwaGuide(false);
                          return;
                        }
                        if (res === 'unavailable') setShowPwaGuide(true);
                        return;
                      }
                      setShowPwaGuide((v) => !v);
                    }}
                  >
                    <Globe className="h-3.5 w-3.5 text-brass" /> Install PWA (Browser)
                  </Button>
                  <span className="text-[11px] text-subtle">
                    {canInstallPwa ? '1-tap ready' : 'Tap for browser install step'}
                  </span>
                </div>
              )}

              {showPwaGuide && !(isStandalone && !isNativeAndroid()) && (
                <div className="space-y-1.5 rounded-2xl border border-hairline/65 bg-deep/70 p-3.5 text-[11.5px] leading-relaxed text-ivory/85">
                  <div className="font-semibold text-brass">Manual Install Steps</div>
                  <p>
                    <strong className="text-ivory">Android Chrome / Edge:</strong> Tap browser menu (<strong>⋮</strong>) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p>
                    <strong className="text-ivory">iPhone Safari:</strong> Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                  </p>
                  <p>
                    <strong className="text-ivory">Desktop Chrome / Edge:</strong> Click the install icon at the right edge of the address bar (or menu → <em>Save &amp; share → Install</em>).
                  </p>
                  <p className="pt-1 text-[11px] text-muted">
                    Note: After uninstalling a PWA, Chrome pauses the automatic 1-tap prompt for a short cooldown — installing straight from the browser menu (⋮) still works immediately.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Option 2: Fully Native Standalone Offline Android APK */}
          <div className="instrument-card brass-frame flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-brass/50 bg-brass/15 text-brass">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass">
                    Edition 2 · Fully Offline Native
                  </div>
                  <h3 className="font-serif text-xl leading-tight text-ivory">
                    Android App (APK)
                  </h3>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {isNativeAndroid()
                  ? 'You are running the standalone offline Android app.'
                  : 'Completely independent from the browser. Every surah, tafsir, hadith, dua, and font is bundled inside — zero internet needed after install.'}
              </p>
              <ul className="space-y-1 text-[11.5px] text-ivory/85">
                <li>· 100% offline after install (~28 MB · all fonts & texts bundled)</li>
                <li>· Clock-Timer Salah countdown inside the notification center</li>
                <li>· Exact AlarmManager reminders + 3 native home-screen widgets</li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isNativeAndroid() ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sacred/45 bg-sacred/14 px-3.5 py-2 text-xs font-semibold text-sacred">
                  <Check className="h-3.5 w-3.5" /> Native APK Active
                </span>
              ) : (
                <a
                  href="/downloads/alisha-android.apk"
                  download="أَلِيشَا.apk"
                  onClick={() => toast.success('Downloading أَلِيشَا Offline APK')}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-brass px-4 text-xs font-semibold text-brass-contrast shadow-sm transition-colors hover:bg-brass-strong"
                >
                  <Download className="h-3.5 w-3.5" /> Download Android APK
                </a>
              )}
              <span className="text-[11px] text-subtle">
                Android 7.0+ · Allow “Install unknown apps”
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* App Version & In-Place Updater (Never Lose Data!) */}
      <section className="instrument-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl text-ivory">{t('appVersionTitle')}</h2>
            <p className="mt-0.5 font-mono text-xs text-muted">
              Installed: <strong className="text-brass">v{APP_VERSION}</strong> (Build {APP_VERSION_CODE}) · {APP_BUILD_DATE}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="subtle" size="sm" onClick={handleCheckUpdate} disabled={checkingUpdate}>
              {checkingUpdate ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {checkingUpdate ? t('loading') : t('checkForUpdates')}
            </Button>
            {updateResult?.available && (
              <Button variant="primary" size="sm" onClick={handleInstallUpdate} disabled={installingUpdate}>
                <Download className="h-3.5 w-3.5" />
                {installingUpdate ? 'Starting…' : `Update to v${updateResult.remote?.version}`}
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Because releases use a persistent signing key and incremented build numbers, Android updates <strong>in-place without uninstalling</strong> — keeping every Salah log, Qaza count, Task, Bookmark, and setting intact.
        </p>
        <button
          type="button"
          onClick={() =>
            updateSettings({
              ...settings,
              autoCheckUpdates: settings.autoCheckUpdates === false,
            })
          }
          className={cn(
            'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
            settings.autoCheckUpdates !== false
              ? 'border-brass/45 bg-brass/10 text-ivory'
              : 'border-hairline/60 bg-raised/30 text-muted'
          )}
        >
          <span>
            <strong className="font-semibold text-ivory">Auto-Check for Updates</strong>
            <span className="mt-0.5 block text-[11px] text-muted">
              Checks automatically every 4 hours online · PWA reloads cleanly · APK opens the in-place updater
            </span>
          </span>
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold',
              settings.autoCheckUpdates !== false
                ? 'bg-brass text-brass-contrast'
                : 'bg-raised text-subtle'
            )}
          >
            {settings.autoCheckUpdates !== false ? 'ON' : 'OFF'}
          </span>
        </button>
        {updateResult?.available && updateResult.remote?.highlights && (
          <ul className="space-y-1 rounded-xl border border-brass/35 bg-brass/10 p-3 text-xs text-ivory">
            {updateResult.remote.highlights.map((h) => (
              <li key={h}>• {h}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Personal Profile, Gender & Women's Purity / Period Section */}
      <section className="instrument-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-ivory">Profile, Gender &amp; Purity Section</h2>
            <p className="mt-0.5 text-xs text-muted">
              Choosing Male hides the Periods page automatically. You can always override visibility directly below.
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
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label htmlFor="settings-user-name" className="text-xs text-muted">
            Your Name (optional)
            <input
              id="settings-user-name"
              name="settings-user-name"
              value={settings.userName || ''}
              onChange={(e) => updateSettings({ ...settings, userName: e.target.value })}
              placeholder="e.g., Amina or Yusuf"
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
            />
          </label>
          <div>
            <div className="mb-1 text-xs text-muted">Gender</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['female', 'male', 'unspecified'] as UserGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() =>
                    updateSettings({
                      ...settings,
                      gender: g,
                      showWomensFiqh: g === 'male' ? false : true,
                    })
                  }
                  className={cn(
                    'rounded-xl border py-2 text-xs font-medium capitalize',
                    (settings.gender || 'unspecified') === g
                      ? 'border-brass bg-brass text-brass-contrast font-semibold'
                      : 'border-hairline bg-raised/50 text-muted hover:text-ivory'
                  )}
                >
                  {g === 'unspecified' ? 'Unspecified' : g}
                </button>
              ))}
            </div>
          </div>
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
          <label htmlFor="settings-city" className="text-xs text-muted">
            City Preset
            <select
              id="settings-city"
              name="settings-city"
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

          <label htmlFor="settings-method" className="text-xs text-muted">
            Calculation Method
            <select
              id="settings-method"
              name="settings-method"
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
          {(['hanafi', 'shafi', 'maliki', 'hanbali'] as const).map((m) => (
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
              {m === 'hanafi' ? 'Hanafi (2× Asr)' : m === 'shafi' ? 'Shafi’i (1× Asr)' : m === 'maliki' ? 'Maliki (1× Asr)' : 'Hanbali (1× Asr)'}
            </button>
          ))}
          <button
            onClick={() => updateSettings({ ...settings, hour12: !settings.hour12 })}
            className="rounded-full border border-hairline bg-raised/60 px-4 py-1.5 text-xs text-ivory"
          >
            Clock: {settings.hour12 ? '12-hour' : '24-hour'}
          </button>
          <select
            id="settings-highlat"
            name="settings-highlat"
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
            id="settings-hijri-offset"
            name="settings-hijri-offset"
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
          <label htmlFor="settings-manual-label" className="text-xs text-muted">
            Custom City / Label
            <input
              id="settings-manual-label"
              name="settings-manual-label"
              value={manualLabel}
              onChange={(e) => setManualLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
            />
          </label>
          <label htmlFor="settings-manual-lat" className="text-xs text-muted">
            Latitude
            <input
              id="settings-manual-lat"
              name="settings-manual-lat"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
            />
          </label>
          <label htmlFor="settings-manual-lon" className="text-xs text-muted">
            Longitude
            <input
              id="settings-manual-lon"
              name="settings-manual-lon"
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
          <label htmlFor="settings-qaza-target" className="flex items-center gap-3 text-muted">
            Daily Qaza-e-Umri Target
            <input
              id="settings-qaza-target"
              name="settings-qaza-target"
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
            <label key={f.key} htmlFor={`settings-window-${f.key}`} className="text-xs text-muted">
              {f.label}
              <input
                id={`settings-window-${f.key}`}
                name={`settings-window-${f.key}`}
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
              <label key={k} htmlFor={`settings-offset-${k}`} className="text-[11px] capitalize text-muted">
                {k}
                <input
                  id={`settings-offset-${k}`}
                  name={`settings-offset-${k}`}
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
                : 'Live alerts fire while أَلِيشَا is open; export .ics to sync all Salah & Adhkar alarms to your phone Calendar app too.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="xs"
              onClick={async () => {
                const res = await requestNativeNotificationPermissions();
                if (res.granted) {
                  if (isNativeAndroid()) {
                    if (settings.notifications.liveShadeCountdown) {
                      await setNativeLiveNotification(true);
                    }
                  } else {
                    await showWebNotification(
                      'أَلِيشَا · Salah & Adhkar Active',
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
                  if (isNativeAndroid()) openNativeNotificationSettings();
                }
              }}
            >
              <Bell className="h-3.5 w-3.5" /> Enable Alerts
            </Button>
            {isNativeAndroid() && (
              <Button variant="outline" size="xs" onClick={() => openNativeNotificationSettings()}>
                App Notif Settings
              </Button>
            )}
            <Button
              variant="subtle"
              size="xs"
              onClick={async () => {
                const perm = await requestNativeNotificationPermissions();
                if (!perm.granted) {
                  toast.error('Notifications are blocked — allow them in browser or phone settings first.');
                  if (isNativeAndroid()) openNativeNotificationSettings();
                  return;
                }
                const sent = await showWebNotification(
                  'Evening Adhkar (Full Set)',
                  'Sayyidul Istighfar, A’udhu bikalimatillah (3×), Bismillahilladhi la yadurru (3×), and 3 Quls (3×).',
                  '/dhikr?situation=evening'
                );
                if (sent) toast.success('Sample Adhkar notification sent');
                else toast.error('Could not show notification on this browser — check site notification settings.');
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
            <label htmlFor="settings-sleep-time" className="flex items-center gap-2 text-xs text-muted">
              Sleep Adhkar time
              <input
                id="settings-sleep-time"
                name="settings-sleep-time"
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
                { key: 'dailyAyah', label: 'Daily Ayah · Morning Qur’an verse & reflection' },
                { key: 'dailyHadith', label: 'Daily Hadith · Evening Sahih narration & commentary' },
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
          <div className="grid gap-3 pt-2 border-t border-hairline/45 sm:grid-cols-2">
            <label htmlFor="settings-daily-ayah-time" className="flex items-center justify-between gap-2 text-xs text-muted">
              Daily Ayah time
              <input
                id="settings-daily-ayah-time"
                name="settings-daily-ayah-time"
                type="time"
                value={settings.notifications.dailyAyahTime || '08:30'}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    notifications: { ...settings.notifications, dailyAyahTime: e.target.value || '08:30' },
                  })
                }
                className="h-8 rounded-lg border border-hairline bg-raised px-2 font-mono text-xs text-ivory"
              />
            </label>
            <label htmlFor="settings-daily-hadith-time" className="flex items-center justify-between gap-2 text-xs text-muted">
              Daily Hadith time
              <input
                id="settings-daily-hadith-time"
                name="settings-daily-hadith-time"
                type="time"
                value={settings.notifications.dailyHadithTime || '19:30'}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    notifications: { ...settings.notifications, dailyHadithTime: e.target.value || '19:30' },
                  })
                }
                className="h-8 rounded-lg border border-hairline bg-raised px-2 font-mono text-xs text-ivory"
              />
            </label>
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
                    <div className="mt-0.5 break-words text-[11px] leading-snug text-muted">{a.body}</div>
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
              <label key={p} htmlFor={`settings-sound-${p}`} className="text-[11px] capitalize text-muted">
                {p}
                <select
                  id={`settings-sound-${p}`}
                  name={`settings-sound-${p}`}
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
          {/* 4 Flagship Core Themes: Dark, Soft, Light & Soft Pink */}
          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
              Core Themes
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  { id: 'midnight', label: 'Dark', desc: 'Obsidian & brass', swatch: '#0b0d12', ring: '#d6ac5c' },
                  { id: 'soft', label: 'Soft', desc: 'Muted warm stone', swatch: '#2c2b28', ring: '#dab676' },
                  { id: 'parchment', label: 'Light', desc: 'Warm ivory paper', swatch: '#f6f1e6', ring: '#926620' },
                  { id: 'blush', label: 'Baby Pink', desc: 'Soft petal pink', swatch: '#f9d3e3', ring: '#bc4874' },
                ] as { id: ThemePreference; label: string; desc: string; swatch: string; ring: string }[]
              ).map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => updateSettings({ ...settings, theme: t.id })}
                    className={cn(
                      'flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-all active:scale-[0.98]',
                      active
                        ? 'border-brass bg-brass/12 text-ivory'
                        : 'border-hairline/75 bg-surface/60 text-muted hover:border-brass/45 hover:text-ivory'
                    )}
                  >
                    <span
                      className="h-6 w-6 rounded-full border-2 shadow-sm"
                      style={{ backgroundColor: t.swatch, borderColor: t.ring }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-ivory">{t.label}</div>
                      <div className="text-[10.5px] text-subtle">{t.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <div className="mb-2 text-[10.5px] uppercase tracking-[0.14em] text-subtle">
                Sky & Classic Editions
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto Living Sky' },
                    { id: 'lapis', label: 'Royal Lapis' },
                    { id: 'emerald', label: 'Emerald Night' },
                    { id: 'stone', label: 'Andalusian Stone' },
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
            </div>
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

          <button
            onClick={() =>
              updateSettings({
                ...settings,
                visual: { ...settings.visual, haptics: !(settings.visual?.haptics ?? true) },
              })
            }
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
              (settings.visual?.haptics ?? true) ? 'border-brass/45 bg-brass/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
            )}
          >
            <span>Vibration &amp; Haptics (Dhikr Counter, 99 Names, Qibla &amp; Taps)</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                (settings.visual?.haptics ?? true) ? 'bg-brass text-brass-contrast' : 'bg-raised text-subtle'
              )}
            >
              {(settings.visual?.haptics ?? true) ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Both English Font Pickers, Letter Spacing & Custom Text Color */}
          <div className="space-y-4 border-t border-hairline/50 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label htmlFor="settings-display-font" className="text-xs text-muted">
                Heading / Display Font
                <select
                  id="settings-display-font"
                  name="settings-display-font"
                  value={settings.visual?.displayFont || 'lora'}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      visual: { ...settings.visual, displayFont: e.target.value as DisplayFontId },
                    })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                >
                  <option value="lora">Lora (Balanced Editorial Serif)</option>
                  <option value="playfair">Playfair Display (Classic Serif)</option>
                  <option value="jakarta">Plus Jakarta Sans (Clean Modern)</option>
                  <option value="inter">Inter (Crisp Neutral)</option>
                  <option value="dm_sans">DM Sans (Soft Geometric)</option>
                  <option value="instrument">Instrument Serif (Condensed)</option>
                </select>
              </label>
              <label htmlFor="settings-body-font" className="text-xs text-muted">
                Body &amp; Interface Font
                <select
                  id="settings-body-font"
                  name="settings-body-font"
                  value={settings.visual?.bodyFont || 'jakarta'}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      visual: { ...settings.visual, bodyFont: e.target.value as BodyFontId },
                    })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                >
                  <option value="jakarta">Plus Jakarta Sans</option>
                  <option value="inter">Inter (Open Spacing)</option>
                  <option value="dm_sans">DM Sans</option>
                  <option value="nunito">Nunito (Rounded &amp; Friendly)</option>
                  <option value="lora">Lora (Literary Serif)</option>
                  <option value="source_serif">Source Serif 4 (Book Reading)</option>
                </select>
              </label>
            </div>

            {/* Dedicated Offline Urdu Font Pickers (Display + Body with Live Preview) */}
            <div className="space-y-3 border-t border-hairline/45 pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label htmlFor="settings-urdu-display-font" className="text-xs text-muted">
                  {isUr ? 'اردو سرخیوں کا فونٹ (Display)' : 'Urdu Heading / Display Font'}
                  <select
                    id="settings-urdu-display-font"
                    name="settings-urdu-display-font"
                    value={settings.visual?.urduDisplayFont || 'gulzar'}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, urduDisplayFont: e.target.value as UrduFontId },
                      })
                    }
                    className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                  >
                    {URDU_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} — {f.styleHint}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="settings-urdu-body-font" className="text-xs text-muted">
                  {isUr ? 'اردو متن اور ترجمے کا فونٹ (Body)' : 'Urdu Body & Translation Font'}
                  <select
                    id="settings-urdu-body-font"
                    name="settings-urdu-body-font"
                    value={settings.visual?.urduBodyFont || 'nastaliq'}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, urduBodyFont: e.target.value as UrduFontId },
                      })
                    }
                    className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                  >
                    {URDU_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} — {f.styleHint}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {URDU_FONTS.map((f) => {
                  const selected = (settings.visual?.urduBodyFont || 'nastaliq') === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        updateSettings({
                          ...settings,
                          visual: { ...settings.visual, urduBodyFont: f.id, urduDisplayFont: f.id },
                        })
                      }
                      className={cn(
                        'flex flex-col items-stretch rounded-2xl border p-3 text-right transition-colors',
                        selected ? 'border-brass bg-brass/14' : 'border-hairline bg-raised/35 hover:border-brass/45'
                      )}
                    >
                      <span className="text-left text-[11px] font-semibold text-ivory">{f.label}</span>
                      <span className="text-left text-[10px] text-subtle">{f.styleHint}</span>
                      <span
                        dir="rtl"
                        className="mt-2 text-base leading-[2.1] text-brass"
                        style={{ fontFamily: `${f.cssVar}, sans-serif` }}
                      >
                        سکون اور استقامت کا سفر
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-muted">Letter Spacing (Fix Tight Text)</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['tight', 'normal', 'relaxed', 'airy'] as FontTrackingId[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, fontTracking: tr },
                      })
                    }
                    className={cn(
                      'rounded-xl border py-2 text-xs font-medium capitalize',
                      (settings.visual?.fontTracking || 'normal') === tr
                        ? 'border-brass bg-brass text-brass-contrast font-semibold'
                        : 'border-hairline bg-raised/40 text-muted hover:text-ivory'
                    )}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            </div>

            {/* Extra Customization: UI Size (4 levels), Card Corner Silhouette, Qur'an Translation Language & Custom Accent */}
            <div className="space-y-4 border-t border-hairline/45 pt-4">
              <div>
                <div className="mb-1.5 text-xs text-muted">
                  {isUr ? 'الفاظ اور انٹرفیس کا سائز' : 'Reading & Interface Text Size'}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: isUr ? 'چھوٹا' : 'Compact' },
                      { id: 'normal', label: isUr ? 'مناسب' : 'Normal' },
                      { id: 'large', label: isUr ? 'بڑا' : 'Large' },
                      { id: 'xlarge', label: isUr ? 'بہت بڑا' : 'XL' },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updateSettings({ ...settings, uiScale: sz.id })}
                      className={cn(
                        'rounded-xl border py-2 text-xs font-medium',
                        settings.uiScale === sz.id
                          ? 'border-brass bg-brass text-brass-contrast font-semibold'
                          : 'border-hairline bg-raised/40 text-muted hover:text-ivory'
                      )}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-xs text-muted">
                    {isUr ? 'کارڈ کونوں کا انداز' : 'Card Corner Style'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'rounded', label: isUr ? 'گول' : 'Soft' },
                        { id: 'editorial', label: isUr ? 'کتابی' : 'Editorial' },
                        { id: 'sharp', label: isUr ? 'نوکیلا' : 'Sharp' },
                      ] as { id: CardStyleId; label: string }[]
                    ).map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            ...settings,
                            visual: { ...settings.visual, cardStyle: cs.id },
                          })
                        }
                        className={cn(
                          'rounded-xl border py-2 text-xs font-medium',
                          (settings.visual?.cardStyle || 'rounded') === cs.id
                            ? 'border-brass bg-brass text-brass-contrast font-semibold'
                            : 'border-hairline bg-raised/40 text-muted hover:text-ivory'
                        )}
                      >
                        {cs.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs text-muted">
                    {isUr ? 'قرآن ترجمہ کی زبان' : 'Qur’an Translation Mode'}
                  </div>
                  <select
                    aria-label="Qur'an Translation Mode"
                    value={settings.audio.translationMode || 'auto'}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        audio: { ...settings.audio, translationMode: e.target.value as TranslationModeId },
                      })
                    }
                    className="h-[38px] w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
                  >
                    <option value="auto">{isUr ? 'خودکار (ایپ کی زبان)' : 'Auto (follow app language)'}</option>
                    <option value="ur">{isUr ? 'صرف اردو (بیان القرآن)' : 'Urdu only (Bayan-ul-Quran)'}</option>
                    <option value="en">{isUr ? 'صرف انگریزی' : 'English only (Mufti Taqi Usmani)'}</option>
                    <option value="both">{isUr ? 'دونوں ساتھ (اردو + انگریزی)' : 'Bilingual (Urdu + English)'}</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 text-xs text-muted">
                  <span>{isUr ? 'اپنا پسندیدہ ایکسینٹ رنگ' : 'Custom Accent Color'}</span>
                  <input
                    type="color"
                    aria-label="Custom accent color picker"
                    value={settings.visual?.customAccentHex || '#d6ac5c'}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, customAccentHex: e.target.value },
                      })
                    }
                    className="h-8 w-10 cursor-pointer rounded-lg border border-hairline bg-transparent"
                  />
                  {settings.visual?.customAccentHex && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({
                          ...settings,
                          visual: { ...settings.visual, customAccentHex: '' },
                        })
                      }
                      className="text-[11px] text-brass hover:underline"
                    >
                      {t('reset')}
                    </button>
                  )}
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      ...settings,
                      theme: 'auto',
                      uiScale: 'normal',
                      visual: {
                        ...settings.visual,
                        accent: 'brass',
                        motion: 'full',
                        cardDensity: 'balanced',
                        touchGlow: true,
                        displayFont: 'lora',
                        bodyFont: 'jakarta',
                        urduDisplayFont: 'gulzar',
                        urduBodyFont: 'nastaliq',
                        fontTracking: 'normal',
                        cardStyle: 'rounded',
                        customAccentHex: '',
                        textColorPreset: 'theme',
                      },
                    })
                  }
                  className="rounded-full border border-hairline px-3 py-1.5 text-[11px] text-muted hover:border-brass/50 hover:text-ivory"
                >
                  {isUr ? 'ڈیزائن ڈیفالٹ پر واپس لائیں' : 'Reset Appearance Defaults'}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-muted">Text Ink Color</div>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'theme', label: 'Theme Default' },
                    { id: 'crisp_white', label: 'Crisp White' },
                    { id: 'warm_cream', label: 'Warm Cream' },
                    { id: 'soft_rose', label: 'Soft Rose' },
                    { id: 'deep_ink', label: 'Deep Ink' },
                    { id: 'custom', label: 'Custom' },
                  ] as { id: TextColorPresetId; label: string }[]
                ).map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, textColorPreset: tc.id },
                      })
                    }
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium',
                      (settings.visual?.textColorPreset || 'theme') === tc.id
                        ? 'border-brass bg-brass text-brass-contrast font-semibold'
                        : 'border-hairline text-muted hover:text-ivory'
                    )}
                  >
                    {tc.label}
                  </button>
                ))}
                {settings.visual?.textColorPreset === 'custom' && (
                  <input
                    aria-label="Custom text color"
                    type="color"
                    value={settings.visual?.customTextColor || '#f3efe6'}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        visual: { ...settings.visual, customTextColor: e.target.value },
                      })
                    }
                    className="h-8 w-10 cursor-pointer rounded-lg border border-hairline bg-transparent p-0.5"
                  />
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateSettings({
                ...settings,
                audio: { ...settings.audio, keepScreenOn: !(settings.audio.keepScreenOn ?? true) },
              })
            }
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
              (settings.audio.keepScreenOn ?? true) ? 'border-sacred/45 bg-sacred/10 text-ivory' : 'border-hairline/60 bg-raised/30 text-muted'
            )}
          >
            <span>Keep Screen Awake While Qur’an Recitation Plays</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                (settings.audio.keepScreenOn ?? true) ? 'bg-sacred text-sacred-contrast' : 'bg-raised text-subtle'
              )}
            >
              {(settings.audio.keepScreenOn ?? true) ? 'ON' : 'OFF'}
            </span>
          </button>
        </section>

        <section className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-2xl text-ivory">Recitation & Arabic Script</h2>
          <label htmlFor="settings-reciter" className="block text-xs text-muted">
            Default Reciter
            <select
              id="settings-reciter"
              name="settings-reciter"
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
          <label htmlFor="settings-arabic-font" className="block text-xs text-muted">
            Arabic Font (Global)
            <select
              id="settings-arabic-font"
              name="settings-arabic-font"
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
            <label htmlFor="settings-speed" className="block text-xs text-muted">
              Default Speed
              <select
                id="settings-speed"
                name="settings-speed"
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
            <label htmlFor="settings-hifz-pause" className="block text-xs text-muted">
              Hifz Pause Mode
              <select
                id="settings-hifz-pause"
                name="settings-hifz-pause"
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
              <span className="pr-2 leading-snug">Show English</span>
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
              <span className="pr-2 leading-snug">Inline Tafsir</span>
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
              id="settings-import-mode"
              name="settings-import-mode"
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
