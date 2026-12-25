import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Geolocation } from '@capacitor/geolocation';
import type { AlertScheduleItem } from './salah-engine';
import type { AppSettings, ObligatoryKey, SavedLocation } from './types';

interface SalahBridgeInterface {
  syncState(payload: { stateJson: string }): Promise<{ ok: boolean }>;
  scheduleAlerts(payload: { alertsJson: string }): Promise<{ ok: boolean; count?: number }>;
  setLiveNotificationEnabled(payload: { enabled: boolean }): Promise<{ ok: boolean }>;
  updateMediaState(payload: {
    title: string;
    artist: string;
    playing: boolean;
    positionMs: number;
    durationMs: number;
    speed: number;
  }): Promise<{ ok: boolean }>;
  stopMedia(): Promise<{ ok: boolean }>;
  setKeepScreenOn(payload: { enabled: boolean }): Promise<{ ok: boolean }>;
  downloadAndInstallApk(payload: { url: string; fileName?: string }): Promise<{ ok: boolean; message?: string }>;
  openNotificationSettings(): Promise<{ ok: boolean }>;
  sendTestNotification(payload: { title: string; body: string; url: string }): Promise<{ ok: boolean }>;
  consumePendingActions(): Promise<{ actionsJson: string }>;
  requestNotificationPermissions(): Promise<{ granted: boolean; exactAlarms: boolean }>;
}

const SalahBridge = registerPlugin<SalahBridgeInterface>('SalahBridge');

export async function requestNativeNotificationPermissions(): Promise<{
  granted: boolean;
  exactAlarms: boolean;
}> {
  if (!isNativeAndroid()) {
    const perm = await requestWebNotificationPermission();
    return { granted: perm === 'granted', exactAlarms: false };
  }
  try {
    return await SalahBridge.requestNotificationPermissions();
  } catch {
    return { granted: false, exactAlarms: false };
  }
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isHapticsEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const raw = window.localStorage.getItem('alisha_v1_settings');
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return parsed?.visual?.haptics !== false;
  } catch {
    return true;
  }
}

export async function hapticTap(style: 'light' | 'medium' = 'light'): Promise<void> {
  if (!isHapticsEnabled()) return;
  try {
    if (isNativeAndroid()) {
      await Haptics.impact({
        style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
      });
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'medium' ? 18 : 9);
    }
  } catch {
    // ignore unsupported device
  }
}

export function vibratePattern(pattern: number | number[]): void {
  if (!isHapticsEnabled()) return;
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported device
  }
}

