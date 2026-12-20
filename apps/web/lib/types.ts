export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type ObligatoryKey = PrayerName | 'witr';

export type CalcMethodId =
  | 'auto'
  | 'karachi'
  | 'moonsighting'
  | 'mwl'
  | 'isna'
  | 'ummalqura'
  | 'egyptian';

export type MadhabId = 'hanafi' | 'shafi';

export type SkyPhase =
  | 'tahajjud'
  | 'fajr'
  | 'duha'
  | 'day'
  | 'maghrib'
  | 'isha';

export type ThemePreference =
  | 'auto'
  | 'midnight'
  | 'stone'
  | 'parchment'
  | 'emerald';

export type SoundMode = 'chime' | 'takbir' | 'vibrate' | 'silent';

export interface SavedLocation {
  lat: number;
  lon: number;
  label: string;
  countryCode?: 'PK' | 'GB' | 'OTHER';
  timeZone: string;
  source: 'gps' | 'preset' | 'manual';
  updatedAt: string;
}

export interface PrayerOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface NotificationSettings {
  liveShadeCountdown: boolean;
  onEntry: boolean;
  warning10m: boolean;
  makruhStart: boolean;
  qazaMissed: boolean;
  morningAdhkar: boolean;
  eveningAdhkar: boolean;
  tahajjudWindow: boolean;
  taskReminders: boolean;
  prayerSound: Record<PrayerName, SoundMode>;
}

export interface AudioSettings {
  defaultReciterId: string;
  defaultSpeed: number;
  hifzPauseMode: '0' | '2' | '5' | 'auto';
  showTransliteration: boolean;
  showWordByWord: boolean;
  arabicScale: 'sm' | 'md' | 'lg' | 'xl';
}

export interface AppSettings {
  location: SavedLocation;
  method: CalcMethodId;
  madhab: MadhabId;
  offsets: PrayerOffsets;
  sunriseForbiddenMinutes: number;
  zawalForbiddenMinutes: number;
  isfirarForbiddenMinutes: number;
  warningLeadMinutes: number;
  hour12: boolean;
  theme: ThemePreference;
  uiScale: 'compact' | 'normal' | 'large';
  notifications: NotificationSettings;
  audio: AudioSettings;
  energyMode: 'light' | 'normal' | 'focused';
}

export interface DailyPrayerLog {
  date: string;
  prayed: Record<ObligatoryKey, string | null>;
  qazaMarked: Record<ObligatoryKey, boolean>;
}

export interface QazaLedgerItem {
  id: string;
  date: string;
  prayer: ObligatoryKey;
  reason: 'missed_window' | 'manual';
  createdAt: string;
  completedAt: string | null;
}

export interface TaskItem {
  id: string;
  title: string;
  note?: string;
  anchorPrayer?: PrayerName | 'any';
  durationMinutes: number;
  completed: boolean;
  completedAt?: string | null;
  reminderTime?: string | null;
  createdAt: string;
  isPriority?: boolean;
}

export interface DhikrHistoryEntry {
  date: string;
  counts: Record<string, number>;
}

export interface MuhasabahEntry {
  id: string;
  date: string;
  category: string;
  trigger: string;
  nextStep: string;
  createdAt: string;
}

export interface AkhlaqLogEntry {
  id: string;
  traitId: string;
  date: string;
  rating: 1 | 2 | 3 | 4 | 5;
  reflection: string;
}

export interface SakinahSession {
  id: string;
  date: string;
  pattern: string;
  minutes: number;
  chainCompleted?: string;
}

export interface SurahMeta {
  id: number;
  nameSimple: string;
  nameArabic: string;
  nameComplex: string;
  englishTitle: string;
  revelationPlace: 'makkah' | 'madinah';
  revelationOrder: number;
  versesCount: number;
  bismillahPre: boolean;
  pages: number[];
}

export interface AyahItem {
  n: number;
  ar: string;
  en: string;
}

export interface AudioRangeRequest {
  surah: number;
  startAyah: number;
  endAyah: number;
  surahName?: string;
  contextLabel?: string;
  autoPlay?: boolean;
}

export interface ReciterOption {
  id: string;
  name: string;
  style: string;
  subfolder: string;
  quranComId?: number;
  failoverBase?: string;
  bitrateLabel: string;
}
