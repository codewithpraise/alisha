import { z } from 'zod';
import { PRESET_LOCATIONS } from './salah-engine';
import type {
  AkhlaqLogEntry,
  AppSettings,
  DailyPrayerLog,
  DhikrHistoryEntry,
  MuhasabahEntry,
  ObligatoryKey,
  QazaLedgerItem,
  SakinahSession,
  TaskItem,
} from './types';
import { getDateKey } from './utils';

const KEYS = {
  settings: 'alisha_v1_settings',
  prayerLogs: 'alisha_v1_prayer_logs',
  qazaLedger: 'alisha_v1_qaza_ledger',
  tasks: 'alisha_v1_tasks',
  dhikrCounts: 'alisha_v1_dhikr_history',
  dhikrGoals: 'alisha_v1_dhikr_goals',
  bookmarks: 'alisha_v1_bookmarks',
  duaBookmarks: 'alisha_v1_dua_bookmarks',
  hadithBookmarks: 'alisha_v1_hadith_bookmarks',
  lastRead: 'alisha_v1_last_read',
  muhasabah: 'alisha_v1_muhasabah',
  akhlaqLogs: 'alisha_v1_akhlaq_logs',
  sakinahSessions: 'alisha_v1_sakinah_sessions',
  routineChecks: 'alisha_v1_routine_checks',
  focusMinutes: 'alisha_v1_focus_minutes',
  offlineSurahs: 'alisha_v1_offline_audio',
  lastRolloverDate: 'alisha_v1_last_rollover',
};

export const DEFAULT_SETTINGS: AppSettings = {
  location: PRESET_LOCATIONS[0],
  method: 'auto',
  madhab: 'hanafi',
  offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  sunriseForbiddenMinutes: 20,
  zawalForbiddenMinutes: 10,
  isfirarForbiddenMinutes: 20,
  warningLeadMinutes: 10,
  hour12: true,
  theme: 'auto',
  uiScale: 'normal',
  energyMode: 'normal',
  notifications: {
    liveShadeCountdown: true,
    onEntry: true,
    warning10m: true,
    makruhStart: true,
    qazaMissed: true,
    morningAdhkar: true,
    eveningAdhkar: true,
    tahajjudWindow: false,
    taskReminders: true,
    prayerSound: {
      fajr: 'takbir',
      dhuhr: 'chime',
      asr: 'chime',
      maghrib: 'takbir',
      isha: 'chime',
    },
  },
  audio: {
    defaultReciterId: 'alafasy',
    defaultSpeed: 1,
    hifzPauseMode: '0',
    showTransliteration: false,
    showWordByWord: false,
    arabicScale: 'md',
  },
};

export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'starter-1',
    title: 'Plan today’s top three priorities around prayer windows',
    note: 'Anchor deep work between Salah rather than letting meetings cut through prayer.',
    anchorPrayer: 'dhuhr',
    durationMinutes: 15,
    completed: false,
    createdAt: new Date(0).toISOString(),
    isPriority: true,
  },
  {
    id: 'starter-2',
    title: 'Read one page of Al-Qur’an with translation & reflection',
    note: 'Slow, attentive reading with Ma’ariful Qur’an on a single verse.',
    anchorPrayer: 'fajr',
    durationMinutes: 15,
    completed: false,
    createdAt: new Date(0).toISOString(),
  },
  {
    id: 'starter-3',
    title: 'Complete evening Adhkar before Maghrib',
    note: 'Anchor gratitude, protection, and Istighfar as the day closes.',
    anchorPrayer: 'asr',
    durationMinutes: 10,
    completed: false,
    createdAt: new Date(0).toISOString(),
  },
];

function isClient(): boolean {
  return typeof window !== 'undefined';
}

function readJson<T>(key: string, fallback: T): T {
  if (!isClient()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isClient()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage quota guard
  }
}

