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

export type MadhabId = 'hanafi' | 'shafi' | 'maliki' | 'hanbali';
export type HighLatRuleId = 'auto' | 'seventh' | 'middle' | 'twilight';

export type SkyPhase =
  | 'tahajjud'
  | 'fajr'
  | 'sunrise'
  | 'duha'
  | 'day'
  | 'asr'
  | 'maghrib'
  | 'shafaq'
  | 'isha';

export type ThemePreference =
  | 'auto'
  | 'midnight'
  | 'soft'
  | 'parchment'
  | 'blush'
  | 'lapis'
  | 'stone'
  | 'emerald';

export type AccentPaletteId = 'brass' | 'gold' | 'emerald' | 'sapphire' | 'copper';
export type SoundMode = 'chime' | 'takbir' | 'vibrate' | 'silent';

export type DisplayFontId =
  | 'lora'
  | 'playfair'
  | 'instrument'
  | 'jakarta'
  | 'inter'
  | 'dm_sans';

export type BodyFontId =
  | 'jakarta'
  | 'inter'
  | 'dm_sans'
  | 'nunito'
  | 'lora'
  | 'source_serif';

export type FontTrackingId = 'tight' | 'normal' | 'relaxed' | 'airy';
export type CardStyleId = 'rounded' | 'editorial' | 'sharp';
export type TranslationModeId = 'auto' | 'en' | 'ur' | 'both';
export type TextColorPresetId =
  | 'theme'
  | 'crisp_white'
  | 'warm_cream'
  | 'soft_rose'
  | 'deep_ink'
  | 'custom';

export type UserGender = 'female' | 'male' | 'unspecified';
export type QuranScriptStyle = 'uthmani' | 'indopak';
export type AppLanguage = 'en' | 'ur';
export type UrduFontId = 'nastaliq' | 'gulzar' | 'naskh' | 'lateef' | 'vazirmatn' | 'amiri';

export type ArabicFontId =
  | 'amiri'
  | 'amiri_quran'
  | 'scheherazade'
  | 'naskh'
  | 'lateef'
  | 'nastaliq';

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
  witrReminder: boolean;
  ishraqReminder: boolean;
  morningAdhkar: boolean;
  middayIstighfar: boolean;
  eveningAdhkar: boolean;
  postSalahAdhkar: boolean;
  sleepAdhkar: boolean;
  sleepReminderTime: string; // HH:MM local, default "22:30"
  fridayAdhkar: boolean;
  tahajjudWindow: boolean;
  dailyAyah?: boolean;
  dailyAyahTime?: string;
  dailyHadith?: boolean;
  dailyHadithTime?: string;
  taskReminders: boolean;
  prayerSound: Record<PrayerName, SoundMode>;
}

export interface AudioSettings {
  defaultReciterId: string;
  defaultSpeed: number;
  hifzPauseMode: '0' | '2' | '5' | 'auto';
  showTransliteration: boolean;
  showTranslation: boolean;
  translationMode?: TranslationModeId;
  showTafsirInline: boolean;
  showWordByWord: boolean;
  arabicScale: 'sm' | 'md' | 'lg' | 'xl';
  arabicFont: ArabicFontId;
  scriptStyle?: QuranScriptStyle;
  tajweedColors: boolean;
  autoScroll: boolean;
  keepScreenOn?: boolean;
}

export interface QuranPlannerItem {
  id: string;
  title: string;
  surah: number;
  ayah: number;
  windowLabel: string;
  note: string;
  isCustom?: boolean;
}

export interface VisualCustomization {
  accent: AccentPaletteId;
  motion: 'full' | 'subtle';
  cardDensity: 'airy' | 'balanced' | 'compact';
  touchGlow: boolean;
  haptics?: boolean;
  displayFont?: DisplayFontId;
  bodyFont?: BodyFontId;
  urduDisplayFont?: UrduFontId;
  urduBodyFont?: UrduFontId;
  fontTracking?: FontTrackingId;
  cardStyle?: CardStyleId;
  customAccentHex?: string;
  textColorPreset?: TextColorPresetId;
  customTextColor?: string;
}

export interface AppSettings {
  userName?: string;
  gender?: UserGender;
  language?: AppLanguage;
  onboardingDone?: boolean;
  location: SavedLocation;
  method: CalcMethodId;
  madhab: MadhabId;
  highLatRule: HighLatRuleId;
  hijriOffsetDays: number;
  offsets: PrayerOffsets;
  sunriseForbiddenMinutes: number;
  zawalForbiddenMinutes: number;
  isfirarForbiddenMinutes: number;
  warningLeadMinutes: number;
  hour12: boolean;
  theme: ThemePreference;
  uiScale: 'compact' | 'normal' | 'large' | 'xlarge';
  visual: VisualCustomization;
  notifications: NotificationSettings;
  audio: AudioSettings;
  energyMode: 'light' | 'normal' | 'focused';
  qazaDailyTarget: number;
  showWomensFiqh: boolean;
  autoCheckUpdates?: boolean;
}

export type FastKind =
  | 'ramadan'
  | 'qaza'
  | 'shawwal'
  | 'shaban'
  | 'white_day'
  | 'mon_thu'
  | 'arafah'
  | 'ashura'
  | 'dhul_hijjah'
  | 'voluntary';

export interface FastLogEntry {
  date: string;
  kind: FastKind;
  note?: string;
}

export interface PurityCycle {
  id: string;
  kind: 'hayd' | 'nifas';
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // null = currently active
  startTimeIso: string;
  endTimeIso?: string | null;
  note?: string;
}

export interface PurityState {
  cycles: PurityCycle[];
  qazaFastsCleared: number;
  manualQazaFastsOffset: number;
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
  reason: 'missed_window' | 'manual' | 'umri';
  createdAt: string;
  completedAt: string | null;
}

export interface QazaUmriCounts {
  remaining: Record<ObligatoryKey, number>;
  completed: Record<ObligatoryKey, number>;
  lastUpdated: string;
}

export type TaskPriority = 'critical' | 'important' | 'routine';
export type TaskCategory = 'Deen' | 'Work' | 'Study' | 'Health' | 'Home' | 'Personal';

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  note?: string;
  anchorPrayer?: PrayerName | 'any';
  dueDate?: string; // YYYY-MM-DD local date
  pinned?: boolean; // Top 3 Most Important Tasks
  streak?: number;
  lastCompletedDate?: string | null; // YYYY-MM-DD
  sortOrder?: number;
  durationMinutes: number;
  priority: TaskPriority;
  category: TaskCategory;
  recurringDaily?: boolean;
  subtasks: TaskSubtask[];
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
  skipBismillah?: boolean;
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
