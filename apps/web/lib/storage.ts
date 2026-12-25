import { openDB, type IDBPDatabase } from 'idb';
import { z } from 'zod';
import { PRESET_LOCATIONS } from './salah-engine';
import type {
  AkhlaqLogEntry,
  AppSettings,
  DailyPrayerLog,
  DhikrHistoryEntry,
  FastKind,
  FastLogEntry,
  MuhasabahEntry,
  ObligatoryKey,
  PurityCycle,
  PurityState,
  QazaLedgerItem,
  QazaUmriCounts,
  QuranPlannerItem,
  SakinahSession,
  TaskItem,
} from './types';
import { getDateKey } from './utils';

export const STORAGE_SCHEMA_VERSION = 2;

const KEYS = {
  schemaVersion: 'alisha_schema_version',
  settings: 'alisha_v1_settings',
  prayerLogs: 'alisha_v1_prayer_logs',
  qazaLedger: 'alisha_v1_qaza_ledger',
  qazaUmri: 'alisha_v1_qaza_umri',
  qazaArchive: 'alisha_v1_qaza_archive',
  fastLogs: 'alisha_v1_fast_logs',
  fastEntries: 'alisha_v2_fast_entries',
  purityState: 'alisha_v2_purity_state',
  tasks: 'alisha_v1_tasks',
  taskHistory: 'alisha_v1_task_history',
  dhikrCounts: 'alisha_v1_dhikr_history',
  dhikrGoals: 'alisha_v1_dhikr_goals',
  namesCounts: 'alisha_v1_names_counts',
  bookmarks: 'alisha_v1_bookmarks',
  duaBookmarks: 'alisha_v1_dua_bookmarks',
  hadithBookmarks: 'alisha_v1_hadith_bookmarks',
  lastRead: 'alisha_v1_last_read',
  muhasabah: 'alisha_v1_muhasabah',
  akhlaqLogs: 'alisha_v1_akhlaq_logs',
  sakinahSessions: 'alisha_v1_sakinah_sessions',
  routineChecks: 'alisha_v1_routine_checks',
  quranPlanner: 'alisha_v1_quran_planner',
  quranActivity: 'alisha_v2_quran_activity',
  focusMinutes: 'alisha_v1_focus_minutes',
  offlineSurahs: 'alisha_v1_offline_audio',
  lastRolloverDate: 'alisha_v1_last_rollover',
};

export const OBLIGATORY_KEYS: ObligatoryKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'];

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  location: PRESET_LOCATIONS[0],
  method: 'auto',
  madhab: 'hanafi',
  highLatRule: 'auto',
  hijriOffsetDays: 0,
  offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  sunriseForbiddenMinutes: 20,
  zawalForbiddenMinutes: 10,
  isfirarForbiddenMinutes: 20,
  warningLeadMinutes: 10,
  hour12: true,
  theme: 'auto',
  uiScale: 'normal',
  energyMode: 'normal',
  qazaDailyTarget: 1,
  showWomensFiqh: true,
  autoCheckUpdates: true,
  visual: {
    accent: 'brass',
    motion: 'full',
    cardDensity: 'balanced',
    touchGlow: true,
    haptics: true,
    displayFont: 'lora',
    bodyFont: 'jakarta',
    urduDisplayFont: 'gulzar',
    urduBodyFont: 'nastaliq',
    fontTracking: 'normal',
    cardStyle: 'rounded',
    customAccentHex: '',
    textColorPreset: 'theme',
    customTextColor: '#f3efe6',
  },
  notifications: {
    liveShadeCountdown: true,
    onEntry: true,
    warning10m: true,
    makruhStart: true,
    qazaMissed: true,
    witrReminder: true,
    ishraqReminder: true,
    morningAdhkar: true,
    middayIstighfar: true,
    eveningAdhkar: true,
    postSalahAdhkar: true,
    sleepAdhkar: true,
    sleepReminderTime: '22:30',
    fridayAdhkar: true,
    tahajjudWindow: true,
    dailyAyah: true,
    dailyAyahTime: '08:30',
    dailyHadith: true,
    dailyHadithTime: '19:30',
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
    showTranslation: true,
    translationMode: 'auto',
    showTafsirInline: true,
    showWordByWord: true,
    arabicScale: 'md',
    arabicFont: 'scheherazade',
    scriptStyle: 'uthmani',
    tajweedColors: true,
    autoScroll: true,
    keepScreenOn: true,
  },
};