export function loadSettings(): AppSettings {
  const saved = readJson<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    location: saved.location ? { ...DEFAULT_SETTINGS.location, ...saved.location } : DEFAULT_SETTINGS.location,
    offsets: { ...DEFAULT_SETTINGS.offsets, ...(saved.offsets || {}) },
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...(saved.notifications || {}),
      prayerSound: {
        ...DEFAULT_SETTINGS.notifications.prayerSound,
        ...(saved.notifications?.prayerSound || {}),
      },
    },
    audio: { ...DEFAULT_SETTINGS.audio, ...(saved.audio || {}) },
  };
}

export function saveSettings(next: AppSettings): void {
  writeJson(KEYS.settings, next);
  if (isClient()) {
    window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: next }));
  }
}

export function emptyDayLog(dateKey: string): DailyPrayerLog {
  return {
    date: dateKey,
    prayed: { fajr: null, dhuhr: null, asr: null, maghrib: null, isha: null, witr: null },
    qazaMarked: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false, witr: false },
  };
}

export function loadPrayerLogs(): Record<string, DailyPrayerLog> {
  return readJson<Record<string, DailyPrayerLog>>(KEYS.prayerLogs, {});
}

export function getDayPrayerLog(dateKey: string): DailyPrayerLog {
  const logs = loadPrayerLogs();
  return logs[dateKey] ?? emptyDayLog(dateKey);
}

export function togglePrayerLogged(dateKey: string, prayer: ObligatoryKey, forceValue?: boolean): DailyPrayerLog {
  const logs = loadPrayerLogs();
  const current = logs[dateKey] ?? emptyDayLog(dateKey);
  const nextVal = forceValue !== undefined ? (forceValue ? new Date().toISOString() : null) : current.prayed[prayer] ? null : new Date().toISOString();
  const updated: DailyPrayerLog = {
    ...current,
    prayed: { ...current.prayed, [prayer]: nextVal },
    qazaMarked: nextVal ? { ...current.qazaMarked, [prayer]: false } : current.qazaMarked,
  };
  logs[dateKey] = updated;
  writeJson(KEYS.prayerLogs, logs);

  // If marked prayed, also close any matching pending Qaza ledger item for that date & prayer
  if (nextVal) {
    const ledger = loadQazaLedger();
    let changed = false;
    const nextLedger = ledger.map((item) => {
      if (item.date === dateKey && item.prayer === prayer && !item.completedAt) {
        changed = true;
        return { ...item, completedAt: nextVal };
      }
      return item;
    });
    if (changed) writeJson(KEYS.qazaLedger, nextLedger);
  }
  if (isClient()) {
    window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  }
  return updated;
}

export function loadQazaLedger(): QazaLedgerItem[] {
  return readJson<QazaLedgerItem[]>(KEYS.qazaLedger, []);
}

