'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  acquireGpsLocation,
  drainPendingNativeActions,
  hapticTap,
  isNativeAndroid,
  playAcousticCue,
  scheduleNativeAlerts,
  setNativeLiveNotification,
  showWebNotification,
  syncNativeWidgets,
} from './native-bridge';
import {
  buildUpcomingAlerts,
  evaluateSalahState,
  getPrayerLabel,
  type ActiveSalahState,
} from './salah-engine';
import {
  addQazaEntry,
  DEFAULT_SETTINGS,
  getActivePurityCycle,
  getDayPrayerLog,
  getTodayDhikrCounts,
  incrementDhikr,
  isDateExcusedForPrayer,
  loadQazaLedger,
  loadSettings,
  loadTasks,
  runMidnightQazaRollover,
  saveSettings,
  saveTasks,
  togglePrayerLogged,
} from './storage';
import { ADHKAR_LIBRARY } from './adhkar-knowledge';
import type { AppSettings, DailyPrayerLog, ObligatoryKey, PurityCycle, QazaLedgerItem } from './types';
import { formatClock, formatCountdown, getDateKey } from './utils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppContextValue {
  mounted: boolean;
  now: Date;
  dateKey: string;
  settings: AppSettings;
  todayLog: DailyPrayerLog;
  salahState: ActiveSalahState;
  qazaLedger: QazaLedgerItem[];
  activePurityCycle: PurityCycle | null;
  pendingQazaCount: number;
  pendingTasksCount: number;
  canInstallPwa: boolean;
  isStandalone: boolean;
  triggerPwaInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  updateSettings: (next: AppSettings) => void;
  refreshLocationFromGps: () => Promise<boolean>;
  markPrayer: (key: ObligatoryKey, force?: boolean) => void;
  refreshAll: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [version, setVersion] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const refreshAll = useCallback(() => {
    setSettings(loadSettings());
    setVersion((v) => v + 1);
  }, []);

  // Restore from IndexedDB mirror if localStorage was ever cleared by an update
  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded);
    const currentNow = new Date();
    setNow(currentNow);
    runMidnightQazaRollover(currentNow, loaded.location.timeZone);
    setMounted(true);

    import('./storage').then((m) => m.hydrateFromMirrorIfNeeded()).catch(() => {});

    // Register service worker cleanly
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onSettings = () => setSettings(loadSettings());
    const onDataChange = () => setVersion((v) => v + 1);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('alisha:settings-changed', onSettings);
    window.addEventListener('alisha:salah-changed', onDataChange);
    window.addEventListener('alisha:tasks-changed', onDataChange);
    window.addEventListener('alisha:dhikr-changed', onDataChange);
    window.addEventListener('alisha:purity-changed', onDataChange);
    window.addEventListener('alisha:fasts-changed', onDataChange);
    window.addEventListener('keydown', onKeyDown);

    // PWA Installability capture
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    // Battery-friendly 1-second clock tick: pauses cleanly while tab/app is backgrounded!
    let timer: number | null = window.setInterval(() => setNow(new Date()), 1000);
    const onVisibility = () => {
      if (document.hidden) {
        if (timer !== null) {
          window.clearInterval(timer);
          timer = null;
        }
      } else {
        setNow(new Date());
        if (timer === null) timer = window.setInterval(() => setNow(new Date()), 1000);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('alisha:settings-changed', onSettings);
      window.removeEventListener('alisha:salah-changed', onDataChange);
      window.removeEventListener('alisha:tasks-changed', onDataChange);
      window.removeEventListener('alisha:dhikr-changed', onDataChange);
      window.removeEventListener('alisha:purity-changed', onDataChange);
      window.removeEventListener('alisha:fasts-changed', onDataChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('keydown', onKeyDown);
      if (timer !== null) window.clearInterval(timer);
    };
  }, []);

  // Process pending widget/notification actions on focus/mount
  useEffect(() => {
    if (!mounted) return;
    const drain = async () => {
      const actions = await drainPendingNativeActions();
      if (!actions.length) return;
      const keyToday = getDateKey(new Date(), settings.location.timeZone);
      for (const act of actions) {
        const targetDate = act.dateKey || keyToday;
        if (act.type === 'MARK_PRAYED') {
          togglePrayerLogged(targetDate, act.key as ObligatoryKey, true);
        } else if (act.type === 'TAP_DHIKR') {
          incrementDhikr(keyToday, act.key, 1);
        } else if (act.type === 'COMPLETE_TASK') {
          const tasks = loadTasks();
          saveTasks(tasks.map((t) => (t.id === act.key ? { ...t, completed: true, completedAt: new Date().toISOString() } : t)));
        }
      }
      refreshAll();
    };
    drain();
    window.addEventListener('focus', drain);
    return () => window.removeEventListener('focus', drain);
  }, [mounted, refreshAll, settings.location.timeZone]);

  const dateKey = useMemo(
    () => getDateKey(now, settings.location.timeZone),
    [now, settings.location.timeZone]
  );

  const todayLog = useMemo(() => {
    if (!mounted) return { date: dateKey, prayed: { fajr: null, dhuhr: null, asr: null, maghrib: null, isha: null, witr: null }, qazaMarked: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false, witr: false } };
    void version;
    return getDayPrayerLog(dateKey);
  }, [dateKey, mounted, version]);

  const salahState = useMemo(
    () => evaluateSalahState(now, settings, todayLog),
    [now, settings, todayLog]
  );

  const qazaLedger = useMemo(() => {
    if (!mounted) return [];
    void version;
    return loadQazaLedger();
  }, [mounted, version]);

  const activePurityCycle = useMemo(() => {
    if (!mounted) return null;
    void version;
    return getActivePurityCycle() || isDateExcusedForPrayer(dateKey);
  }, [mounted, version, dateKey]);

  const pendingQazaCount = useMemo(
    () => qazaLedger.filter((i) => !i.completedAt).length,
    [qazaLedger]
  );

  const pendingTasksCount = useMemo(() => {
    if (!mounted) return 0;
    void version;
    return loadTasks().filter((t) => !t.completed).length;
  }, [mounted, version]);

  // Apply Living Sky + Theme + UI Scale attributes on <html>
  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    if (settings.theme === 'auto') {
      html.removeAttribute('data-theme');
      html.setAttribute('data-sky', salahState.skyPhase);
    } else {
      html.setAttribute('data-theme', settings.theme);
      html.setAttribute('data-sky', salahState.skyPhase);
    }
    html.setAttribute('data-ui-scale', settings.uiScale);
    html.setAttribute('data-arabic-font', settings.audio.arabicFont || 'scheherazade');
    html.setAttribute('data-accent', settings.visual?.accent || 'brass');
    html.setAttribute('data-motion', settings.visual?.motion || 'full');
    html.setAttribute('data-touch-glow', (settings.visual?.touchGlow ?? true) ? 'on' : 'off');
    html.setAttribute('data-display-font', settings.visual?.displayFont || 'lora');
    html.setAttribute('data-body-font', settings.visual?.bodyFont || 'jakarta');
    html.setAttribute('data-urdu-display-font', settings.visual?.urduDisplayFont || 'gulzar');
    html.setAttribute('data-urdu-body-font', settings.visual?.urduBodyFont || 'nastaliq');
    html.setAttribute('data-font-tracking', settings.visual?.fontTracking || 'normal');
    html.setAttribute('data-card-style', settings.visual?.cardStyle || 'rounded');
    html.setAttribute('data-text-color', settings.visual?.textColorPreset || 'theme');
    if (settings.visual?.customAccentHex && /^#[0-9a-fA-F]{6}$/.test(settings.visual.customAccentHex)) {
      const h = settings.visual.customAccentHex.slice(1);
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      html.style.setProperty('--accent-rgb', `${r} ${g} ${b}`);
      html.style.setProperty('--accent-strong-rgb', `${Math.min(255, r + 18)} ${Math.min(255, g + 18)} ${Math.min(255, b + 18)}`);
    } else {
      html.style.removeProperty('--accent-rgb');
      html.style.removeProperty('--accent-strong-rgb');
    }
    const lang = settings.language === 'ur' ? 'ur' : 'en';
    html.setAttribute('data-lang', lang);
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
    if (settings.visual?.customTextColor && /^#[0-9a-fA-F]{6}$/.test(settings.visual.customTextColor)) {
      const hex = settings.visual.customTextColor.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      html.style.setProperty('--custom-text-rgb', `${r} ${g} ${b}`);
    }
  }, [
    mounted,
    salahState.skyPhase,
    settings.theme,
    settings.uiScale,
    settings.audio.arabicFont,
    settings.visual?.accent,
    settings.visual?.motion,
    settings.visual?.touchGlow,
    settings.visual?.displayFont,
    settings.visual?.bodyFont,
    settings.visual?.urduDisplayFont,
    settings.visual?.urduBodyFont,
    settings.visual?.fontTracking,
    settings.visual?.cardStyle,
    settings.visual?.customAccentHex,
    settings.visual?.textColorPreset,
    settings.visual?.customTextColor,
    settings.language,
  ]);

  // Update home screen PWA badge when supported
  useEffect(() => {
    if (!mounted || typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & { setAppBadge?: (c?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    const total = pendingQazaCount;
    if (typeof nav.setAppBadge === 'function') {
      if (total > 0) nav.setAppBadge(total).catch(() => {});
      else nav.clearAppBadge?.().catch(() => {});
    }
  }, [mounted, pendingQazaCount]);

  // Auto-log missed prayer today when its window closes — AUTOMATICALLY SKIPPED during Hayd/Nifas!
  useEffect(() => {
    if (!mounted || activePurityCycle) return;
    const hasStartedAnyToday = Object.values(todayLog.prayed).some(Boolean);
    if (!hasStartedAnyToday && qazaLedger.length === 0) return;
    let added = false;
    for (const p of salahState.missedSinceLastCheck) {
      if (!todayLog.qazaMarked[p]) {
        addQazaEntry(dateKey, p, 'missed_window');
        added = true;
      }
    }
    if (added) setVersion((v) => v + 1);
  }, [activePurityCycle, dateKey, mounted, qazaLedger.length, salahState.missedSinceLastCheck, todayLog]);

  // Sync Native Android Widgets + Live Notification + AlarmManager (throttled on state/data change)
  const syncSignature = `${dateKey}-${salahState.kind}-${salahState.targetEnd.getTime()}-${pendingQazaCount}-${pendingTasksCount}-${version}-${settings.location.label}-${settings.method}-${settings.madhab}-${settings.notifications.liveShadeCountdown}`;
  useEffect(() => {
    if (!mounted) return;
    const tz = settings.location.timeZone;
    const sch = salahState.schedule;
    const dhikrCounts = getTodayDhikrCounts(dateKey);
    const featured = ADHKAR_LIBRARY[now.getHours() % ADHKAR_LIBRARY.length];
    const tasks = loadTasks().slice(0, 3).map((t) => ({
      id: t.id,
      title: t.title,
      completed: t.completed,
    }));

    const missedSet = new Set(salahState.missedSinceLastCheck);
    const isExcused = Boolean(activePurityCycle);
    const excusedKindLabel = activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd';
    syncNativeWidgets({
      updatedAt: Date.now(),
      locationLabel: settings.location.label,
      methodLabel: sch.methodLabel,
      skyPhase: salahState.skyPhase,
      headline: isExcused ? `Excused · ${excusedKindLabel}` : salahState.headline,
      shortBadge: isExcused ? `Excused · ${excusedKindLabel}` : salahState.shortBadge,
      severity: isExcused ? 'preferred' : salahState.severity,
      excused: isExcused,
      excusedLabel: excusedKindLabel,
      targetEndMs: salahState.targetEnd.getTime(),
      windowStartMs: salahState.windowStart.getTime(),
      currentPrayer: isExcused ? null : salahState.currentPrayer,
      nextPrayer: getPrayerLabel(salahState.nextPrayer),
      nextPrayerTimeMs: salahState.nextPrayerTime.getTime(),
      qazaCount: pendingQazaCount,
      prayers: [
        { key: 'fajr', label: 'Fajr', time: formatClock(sch.fajr, tz, settings.hour12), prayed: Boolean(todayLog.prayed.fajr), missed: missedSet.has('fajr') },
        { key: 'dhuhr', label: 'Dhuhr', time: formatClock(sch.dhuhr, tz, settings.hour12), prayed: Boolean(todayLog.prayed.dhuhr), missed: missedSet.has('dhuhr') },
        { key: 'asr', label: 'Asr', time: formatClock(sch.asr, tz, settings.hour12), prayed: Boolean(todayLog.prayed.asr), missed: missedSet.has('asr') },
        { key: 'maghrib', label: 'Maghrib', time: formatClock(sch.maghrib, tz, settings.hour12), prayed: Boolean(todayLog.prayed.maghrib), missed: missedSet.has('maghrib') },
        { key: 'isha', label: 'Isha', time: formatClock(sch.isha, tz, settings.hour12), prayed: Boolean(todayLog.prayed.isha), missed: missedSet.has('isha') },
        { key: 'witr', label: 'Witr', time: 'Wajib', prayed: Boolean(todayLog.prayed.witr), missed: missedSet.has('witr') },
      ],
      tasks,
      featuredDhikr: {
        id: featured.id,
        arabic: featured.arabic,
        translation: featured.translation,
        note: featured.rootMeaning,
        count: dhikrCounts[featured.id] || 0,
        goal: featured.targetDaily,
      },
    });
    setNativeLiveNotification(settings.notifications.liveShadeCountdown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncSignature, mounted]);

  // Battery-friendly: only reschedule Android AlarmManager when date, location, method, or notification settings change
  const alertScheduleSig = `${dateKey}-${settings.location.lat.toFixed(3)}-${settings.location.lon.toFixed(3)}-${settings.method}-${settings.madhab}-${JSON.stringify(settings.notifications)}-${JSON.stringify(settings.offsets)}-${settings.warningLeadMinutes}`;
  useEffect(() => {
    if (!mounted) return;
    scheduleNativeAlerts(buildUpcomingAlerts(new Date(), settings));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertScheduleSig, mounted]);

  // Foreground web/PWA reminder dispatcher (fires due Salah & Adhkar alerts while tab is active)
  useEffect(() => {
    if (!mounted || isNativeAndroid()) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const checkDue = () => {
      if (Notification.permission !== 'granted') return;
      const nowMs = Date.now();
      const windowLookbackMs = 90_000;
      const upcoming = buildUpcomingAlerts(new Date(nowMs - windowLookbackMs), settings);
      let fired: string[] = [];
      try {
        fired = JSON.parse(window.localStorage.getItem('alisha_fired_alerts_v1') || '[]');
      } catch {
        fired = [];
      }
      const firedSet = new Set(fired);
      let changed = false;

      for (const item of upcoming) {
        const key = `${item.title}@${Math.floor(item.at / 60_000)}`;
        if (item.at <= nowMs && item.at >= nowMs - windowLookbackMs && !firedSet.has(key)) {
          firedSet.add(key);
          changed = true;
          showWebNotification(item.title, item.body, item.url || '/salah');
          if (item.sound === 'takbir') playAcousticCue('takbir');
          else if (item.sound === 'chime') playAcousticCue('chime');
        }
      }

      if (changed) {
        try {
          window.localStorage.setItem(
            'alisha_fired_alerts_v1',
            JSON.stringify(Array.from(firedSet).slice(-120))
          );
        } catch {
          // ignore
        }
      }
    };

    checkDue();
    const id = window.setInterval(checkDue, 15_000);
    return () => window.clearInterval(id);
  }, [mounted, settings]);

  // Live Current-Salah Countdown in Web/PWA Notification Center (updates silently every 60s when ON; closes cleanly when OFF)
  const liveNotifBucket = Math.floor(now.getTime() / 60_000);
  useEffect(() => {
    if (!mounted || isNativeAndroid()) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const tag = 'alisha-live-salah';
    navigator.serviceWorker?.getRegistration().then(async (reg) => {
      if (!reg) return;
      if (!settings.notifications.liveShadeCountdown) {
        const existing = await reg.getNotifications({ tag });
        existing.forEach((n) => n.close());
        return;
      }
      const minsLeft = Math.max(0, Math.round(salahState.remainingSeconds / 60));
      const h = Math.floor(minsLeft / 60);
      const m = minsLeft % 60;
      const leftStr = h > 0 ? `${h}h ${m}m left` : `${m}m left`;
      const title = activePurityCycle
        ? `Excused (${activePurityCycle.kind === 'nifas' ? 'Nifas' : 'Hayd'}) · No Qaza owed`
        : `${salahState.shortBadge} · ${leftStr}`;
      const body = activePurityCycle
        ? `Dhikr, Duas & listening to Qur’an remain rewarded. Next window: ${getPrayerLabel(salahState.nextPrayer)} at ${formatClock(salahState.nextPrayerTime, settings.location.timeZone, settings.hour12)}.`
        : `${settings.location.label} · Next: ${getPrayerLabel(salahState.nextPrayer)} at ${formatClock(salahState.nextPrayerTime, settings.location.timeZone, settings.hour12)}`;
      try {
        await reg.showNotification(title, {
          body,
          tag,
          silent: true,
          requireInteraction: false,
          icon: '/icons/icon-192.png',
          badge: '/icons/badge-96.png',
          data: { url: activePurityCycle ? '/purity/' : '/salah/' },
        });
      } catch {
        // ignore unsupported browser flags
      }
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, liveNotifBucket, settings.notifications.liveShadeCountdown, activePurityCycle, salahState.shortBadge]);

  const triggerPwaInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installPrompt) return 'unavailable';
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setIsStandalone(true);
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }, [installPrompt]);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const refreshLocationFromGps = useCallback(async () => {
    const loc = await acquireGpsLocation();
    if (!loc) return false;
    const next = { ...settings, location: loc };
    updateSettings(next);
    return true;
  }, [settings, updateSettings]);

  const markPrayer = useCallback(
    (key: ObligatoryKey, force?: boolean) => {
      hapticTap('medium');
      togglePrayerLogged(dateKey, key, force);
      setVersion((v) => v + 1);
    },
    [dateKey]
  );

  // Also keep document title crisp & alive on desktop tabs when urgent
  useEffect(() => {
    if (!mounted) return;
    if (salahState.severity === 'warning' || salahState.severity === 'forbidden' || salahState.severity === 'makruh') {
      document.title = `${formatCountdown(salahState.remainingSeconds)} · ${salahState.shortBadge} — أَلِيشَا`;
    } else {
      document.title = 'أَلِيشَا';
    }
  }, [mounted, salahState.remainingSeconds, salahState.severity, salahState.shortBadge]);

  return (
    <AppContext.Provider
      value={{
        mounted,
        now,
        dateKey,
        settings,
        todayLog,
        salahState,
        qazaLedger,
        activePurityCycle,
        pendingQazaCount,
        pendingTasksCount,
        canInstallPwa: Boolean(installPrompt),
        isStandalone,
        triggerPwaInstall,
        searchOpen,
        setSearchOpen,
        updateSettings,
        refreshLocationFromGps,
        markPrayer,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