export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'starter-1',
    title: 'Plan today’s top three priorities around prayer windows',
    note: 'Anchor deep work between Salah rather than letting meetings cut through prayer.',
    anchorPrayer: 'dhuhr',
    durationMinutes: 15,
    priority: 'critical',
    category: 'Work',
    recurringDaily: true,
    subtasks: [
      { id: 'st-1', title: 'Write down 1 must-finish task before Dhuhr', done: false },
      { id: 'st-2', title: 'Block 45 minutes phone-free', done: false },
    ],
    completed: false,
    createdAt: new Date(0).toISOString(),
    isPriority: true,
  },
  {
    id: 'starter-2',
    title: 'Read one page of Al-Qur’an with translation & reflection',
    note: 'Slow, attentive reading with Ma’ariful Qur’an or Ibn Kathir on a single verse.',
    anchorPrayer: 'fajr',
    durationMinutes: 15,
    priority: 'important',
    category: 'Deen',
    recurringDaily: true,
    subtasks: [
      { id: 'st-3', title: 'Read Arabic with Tajweed colors', done: false },
      { id: 'st-4', title: 'Open Tafsir on 1 ayah that stands out', done: false },
    ],
    completed: false,
    createdAt: new Date(0).toISOString(),
  },
  {
    id: 'starter-3',
    title: 'Complete evening Adhkar before Maghrib',
    note: 'Anchor gratitude, protection, and Istighfar as the day closes.',
    anchorPrayer: 'asr',
    durationMinutes: 10,
    priority: 'important',
    category: 'Deen',
    recurringDaily: true,
    subtasks: [],
    completed: false,
    createdAt: new Date(0).toISOString(),
  },
];

export const EMPTY_UMRI: QazaUmriCounts = {
  remaining: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 },
  completed: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 },
  lastUpdated: new Date(0).toISOString(),
};

function isClient(): boolean {
  return typeof window !== 'undefined';
}

// IndexedDB durability mirror so data survives webview/cache resets across app updates
let dbPromise: Promise<IDBPDatabase> | null = null;
function getMirrorDb() {
  if (!isClient()) return null;
  if (!dbPromise) {
    dbPromise = openDB('alisha_mirror_db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
      },
    });
  }
  return dbPromise;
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
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    window.localStorage.setItem(KEYS.schemaVersion, String(STORAGE_SCHEMA_VERSION));
    // Mirror asynchronously into IndexedDB without blocking UI
    getMirrorDb()
      ?.then((db) => db.put('kv', serialized, key))
      .catch(() => {});
  } catch {
    // storage quota guard
  }
}

/** Restore any keys missing from localStorage using the IndexedDB durability mirror */
export async function hydrateFromMirrorIfNeeded(): Promise<boolean> {
  if (!isClient()) return false;
  try {
    const db = await getMirrorDb();
    if (!db) return false;
    let restored = false;
    for (const key of Object.values(KEYS)) {
      if (window.localStorage.getItem(key) === null) {
        const val = await db.get('kv', key);
        if (typeof val === 'string') {
          window.localStorage.setItem(key, val);
          restored = true;
        }
      }
    }
    if (restored) {
      window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: loadSettings() }));
      window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
      window.dispatchEvent(new CustomEvent('alisha:tasks-changed'));
      window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
    }
    return restored;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  const saved = readJson<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    location: saved.location
      ? { ...DEFAULT_SETTINGS.location, ...saved.location }
      : DEFAULT_SETTINGS.location,
    offsets: { ...DEFAULT_SETTINGS.offsets, ...(saved.offsets || {}) },
    visual: { ...DEFAULT_SETTINGS.visual, ...(saved.visual || {}) },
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
  const base = emptyDayLog(dateKey);
  const existing = logs[dateKey];
  if (!existing) return base;
  return {
    date: dateKey,
    prayed: { ...base.prayed, ...(existing.prayed || {}) },
    qazaMarked: { ...base.qazaMarked, ...(existing.qazaMarked || {}) },
  };
}