export function addQazaEntry(date: string, prayer: ObligatoryKey, reason: QazaLedgerItem['reason'] = 'missed_window'): QazaLedgerItem[] {
  const ledger = loadQazaLedger();
  const exists = ledger.some((i) => i.date === date && i.prayer === prayer);
  if (exists) return ledger;
  const item: QazaLedgerItem = {
    id: `${date}-${prayer}`,
    date,
    prayer,
    reason,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  const next = [item, ...ledger];
  writeJson(KEYS.qazaLedger, next);
  const logs = loadPrayerLogs();
  const day = logs[date] ?? emptyDayLog(date);
  day.qazaMarked[prayer] = true;
  logs[date] = day;
  writeJson(KEYS.prayerLogs, logs);
  return next;
}

export function completeQazaEntry(id: string): QazaLedgerItem[] {
  const ledger = loadQazaLedger();
  const next = ledger.map((item) =>
    item.id === id ? { ...item, completedAt: new Date().toISOString() } : item
  );
  writeJson(KEYS.qazaLedger, next);
  if (isClient()) {
    window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  }
  return next;
}

export function removeQazaEntry(id: string): QazaLedgerItem[] {
  const next = loadQazaLedger().filter((item) => item.id !== id);
  writeJson(KEYS.qazaLedger, next);
  if (isClient()) {
    window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  }
  return next;
}

/**
 * Automatically records any missed prayers from yesterday when rolling into a new day,
 * ONLY if the user has started tracking (i.e. has at least one prayer log entry on or before yesterday).
 */
export function runMidnightQazaRollover(now: Date, timeZone?: string): void {
  if (!isClient()) return;
  const todayKey = getDateKey(now, timeZone);
  const lastRoll = window.localStorage.getItem(KEYS.lastRolloverDate);
  if (lastRoll === todayKey) return;

  const logs = loadPrayerLogs();
  const loggedDates = Object.keys(logs).sort();
  if (loggedDates.length > 0 && lastRoll && lastRoll < todayKey) {
    const yesterday = logs[lastRoll];
    if (yesterday) {
      const obligatory: ObligatoryKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'];
      for (const p of obligatory) {
        if (!yesterday.prayed[p]) {
          addQazaEntry(lastRoll, p, 'missed_window');
        }
      }
    }
  }
  window.localStorage.setItem(KEYS.lastRolloverDate, todayKey);
}

// Tasks
export function loadTasks(): TaskItem[] {
  const existing = readJson<TaskItem[] | null>(KEYS.tasks, null);
  if (existing === null) return DEFAULT_TASKS;
  return existing;
}
export function saveTasks(tasks: TaskItem[]): void {
  writeJson(KEYS.tasks, tasks);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:tasks-changed'));
}

// Focus minutes log by date
export function loadFocusMinutes(): Record<string, number> {
  return readJson<Record<string, number>>(KEYS.focusMinutes, {});
}
export function addFocusMinutes(dateKey: string, mins: number): void {
  const map = loadFocusMinutes();
  map[dateKey] = (map[dateKey] || 0) + Math.max(0, Math.round(mins));
  writeJson(KEYS.focusMinutes, map);
}

// Dhikr history & goals
export function loadDhikrHistory(): Record<string, DhikrHistoryEntry> {
  return readJson<Record<string, DhikrHistoryEntry>>(KEYS.dhikrCounts, {});
}
export function getTodayDhikrCounts(dateKey: string): Record<string, number> {
  return loadDhikrHistory()[dateKey]?.counts ?? {};
}
export function incrementDhikr(dateKey: string, dhikrId: string, delta = 1): Record<string, number> {
  const all = loadDhikrHistory();
  const entry = all[dateKey] ?? { date: dateKey, counts: {} };
  const nextVal = Math.max(0, (entry.counts[dhikrId] || 0) + delta);
  entry.counts = { ...entry.counts, [dhikrId]: nextVal };
  all[dateKey] = entry;
  writeJson(KEYS.dhikrCounts, all);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
  return entry.counts;
}
export function setDhikrCount(dateKey: string, dhikrId: string, value: number): Record<string, number> {
  const all = loadDhikrHistory();
  const entry = all[dateKey] ?? { date: dateKey, counts: {} };
  entry.counts = { ...entry.counts, [dhikrId]: Math.max(0, value) };
  all[dateKey] = entry;
  writeJson(KEYS.dhikrCounts, all);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
  return entry.counts;
}
export function loadDhikrGoals(): Record<string, number> {
  return readJson<Record<string, number>>(KEYS.dhikrGoals, {});
}
export function saveDhikrGoal(dhikrId: string, goal: number): void {
  const g = loadDhikrGoals();
  g[dhikrId] = Math.max(1, Math.min(10000, Math.round(goal)));
  writeJson(KEYS.dhikrGoals, g);
}

// Qur'an bookmarks & last read
export function loadQuranBookmarks(): string[] {
  return readJson<string[]>(KEYS.bookmarks, []);
}
export function toggleQuranBookmark(key: string): string[] {
  const cur = loadQuranBookmarks();
  const next = cur.includes(key) ? cur.filter((x) => x !== key) : [key, ...cur];
  writeJson(KEYS.bookmarks, next);
  return next;
}
export function loadLastRead(): { surah: number; ayah: number; name: string; updatedAt: string } | null {
  return readJson(KEYS.lastRead, null);
}
export function saveLastRead(surah: number, ayah: number, name: string): void {
  writeJson(KEYS.lastRead, { surah, ayah, name, updatedAt: new Date().toISOString() });
}

// Dua & Hadith bookmarks
export function loadDuaBookmarks(): string[] {
  return readJson<string[]>(KEYS.duaBookmarks, []);
}
export function toggleDuaBookmark(id: string): string[] {
  const cur = loadDuaBookmarks();
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
  writeJson(KEYS.duaBookmarks, next);
  return next;
}
export function loadHadithBookmarks(): string[] {
  return readJson<string[]>(KEYS.hadithBookmarks, []);
}
export function toggleHadithBookmark(id: string): string[] {
  const cur = loadHadithBookmarks();
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
  writeJson(KEYS.hadithBookmarks, next);
  return next;
}

// Routine planner checks
export function loadRoutineChecks(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(KEYS.routineChecks, {});
}
export function toggleRoutineCheck(id: string): Record<string, boolean> {
  const cur = loadRoutineChecks();
  const next = { ...cur, [id]: !cur[id] };
  writeJson(KEYS.routineChecks, next);
  return next;
}

// Muhasabah & Akhlaq
export function loadMuhasabah(): MuhasabahEntry[] {
  return readJson<MuhasabahEntry[]>(KEYS.muhasabah, []);
}
export function saveMuhasabah(entries: MuhasabahEntry[]): void {
  writeJson(KEYS.muhasabah, entries);
}
export function loadAkhlaqLogs(): AkhlaqLogEntry[] {
  return readJson<AkhlaqLogEntry[]>(KEYS.akhlaqLogs, []);
}
export function saveAkhlaqLogs(logs: AkhlaqLogEntry[]): void {
  writeJson(KEYS.akhlaqLogs, logs);
}

// Sakinah sessions
export function loadSakinahSessions(): SakinahSession[] {
  return readJson<SakinahSession[]>(KEYS.sakinahSessions, []);
}
export function addSakinahSession(s: SakinahSession): void {
  const next = [s, ...loadSakinahSessions()].slice(0, 200);
  writeJson(KEYS.sakinahSessions, next);
}

// Offline audio manifest (reciterId:surah -> ayah count)
export function loadOfflineAudioMap(): Record<string, { reciterId: string; surah: number; count: number; savedAt: string }> {
  return readJson(KEYS.offlineSurahs, {});
}
export function saveOfflineAudioEntry(reciterId: string, surah: number, count: number): void {
  const map = loadOfflineAudioMap();
  map[`${reciterId}:${surah}`] = { reciterId, surah, count, savedAt: new Date().toISOString() };
  writeJson(KEYS.offlineSurahs, map);
}
export function removeOfflineAudioEntry(reciterId: string, surah: number): void {
  const map = loadOfflineAudioMap();
  delete map[`${reciterId}:${surah}`];
  writeJson(KEYS.offlineSurahs, map);
}

// Backup Export / Import (strictly validated with Zod)
const ExportSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  data: z.record(z.string(), z.unknown()),
});

export function exportAllData(): string {
  const data: Record<string, unknown> = {};
  if (isClient()) {
    for (const key of Object.values(KEYS)) {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        try {
          data[key] = JSON.parse(raw);
        } catch {
          data[key] = raw;
        }
      }
    }
  }
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function importAllData(jsonText: string): { ok: boolean; error?: string } {
  if (!isClient()) return { ok: false, error: 'Client only' };
  try {
    const parsed = ExportSchema.parse(JSON.parse(jsonText));
    const allowed = new Set(Object.values(KEYS));
    for (const [k, v] of Object.entries(parsed.data)) {
      if (allowed.has(k)) {
        window.localStorage.setItem(k, JSON.stringify(v));
      }
    }
    window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: loadSettings() }));
    window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
    window.dispatchEvent(new CustomEvent('alisha:tasks-changed'));
    window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid backup file' };
  }
}

export function resetAllLocalData(): void {
  if (!isClient()) return;
  for (const key of Object.values(KEYS)) {
    window.localStorage.removeItem(key);
  }
  window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: DEFAULT_SETTINGS }));
  window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  window.dispatchEvent(new CustomEvent('alisha:tasks-changed'));
  window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
}