export async function acquireGpsLocation(): Promise<SavedLocation | null> {
  try {
    let lat: number;
    let lon: number;

    if (isNativeAndroid()) {
      const perm = await Geolocation.requestPermissions();
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        return null;
      }
      let pos;
      try {
        pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 60_000,
        });
      } catch {
        pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300_000,
        });
      }
      lat = pos.coords.latitude;
      lon = pos.coords.longitude;
    } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
      const getPos = (high: boolean, timeout: number) =>
        new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: high,
            timeout,
            maximumAge: high ? 60_000 : 300_000,
          });
        });
      const pos = await getPos(true, 12000).catch(() => getPos(false, 10000));
      lat = pos.coords.latitude;
      lon = pos.coords.longitude;
    } else {
      return null;
    }

    const tz =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        : 'UTC';

    // Determine concise region label cleanly offline + optional reverse geocode if online
    let label = `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
    let countryCode: SavedLocation['countryCode'] = 'OTHER';

    if (lat >= 23.4 && lat <= 37.3 && lon >= 60.5 && lon <= 77.9) {
      countryCode = 'PK';
      label = Math.hypot(lat - 33.6844, lon - 73.0479) < 0.6 ? 'Islamabad Area, PK' : 'Pakistan (GPS)';
    } else if (lat >= 49.5 && lat <= 61.0 && lon >= -8.7 && lon <= 2.1) {
      countryCode = 'GB';
      label = Math.hypot(lat - 51.5072, lon + 0.1276) < 0.6 ? 'London Area, UK' : 'United Kingdom (GPS)';
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (res.ok) {
        const geo = (await res.json()) as {
          address?: { city?: string; town?: string; village?: string; county?: string; country?: string; country_code?: string };
        };
        const city = geo.address?.city || geo.address?.town || geo.address?.village || geo.address?.county;
        const country = geo.address?.country;
        const cc = geo.address?.country_code?.toUpperCase();
        if (cc === 'PK') countryCode = 'PK';
        else if (cc === 'GB') countryCode = 'GB';
        if (city && country) label = `${city}, ${country}`;
      }
    } catch {
      // Offline fallback label already set
    }

    return {
      lat,
      lon,
      label,
      countryCode,
      timeZone: tz,
      source: 'gps',
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export interface NativeWidgetSyncPayload {
  updatedAt: number;
  locationLabel: string;
  methodLabel: string;
  skyPhase: string;
  headline: string;
  shortBadge: string;
  severity: string;
  excused?: boolean;
  excusedLabel?: string;
  targetEndMs: number;
  windowStartMs: number;
  currentPrayer: ObligatoryKey | null;
  nextPrayer: string;
  nextPrayerTimeMs: number;
  qazaCount: number;
  prayers: { key: ObligatoryKey; label: string; time: string; prayed: boolean; missed: boolean }[];
  tasks: { id: string; title: string; completed: boolean }[];
  featuredDhikr: {
    id: string;
    arabic: string;
    translation: string;
    note: string;
    count: number;
    goal: number;
  };
}

export async function syncNativeWidgets(payload: NativeWidgetSyncPayload): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.syncState({ stateJson: JSON.stringify(payload) });
  } catch {
    // plugin unavailable
  }
}

export async function scheduleNativeAlerts(alerts: AlertScheduleItem[]): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.scheduleAlerts({ alertsJson: JSON.stringify(alerts) });
  } catch {
    // plugin unavailable
  }
}

export async function setNativeLiveNotification(enabled: boolean): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.setLiveNotificationEnabled({ enabled });
  } catch {
    // plugin unavailable
  }
}

export async function syncNativeMedia(payload: {
  title: string;
  artist: string;
  playing: boolean;
  positionMs: number;
  durationMs: number;
  speed: number;
}): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.updateMediaState(payload);
  } catch {
    // plugin unavailable
  }
}

export async function stopNativeMedia(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.stopMedia();
  } catch {
    // plugin unavailable
  }
}

export async function setNativeKeepScreenOn(enabled: boolean): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.setKeepScreenOn({ enabled });
  } catch {
    // ignore
  }
}

export async function installNativeApkUpdate(
  url: string,
  fileName = 'alisha-update.apk'
): Promise<{ ok: boolean; message?: string }> {
  if (!isNativeAndroid()) return { ok: false, message: 'Not running inside Android APK' };
  try {
    return await SalahBridge.downloadAndInstallApk({ url, fileName });
  } catch {
    return { ok: false, message: 'In-place update failed — use direct download link below.' };
  }
}

export async function openNativeNotificationSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SalahBridge.openNotificationSettings();
  } catch {
    // ignore
  }
}

export interface PendingNativeAction {
  type: 'MARK_PRAYED' | 'TAP_DHIKR' | 'COMPLETE_TASK';
  key: string;
  dateKey?: string;
}

export async function drainPendingNativeActions(): Promise<PendingNativeAction[]> {
  if (!isNativeAndroid()) return [];
  try {
    const res = await SalahBridge.consumePendingActions();
    if (!res?.actionsJson) return [];
    const parsed = JSON.parse(res.actionsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function requestWebNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function showWebNotification(title: string, body: string, url = '/salah'): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const res = await SalahBridge.sendTestNotification({ title, body, url });
      return Boolean(res?.ok);
    } catch {
      return false;
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch {
      return false;
    }
  }
  if (Notification.permission !== 'granted') return false;

  // Prefer ServiceWorkerRegistration.showNotification (required on Android Chrome!)
  if ('serviceWorker' in navigator) {
    try {
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        await navigator.serviceWorker.register('/sw.js').catch(() => {});
        reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 2500)),
        ]);
      }
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/badge-96.png',
          data: { url },
          tag: `alisha-${title.slice(0, 20)}`,
        });
        return true;
      }
    } catch {
      // fall through to window Notification on desktop browsers
    }
  }
  try {
    new Notification(title, { body, icon: '/icons/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}

export function playAcousticCue(kind: 'wood' | 'chime' | 'takbir' | 'bell' = 'wood'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === 'wood') {
      // Soft organic wooden bead tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.045);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'chime' || kind === 'bell') {
      const freqs = kind === 'bell' ? [523.25, 783.99, 1046.5] : [440, 659.25];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.linearRampToValueAtTime(0.07 / (i + 1), now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.08 + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 1.15);
      });
    } else {
      // Gentle two-note call cue (Takbir reminder)
      [392, 523.25, 587.33].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.16);
        gain.gain.setValueAtTime(0.001, now + i * 0.16);
        gain.gain.linearRampToValueAtTime(0.085, now + i * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.16 + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.95);
      });
    }
    setTimeout(() => ctx.close().catch(() => {}), 1400);
  } catch {
    // ignore audio block
  }
}

export function getAppSettingSoundNote(settings: AppSettings): string {
  return settings.notifications.liveShadeCountdown ? 'Live Shade Active' : 'Alerts Only';
}