export function togglePrayerLogged(dateKey: string, prayer: ObligatoryKey, forceValue?: boolean): DailyPrayerLog {
  const logs = loadPrayerLogs();
  const current = getDayPrayerLog(dateKey);
  const nextVal =
    forceValue !== undefined
      ? forceValue
        ? new Date().toISOString()
        : null
      : current.prayed[prayer]
      ? null
      : new Date().toISOString();
  const updated: DailyPrayerLog = {
    ...current,
    prayed: { ...current.prayed, [prayer]: nextVal },
    qazaMarked: nextVal ? { ...current.qazaMarked, [prayer]: false } : current.qazaMarked,
  };
  logs[dateKey] = updated;
  writeJson(KEYS.prayerLogs, logs);

  // Never delete Qaza records — mark them completed (archived) so full history is preserved!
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

// Persistent Qaza Ledger (ALL prayers tracked, NOTHING removed automatically!)
export function loadQazaLedger(): QazaLedgerItem[] {
  return readJson<QazaLedgerItem[]>(KEYS.qazaLedger, []);
}

export function addQazaEntry(
  date: string,
  prayer: ObligatoryKey,
  reason: QazaLedgerItem['reason'] = 'missed_window'
): QazaLedgerItem[] {
  const ledger = loadQazaLedger();
  const exists = ledger.some((i) => i.date === date && i.prayer === prayer && reason !== 'manual');
  if (exists) return ledger;
  const item: QazaLedgerItem = {
    id: `${date}-${prayer}-${Date.now().toString(36)}`,
    date,
    prayer,
    reason,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  const next = [item, ...ledger];
  writeJson(KEYS.qazaLedger, next);
  const logs = loadPrayerLogs();
  const day = getDayPrayerLog(date);
  day.qazaMarked[prayer] = true;
  logs[date] = day;
  writeJson(KEYS.prayerLogs, logs);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

export function completeQazaEntry(id: string): QazaLedgerItem[] {
  const ledger = loadQazaLedger();
  const nowIso = new Date().toISOString();
  const next = ledger.map((item) =>
    item.id === id ? { ...item, completedAt: nowIso } : item
  );
  writeJson(KEYS.qazaLedger, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

export function reopenQazaEntry(id: string): QazaLedgerItem[] {
  const ledger = loadQazaLedger();
  const next = ledger.map((item) =>
    item.id === id ? { ...item, completedAt: null } : item
  );
  writeJson(KEYS.qazaLedger, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

export function removeQazaEntry(id: string): QazaLedgerItem[] {
  const next = loadQazaLedger().filter((item) => item.id !== id);
  writeJson(KEYS.qazaLedger, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

// Qaza-e-Umri (Lifetime Bulk Backlog Tracker for ALL 6 prayers)
export function loadQazaUmri(): QazaUmriCounts {
  const saved = readJson<Partial<QazaUmriCounts>>(KEYS.qazaUmri, {});
  return {
    remaining: { ...EMPTY_UMRI.remaining, ...(saved.remaining || {}) },
    completed: { ...EMPTY_UMRI.completed, ...(saved.completed || {}) },
    lastUpdated: saved.lastUpdated || EMPTY_UMRI.lastUpdated,
  };
}

export function updateQazaUmriRemaining(prayer: ObligatoryKey, value: number): QazaUmriCounts {
  const cur = loadQazaUmri();
  const next: QazaUmriCounts = {
    ...cur,
    remaining: { ...cur.remaining, [prayer]: Math.max(0, Math.floor(value)) },
    lastUpdated: new Date().toISOString(),
  };
  writeJson(KEYS.qazaUmri, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

export function bulkSetQazaUmriDays(days: number): QazaUmriCounts {
  const safe = Math.max(0, Math.floor(days));
  const next: QazaUmriCounts = {
    remaining: { fajr: safe, dhuhr: safe, asr: safe, maghrib: safe, isha: safe, witr: safe },
    completed: loadQazaUmri().completed,
    lastUpdated: new Date().toISOString(),
  };
  writeJson(KEYS.qazaUmri, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

export function logQazaUmriDone(prayer: ObligatoryKey, count = 1): QazaUmriCounts {
  const cur = loadQazaUmri();
  const done = Math.max(1, Math.min(cur.remaining[prayer], Math.floor(count)));
  if (cur.remaining[prayer] <= 0) return cur;
  const next: QazaUmriCounts = {
    remaining: { ...cur.remaining, [prayer]: Math.max(0, cur.remaining[prayer] - done) },
    completed: { ...cur.completed, [prayer]: cur.completed[prayer] + done },
    lastUpdated: new Date().toISOString(),
  };
  writeJson(KEYS.qazaUmri, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  return next;
}

/**
 * Non-destructive day rollover:
 * - Walks EVERY date from lastRollover up to yesterday (so missing days without opening the app are NOT skipped!)
 * - Logs unprayed prayers into Qaza Ledger cleanly
 * - Resets recurring daily tasks while keeping yesterday's completed counts in taskHistory
 */
export function runMidnightQazaRollover(now: Date, timeZone?: string): void {
  if (!isClient()) return;
  const todayKey = getDateKey(now, timeZone);
  const lastRoll = window.localStorage.getItem(KEYS.lastRolloverDate);
  if (lastRoll === todayKey) return;

  const logs = loadPrayerLogs();
  if (lastRoll && lastRoll < todayKey && Object.keys(logs).length > 0) {
    // Walk up to 60 days back max so we never freeze the UI
    let cursor = new Date(`${lastRoll}T12:00:00Z`);
    const stopMs = new Date(`${todayKey}T12:00:00Z`).getTime();
    let guard = 0;
    while (cursor.getTime() < stopMs && guard < 60) {
      const k = cursor.toISOString().slice(0, 10);
      const dayLog = logs[k];
      if (dayLog && !isDateExcusedForPrayer(k)) {
        for (const p of OBLIGATORY_KEYS) {
          if (!dayLog.prayed[p]) {
            addQazaEntry(k, p, 'missed_window');
          }
        }
      }
      cursor = new Date(cursor.getTime() + 86_400_000);
      guard++;
    }

    // Snapshot task history & reset recurring tasks cleanly
    const tasks = loadTasks();
    const completedCount = tasks.filter((t) => t.completed).length;
    if (completedCount > 0) {
      const hist = readJson<Record<string, number>>(KEYS.taskHistory, {});
      hist[lastRoll] = Math.max(hist[lastRoll] || 0, completedCount);
      writeJson(KEYS.taskHistory, hist);
    }
    const nextTasks = tasks.map((t) =>
      t.recurringDaily
        ? {
            ...t,
            completed: false,
            completedAt: null,
            subtasks: (t.subtasks || []).map((s) => ({ ...s, done: false })),
          }
        : t
    );
    saveTasks(nextTasks);
  }

  window.localStorage.setItem(KEYS.lastRolloverDate, todayKey);
}

// Fasting log v2 (categorized Ramadan, Qaza, Shawwal, Sha'ban, White Days, Mon/Thu, Arafah, Ashura, Voluntary)
export function loadFastLogs(): Record<string, boolean> {
  const legacy = readJson<Record<string, boolean>>(KEYS.fastLogs, {});
  const v2 = readJson<Record<string, FastLogEntry>>(KEYS.fastEntries, {});
  const merged: Record<string, boolean> = { ...legacy };
  for (const k of Object.keys(v2)) merged[k] = true;
  return merged;
}
export function loadFastEntries(): Record<string, FastLogEntry> {
  const v2 = readJson<Record<string, FastLogEntry>>(KEYS.fastEntries, {});
  const legacy = readJson<Record<string, boolean>>(KEYS.fastLogs, {});
  const out: Record<string, FastLogEntry> = { ...v2 };
  for (const [date, kept] of Object.entries(legacy)) {
    if (kept && !out[date]) out[date] = { date, kind: 'voluntary' };
  }
  return out;
}
export function saveFastEntry(dateKey: string, kind: FastKind, note?: string): Record<string, FastLogEntry> {
  const entries = loadFastEntries();
  entries[dateKey] = { date: dateKey, kind, note };
  writeJson(KEYS.fastEntries, entries);
  const legacy = readJson<Record<string, boolean>>(KEYS.fastLogs, {});
  legacy[dateKey] = true;
  writeJson(KEYS.fastLogs, legacy);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:fasts-changed'));
  return entries;
}
export function removeFastEntry(dateKey: string): Record<string, FastLogEntry> {
  const entries = loadFastEntries();
  delete entries[dateKey];
  writeJson(KEYS.fastEntries, entries);
  const legacy = readJson<Record<string, boolean>>(KEYS.fastLogs, {});
  delete legacy[dateKey];
  writeJson(KEYS.fastLogs, legacy);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:fasts-changed'));
  return entries;
}
export function toggleFastLog(dateKey: string, kind: FastKind = 'voluntary'): Record<string, boolean> {
  const cur = loadFastLogs();
  if (cur[dateKey]) {
    removeFastEntry(dateKey);
    return loadFastLogs();
  }
  saveFastEntry(dateKey, kind);
  return loadFastLogs();
}

// Women's Fiqh: Hayd (Menstruation) & Nifas (Post-Natal) private local-only tracker
export const EMPTY_PURITY: PurityState = {
  cycles: [],
  qazaFastsCleared: 0,
  manualQazaFastsOffset: 0,
};

export function loadPurityState(): PurityState {
  const saved = readJson<Partial<PurityState>>(KEYS.purityState, {});
  return {
    cycles: Array.isArray(saved.cycles) ? saved.cycles : [],
    qazaFastsCleared: typeof saved.qazaFastsCleared === 'number' ? saved.qazaFastsCleared : 0,
    manualQazaFastsOffset: typeof saved.manualQazaFastsOffset === 'number' ? saved.manualQazaFastsOffset : 0,
  };
}

export function savePurityState(next: PurityState): void {
  writeJson(KEYS.purityState, next);
  if (isClient()) window.dispatchEvent(new CustomEvent('alisha:purity-changed'));
}

export function getActivePurityCycle(): PurityCycle | null {
  const st = loadPurityState();
  return st.cycles.find((c) => !c.endDate) || null;
}

export function isDateExcusedForPrayer(dateKey: string): PurityCycle | null {
  const st = loadPurityState();
  for (const c of st.cycles) {
    if (dateKey >= c.startDate && (!c.endDate || dateKey <= c.endDate)) {
      return c;
    }
  }
  return null;
}

export function startPurityCycle(dateKey: string, kind: 'hayd' | 'nifas' = 'hayd', note?: string): PurityState {
  const st = loadPurityState();
  // End any stale open cycle first safely
  const closed = st.cycles.map((c) =>
    c.endDate ? c : { ...c, endDate: dateKey, endTimeIso: new Date().toISOString() }
  );
  const newCycle: PurityCycle = {
    id: `${kind}-${Date.now().toString(36)}`,
    kind,
    startDate: dateKey,
    endDate: null,
    startTimeIso: new Date().toISOString(),
    endTimeIso: null,
    note,
  };
  const next: PurityState = { ...st, cycles: [newCycle, ...closed] };
  savePurityState(next);
  return next;
}

export function endActivePurityCycle(endDateKey: string): PurityState {
  const st = loadPurityState();
  const next: PurityState = {
    ...st,
    cycles: st.cycles.map((c) =>
      !c.endDate
        ? { ...c, endDate: endDateKey < c.startDate ? c.startDate : endDateKey, endTimeIso: new Date().toISOString() }
        : c
    ),
  };
  savePurityState(next);
  return next;
}

export function updatePurityCycle(id: string, patch: Partial<Pick<PurityCycle, 'startDate' | 'endDate' | 'note' | 'kind'>>): PurityState {
  const st = loadPurityState();
  const next: PurityState = {
    ...st,
    cycles: st.cycles.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  };
  savePurityState(next);
  return next;
}

export function deletePurityCycle(id: string): PurityState {
  const st = loadPurityState();
  const next: PurityState = { ...st, cycles: st.cycles.filter((c) => c.id !== id) };
  savePurityState(next);
  return next;
}

// Tasks (migrates older schema items cleanly without losing user tasks!)
export function loadTasks(): TaskItem[] {
  const existing = readJson<Partial<TaskItem>[] | null>(KEYS.tasks, null);
  if (existing === null) return DEFAULT_TASKS;
  return existing.map((t, i) => ({
    id: t.id || `migrated-${i}-${Date.now()}`,
    title: t.title || 'Untitled task',
    note: t.note,
    anchorPrayer: t.anchorPrayer || 'any',
    dueDate: typeof t.dueDate === 'string' ? t.dueDate : undefined,
    pinned: Boolean(t.pinned),
    streak: typeof t.streak === 'number' && Number.isFinite(t.streak) ? t.streak : 0,
    lastCompletedDate: typeof t.lastCompletedDate === 'string' ? t.lastCompletedDate : null,
    sortOrder: typeof t.sortOrder === 'number' && Number.isFinite(t.sortOrder) ? t.sortOrder : i,
    durationMinutes: typeof t.durationMinutes === 'number' ? t.durationMinutes : 25,
    priority: t.priority || (t.isPriority ? 'critical' : 'important'),
    category: t.category || 'Personal',
    recurringDaily: Boolean(t.recurringDaily),
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
    completed: Boolean(t.completed),
    completedAt: t.completedAt || null,
    reminderTime: t.reminderTime || null,
    createdAt: t.createdAt || new Date().toISOString(),
    isPriority: t.isPriority,
  }));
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

// 99 Names dhikr counts
export function loadNamesCounts(): Record<number, number> {
  return readJson<Record<number, number>>(KEYS.namesCounts, {});
}
export function incrementNameCount(num: number): Record<number, number> {
  const cur = loadNamesCounts();
  const next = { ...cur, [num]: (cur[num] || 0) + 1 };
  writeJson(KEYS.namesCounts, next);
  return next;
}

// Bookmarks & last read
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

// Routine planner checks & customizable Surah Daily Planner
export const DEFAULT_QURAN_PLANNER: QuranPlannerItem[] = [
  { id: 'mulk_night', title: 'Surah Al-Mulk — Nightly Protection', surah: 67, ayah: 1, windowLabel: 'Before Sleep', note: '30 verses before sleep (Tirmidhi 2891).' },
  { id: 'sajdah_night', title: 'Surah As-Sajdah — Paired Night Recitation', surah: 32, ayah: 1, windowLabel: 'Before Sleep', note: 'The Prophet ﷺ did not sleep until reciting As-Sajdah & Al-Mulk (Tirmidhi 2892).' },
  { id: 'waqiah_maghrib', title: 'Surah Al-Waqi’ah — Rizq & Al-Muqarrabun', surah: 56, ayah: 1, windowLabel: 'After Maghrib', note: 'Reflects on the three groups incl. the foremost of Jannah (al-Muqarrabun). Widely practiced after Maghrib; note scholars discuss the chain of the specific poverty narration (Ibn Mas’ud).' },
  { id: 'muminun_firdaus', title: 'Surah Al-Mu’minun (23:1–11) — Inheritors of Al-Firdaus', surah: 23, ayah: 1, windowLabel: 'After Fajr', note: 'Seven concrete character traits promised Jannat al-Firdaus directly in the Qur’an.' },
  { id: 'furqan_ibad', title: 'Surah Al-Furqan (25:63–77) — ‘Ibad ar-Rahman', surah: 25, ayah: 63, windowLabel: 'Daily Study', note: 'Qualities of the servants of the Most Merciful rewarded with the lofty chamber (al-ghurfah) of Paradise.' },
  { id: 'kursi_salah', title: 'Ayat al-Kursi (2:255) — After Every Fard Prayer', surah: 2, ayah: 255, windowLabel: 'Post-Salah', note: 'Whoever recites it after every obligatory prayer has nothing between him and Paradise except death (Nasa’i al-Kubra 9928).' },
  { id: 'baqarah_last', title: 'Al-Baqarah 2:285–286 — Night Sufficiency', surah: 2, ayah: 285, windowLabel: 'Before Sleep', note: 'Closing two verses suffice the believer through the night (Bukhari 5009).' },
  { id: 'rahman_gratitude', title: 'Surah Ar-Rahman — Gratitude & Two Gardens', surah: 55, ayah: 1, windowLabel: 'After Fajr', note: 'Describes Paradise in vivid detail and anchors gratitude.' },
  { id: 'yasin_morning', title: 'Surah Ya-Sin — Heart & Perspective', surah: 36, ayah: 1, windowLabel: 'Morning', note: 'Widely recited after Fajr for reflection on resurrection and Allah’s signs.' },
  { id: 'fajr_mutmainnah', title: 'Surah Al-Fajr (89:27–30) — The Tranquil Soul', surah: 89, ayah: 27, windowLabel: 'Anytime', note: '“O reassured soul, return to your Lord... and enter My Paradise.”' },
  { id: 'kahf_friday', title: 'Surah Al-Kahf — Friday Light', surah: 18, ayah: 1, windowLabel: 'Jumu’ah', note: 'Illuminates between the two Fridays (Hakim / Bayhaqi).' },
  { id: 'tri_protect', title: 'Al-Mu’awwidhat (112–114) — Shield 3×', surah: 112, ayah: 1, windowLabel: 'Morning & Evening', note: 'Three times morning, evening & before sleep (Abu Dawud 5082).' },
];

export function loadQuranPlannerItems(): QuranPlannerItem[] {
  const saved = readJson<QuranPlannerItem[] | null>(KEYS.quranPlanner, null);
  if (!saved || !Array.isArray(saved) || saved.length === 0) return DEFAULT_QURAN_PLANNER;
  return saved;
}
export function saveQuranPlannerItems(items: QuranPlannerItem[]): void {
  writeJson(KEYS.quranPlanner, items);
}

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
  const next = [s, ...loadSakinahSessions()].slice(0, 500);
  writeJson(KEYS.sakinahSessions, next);
}

export interface QuranDayActivity {
  ayahs: number;
  seconds: number;
  surahs: number[];
}

export function loadQuranActivity(): Record<string, QuranDayActivity> {
  return readJson<Record<string, QuranDayActivity>>(KEYS.quranActivity, {});
}

export function recordQuranActivity(
  dateKey: string,
  surah: number,
  ayahsDelta = 1,
  secondsDelta = 0
): void {
  if (!isClient() || surah < 1 || surah > 114) return;
  const map = loadQuranActivity();
  const cur = map[dateKey] || { ayahs: 0, seconds: 0, surahs: [] };
  const surahs = cur.surahs.includes(surah) ? cur.surahs : [...cur.surahs, surah];
  map[dateKey] = {
    ayahs: Math.max(0, cur.ayahs + ayahsDelta),
    seconds: Math.max(0, cur.seconds + Math.round(secondsDelta)),
    surahs,
  };
  writeJson(KEYS.quranActivity, map);
  window.dispatchEvent(new CustomEvent('alisha:quran-changed'));
}

// Offline audio manifest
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

// Backup Export / Safe Merge Import (Zod-validated, supports v1 & v2!)
const ExportSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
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
  return JSON.stringify(
    { version: STORAGE_SCHEMA_VERSION, exportedAt: new Date().toISOString(), data },
    null,
    2
  );
}

export function importAllData(jsonText: string, mode: 'merge' | 'replace' = 'merge'): { ok: boolean; error?: string } {
  if (!isClient()) return { ok: false, error: 'Client only' };
  try {
    const parsed = ExportSchema.parse(JSON.parse(jsonText));
    const allowed = new Set(Object.values(KEYS));
    for (const [k, v] of Object.entries(parsed.data)) {
      if (!allowed.has(k)) continue;
      if (mode === 'merge' && k === KEYS.prayerLogs && typeof v === 'object' && v) {
        const cur = loadPrayerLogs();
        writeJson(k, { ...cur, ...(v as Record<string, DailyPrayerLog>) });
      } else if (mode === 'merge' && k === KEYS.qazaLedger && Array.isArray(v)) {
        const cur = loadQazaLedger();
        const ids = new Set(cur.map((i) => i.id));
        const merged = [...cur, ...(v as QazaLedgerItem[]).filter((i) => !ids.has(i.id))];
        writeJson(k, merged);
      } else {
        writeJson(k, v);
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
  getMirrorDb()
    ?.then((db) => db.clear('kv'))
    .catch(() => {});
  window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: DEFAULT_SETTINGS }));
  window.dispatchEvent(new CustomEvent('alisha:salah-changed'));
  window.dispatchEvent(new CustomEvent('alisha:tasks-changed'));
  window.dispatchEvent(new CustomEvent('alisha:dhikr-changed'));
}
