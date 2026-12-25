import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import type {
  AppSettings,
  CalcMethodId,
  DailyPrayerLog,
  ObligatoryKey,
  PrayerName,
  SavedLocation,
  SkyPhase,
} from './types';

export const PRESET_LOCATIONS: SavedLocation[] = [
  {
    lat: 33.6844,
    lon: 73.0479,
    label: 'Islamabad, Pakistan',
    countryCode: 'PK',
    timeZone: 'Asia/Karachi',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 51.5072,
    lon: -0.1276,
    label: 'London, United Kingdom',
    countryCode: 'GB',
    timeZone: 'Europe/London',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 31.5204,
    lon: 74.3587,
    label: 'Lahore, Pakistan',
    countryCode: 'PK',
    timeZone: 'Asia/Karachi',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 24.8607,
    lon: 67.0011,
    label: 'Karachi, Pakistan',
    countryCode: 'PK',
    timeZone: 'Asia/Karachi',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 52.4862,
    lon: -1.8904,
    label: 'Birmingham, United Kingdom',
    countryCode: 'GB',
    timeZone: 'Europe/London',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 53.4808,
    lon: -2.2426,
    label: 'Manchester, United Kingdom',
    countryCode: 'GB',
    timeZone: 'Europe/London',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 21.4225,
    lon: 39.8262,
    label: 'Makkah, Saudi Arabia',
    countryCode: 'OTHER',
    timeZone: 'Asia/Riyadh',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
  {
    lat: 24.4672,
    lon: 39.6112,
    label: 'Madinah, Saudi Arabia',
    countryCode: 'OTHER',
    timeZone: 'Asia/Riyadh',
    source: 'preset',
    updatedAt: new Date(0).toISOString(),
  },
];

export const METHOD_LABELS: Record<Exclude<CalcMethodId, 'auto'>, string> = {
  karachi: 'Karachi (18° / 18°)',
  moonsighting: 'Moonsighting Committee',
  mwl: 'Muslim World League',
  isna: 'ISNA',
  ummalqura: 'Umm al-Qura',
  egyptian: 'Egyptian General Authority',
};

export function inferRegionMethod(loc: SavedLocation): Exclude<CalcMethodId, 'auto'> {
  if (loc.countryCode === 'PK') return 'karachi';
  if (loc.countryCode === 'GB') return 'moonsighting';
  const inPakistan = loc.lat >= 23.4 && loc.lat <= 37.3 && loc.lon >= 60.5 && loc.lon <= 77.9;
  if (inPakistan) return 'karachi';
  const inUK = loc.lat >= 49.5 && loc.lat <= 61.0 && loc.lon >= -8.7 && loc.lon <= 2.1;
  if (inUK || Math.abs(loc.lat) >= 48) return 'moonsighting';
  return 'karachi';
}

export function resolveEffectiveMethod(settings: AppSettings): Exclude<CalcMethodId, 'auto'> {
  if (settings.method !== 'auto') return settings.method;
  return inferRegionMethod(settings.location);
}

function buildParams(
  methodId: Exclude<CalcMethodId, 'auto'>,
  madhab: AppSettings['madhab'],
  lat: number,
  highLatRule: AppSettings['highLatRule'] = 'auto'
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'moonsighting':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'ummalqura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
  }
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  if (highLatRule === 'seventh') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (highLatRule === 'middle') {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  } else if (highLatRule === 'twilight') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else if (Math.abs(lat) >= 48) {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }
  return params;
}

function addMinutes(d: Date, mins: number): Date {
  return new Date(d.getTime() + mins * 60_000);
}

export interface ComputedDaySchedule {
  date: Date;
  effectiveMethod: Exclude<CalcMethodId, 'auto'>;
  methodLabel: string;
  fajr: Date;
  sunrise: Date;
  ishraqEnd: Date; // Sunrise + sunriseForbiddenMinutes (default 20m)
  zawalStart: Date; // Solar noon - zawalForbiddenMinutes (default 10m)
  solarNoon: Date;
  dhuhr: Date;
  asr: Date;
  isfirarStart: Date; // Sunset - isfirarForbiddenMinutes (default 20m)
  maghrib: Date;
  isha: Date;
  islamicMidnight: Date; // Halfway between Maghrib and next Fajr
  lastThirdStart: Date; // Two-thirds through the night (Tahajjud preferred)
  nextFajr: Date;
  qiblaBearing: number;
}

export function computeDaySchedule(date: Date, settings: AppSettings): ComputedDaySchedule {
  const coords = new Coordinates(settings.location.lat, settings.location.lon);
  const effectiveMethod = resolveEffectiveMethod(settings);
  const params = buildParams(effectiveMethod, settings.madhab, settings.location.lat, settings.highLatRule);

  const todayTimes = new PrayerTimes(coords, date, params);
  const tomorrowDate = new Date(date.getTime() + 86_400_000);
  const tomorrowTimes = new PrayerTimes(coords, tomorrowDate, params);

  const fajr = addMinutes(todayTimes.fajr, settings.offsets.fajr);
  const sunrise = addMinutes(todayTimes.sunrise, settings.offsets.sunrise);
  const solarNoon = addMinutes(todayTimes.dhuhr, settings.offsets.dhuhr);
  const dhuhr = addMinutes(solarNoon, 2); // Clean 2-minute margin past zenith
  const asr = addMinutes(todayTimes.asr, settings.offsets.asr);
  const maghrib = addMinutes(todayTimes.sunset, settings.offsets.maghrib);
  const isha = addMinutes(todayTimes.isha, settings.offsets.isha);
  const nextFajr = addMinutes(tomorrowTimes.fajr, settings.offsets.fajr);

  const ishraqEnd = addMinutes(sunrise, settings.sunriseForbiddenMinutes);
  const zawalStart = addMinutes(solarNoon, -settings.zawalForbiddenMinutes);
  const isfirarStart = addMinutes(maghrib, -settings.isfirarForbiddenMinutes);

  const nightMs = Math.max(0, nextFajr.getTime() - maghrib.getTime());
  const islamicMidnight = new Date(maghrib.getTime() + nightMs * 0.5);
  const lastThirdStart = new Date(maghrib.getTime() + nightMs * (2 / 3));

  return {
    date,
    effectiveMethod,
    methodLabel: METHOD_LABELS[effectiveMethod],
    fajr,
    sunrise,
    ishraqEnd,
    zawalStart,
    solarNoon,
    dhuhr,
    asr,
    isfirarStart,
    maghrib,
    isha,
    islamicMidnight,
    lastThirdStart,
    nextFajr,
    qiblaBearing: Qibla(coords),
  };
}

export type WindowStateKind =
  | 'FAJR_OPTIMAL'
  | 'FAJR_URGENT_10M'
  | 'HARAM_SUNRISE_TULU'
  | 'ISHRAQ_DUHA'
  | 'HARAM_ZAWAL_ISTIWA'
  | 'DHUHR_ACTIVE'
  | 'DHUHR_URGENT_10M'
  | 'ASR_ACTIVE'
  | 'ASR_URGENT_10M'
  | 'MAKRUH_ISFIRAR_ASR_EXCEPTION'
  | 'HARAM_ISFIRAR_AFTER_ASR'
  | 'MAGHRIB_ACTIVE'
  | 'MAGHRIB_URGENT_10M'
  | 'ISHA_WITR_ACTIVE'
  | 'ISHA_WITR_URGENT_10M'
  | 'ISHA_PAST_MIDNIGHT_MAKRUH'
  | 'TAHAJJUD_PREFERRED';

export type WindowSeverity = 'calm' | 'preferred' | 'warning' | 'makruh' | 'forbidden';

export interface ActiveSalahState {
  kind: WindowStateKind;
  severity: WindowSeverity;
  headline: string;
  shortBadge: string;
  fiqhNote: string;
  qazaAllowed: boolean;
  naflAllowed: boolean;
  currentPrayer: PrayerName | null;
  targetEnd: Date;
  windowStart: Date;
  remainingSeconds: number;
  elapsedRatio: number; // 0 -> 1
  nextPrayer: PrayerName;
  nextPrayerTime: Date;
  skyPhase: SkyPhase;
  sunProgress: number; // 0 at sunrise, 0.5 at solarNoon, 1 at sunset, -1 at night
  schedule: ComputedDaySchedule;
  prevSchedule: ComputedDaySchedule;
  missedSinceLastCheck: ObligatoryKey[];
}

export function getSkyPhase(now: Date, today: ComputedDaySchedule, prev: ComputedDaySchedule): SkyPhase {
  const t = now.getTime();
  if (t < today.fajr.getTime()) {
    return t >= prev.lastThirdStart.getTime() ? 'tahajjud' : 'isha';
  }
  if (t < today.sunrise.getTime()) return 'fajr';
  if (t < today.ishraqEnd.getTime() + 25 * 60_000) return 'sunrise';
  if (t < today.zawalStart.getTime() - 45 * 60_000) return 'duha';
  if (t < today.asr.getTime()) return 'day';
  if (t < today.isfirarStart.getTime() - 15 * 60_000) return 'asr';
  if (t < today.maghrib.getTime() + 20 * 60_000) return 'maghrib';
  if (t < today.isha.getTime()) return 'shafaq';
  if (t >= today.lastThirdStart.getTime()) return 'tahajjud';
  return 'isha';
}

export function getMadhabLabel(madhab: AppSettings['madhab']): string {
  switch (madhab) {
    case 'hanafi':
      return 'Hanafi';
    case 'shafi':
      return 'Shafi’i';
    case 'maliki':
      return 'Maliki';
    case 'hanbali':
      return 'Hanbali';
  }
}

export function getMadhabMeta(madhab: AppSettings['madhab']): {
  label: string;
  asrRule: string;
  witrStatus: string;
  ishaPreferredNote: string;
} {
  switch (madhab) {
    case 'hanafi':
      return {
        label: 'Hanafi',
        asrRule: '2× shadow (Mithlayn)',
        witrStatus: 'Wajib (3 rak’ahs)',
        ishaPreferredNote: 'Preferred before 1/2 night (Islamic midnight); valid until Fajr.',
      };
    case 'shafi':
      return {
        label: 'Shafi’i',
        asrRule: '1× shadow (Mithl)',
        witrStatus: 'Sunnah Mu’akkadah',
        ishaPreferredNote: 'Preferred before 1/3 night; valid until Fajr (Subh Sadiq).',
      };
    case 'maliki':
      return {
        label: 'Maliki',
        asrRule: '1× shadow (Mithl)',
        witrStatus: 'Sunnah Mu’akkadah',
        ishaPreferredNote: 'Preferred before 1/3 night; valid until Fajr (Subh Sadiq).',
      };
    case 'hanbali':
      return {
        label: 'Hanbali',
        asrRule: '1× shadow (Mithl)',
        witrStatus: 'Sunnah Mu’akkadah',
        ishaPreferredNote: 'Preferred before 1/3 night; valid until Fajr (Subh Sadiq).',
      };
  }
}

export function evaluateSalahState(
  now: Date,
  settings: AppSettings,
  todayLog: DailyPrayerLog
): ActiveSalahState {
  const today = computeDaySchedule(now, settings);
  const prev = computeDaySchedule(new Date(now.getTime() - 86_400_000), settings);
  const t = now.getTime();
  const warnMs = settings.warningLeadMinutes * 60_000;

  const dayLengthMs = Math.max(1, today.maghrib.getTime() - today.sunrise.getTime());
  const sunProgress =
    t >= today.sunrise.getTime() && t <= today.maghrib.getTime()
      ? (t - today.sunrise.getTime()) / dayLengthMs
      : -1;

  const skyPhase = getSkyPhase(now, today, prev);

  // Determine which prayers today have already passed their entry cutoff and are unlogged
  const missedSinceLastCheck: ObligatoryKey[] = [];
  if (t >= today.sunrise.getTime() && !todayLog.prayed.fajr) missedSinceLastCheck.push('fajr');
  if (t >= today.asr.getTime() && !todayLog.prayed.dhuhr) missedSinceLastCheck.push('dhuhr');
  if (t >= today.maghrib.getTime() && !todayLog.prayed.asr) missedSinceLastCheck.push('asr');
  if (t >= today.isha.getTime() && !todayLog.prayed.maghrib) missedSinceLastCheck.push('maghrib');

  const mk = (
    kind: WindowStateKind,
    severity: WindowSeverity,
    headline: string,
    shortBadge: string,
    fiqhNote: string,
    windowStart: Date,
    targetEnd: Date,
    currentPrayer: PrayerName | null,
    nextPrayer: PrayerName,
    nextPrayerTime: Date,
    qazaAllowed: boolean,
    naflAllowed: boolean
  ): ActiveSalahState => {
    const dur = Math.max(1, targetEnd.getTime() - windowStart.getTime());
    const rem = Math.max(0, Math.floor((targetEnd.getTime() - t) / 1000));
    const ratio = Math.min(1, Math.max(0, (t - windowStart.getTime()) / dur));
    return {
      kind,
      severity,
      headline,
      shortBadge,
      fiqhNote,
      qazaAllowed,
      naflAllowed,
      currentPrayer,
      targetEnd,
      windowStart,
      remainingSeconds: rem,
      elapsedRatio: ratio,
      nextPrayer,
      nextPrayerTime,
      skyPhase,
      sunProgress,
      schedule: today,
      prevSchedule: prev,
      missedSinceLastCheck,
    };
  };

  // Before today's Fajr — still in last night's Isha/Witr window!
  if (t < today.fajr.getTime()) {
    const ishaDone = Boolean(todayLog.prayed.isha && todayLog.prayed.witr);
    const midnightPast = t >= prev.islamicMidnight.getTime();
    if (!ishaDone && midnightPast) {
      return mk(
        'ISHA_PAST_MIDNIGHT_MAKRUH',
        'makruh',
        'Isha & Witr (Past Midnight)',
        'Makruh · Late',
        'Delaying Isha or Wajib Witr past Islamic midnight without excuse is Makruh Tahrimi in Hanafi fiqh. Pray before Fajr enters or they become Qaza.',
        prev.islamicMidnight,
        today.fajr,
        'isha',
        'fajr',
        today.fajr,
        true,
        true
      );
    }
    if (t >= prev.lastThirdStart.getTime()) {
      return mk(
        'TAHAJJUD_PREFERRED',
        'preferred',
        'Last Third · Tahajjud',
        'Tahajjud',
        'The blessed final third of the night before Subh Sadiq. Voluntary Tahajjud and Qaza prayers are valid until Fajr enters.',
        prev.lastThirdStart,
        today.fajr,
        null,
        'fajr',
        today.fajr,
        true,
        true
      );
    }
    if (t >= prev.islamicMidnight.getTime() - warnMs && t < prev.islamicMidnight.getTime()) {
      return mk(
        'ISHA_WITR_URGENT_10M',
        'warning',
        'Isha · Before Midnight',
        '10m to Midnight',
        'Recommended Isha window closes at Islamic midnight. Complete Isha Fard and Wajib 3-rak’ah Witr.',
        new Date(prev.islamicMidnight.getTime() - warnMs),
        prev.islamicMidnight,
        'isha',
        'fajr',
        today.fajr,
        true,
        true
      );
    }
    return mk(
      'ISHA_WITR_ACTIVE',
      'calm',
      'Isha & Wajib Witr',
      'Isha',
      'Active window for Isha Fard and Wajib Witr (3 rak’ahs). Praying before Islamic midnight is preferred.',
      prev.isha,
      prev.islamicMidnight,
      'isha',
      'fajr',
      today.fajr,
      true,
      true
    );
  }

  // Fajr window
  if (t < today.sunrise.getTime()) {
    if (t >= today.sunrise.getTime() - warnMs) {
      return mk(
        'FAJR_URGENT_10M',
        'warning',
        'Fajr Closing Soon',
        'Urgent · Fajr',
        'Critical Hanafi ruling: if sunrise occurs even one second before you finish Fajr, the prayer becomes invalid and must be repeated as Qaza after sunrise clears.',
        new Date(today.sunrise.getTime() - warnMs),
        today.sunrise,
        'fajr',
        'dhuhr',
        today.dhuhr,
        true,
        false
      );
    }
    return mk(
      'FAJR_OPTIMAL',
      'preferred',
      'Fajr',
      'Fajr',
      'Active Fajr window (2 Sunnah Mu’akkadah + 2 Fard). In Hanafi fiqh, praying in clear dawn light (Isfar) with safe time before sunrise is Mustahabb. Extra Nafl is disliked after Subh Sadiq.',
      today.fajr,
      today.sunrise,
      'fajr',
      'dhuhr',
      today.dhuhr,
      true,
      false
    );
  }

  // Tulu' ash-Shams (Sunrise forbidden window)
  if (t < today.ishraqEnd.getTime()) {
    return mk(
      'HARAM_SUNRISE_TULU',
      'forbidden',
      'Forbidden · Sunrise (Tulu’)',
      'Forbidden',
      'All salah is strictly prohibited and invalid during sunrise — including Fard, Wajib Witr, Qaza, and Nafl. Fajr time has ended; if missed, mark it Qaza and wait until Ishraq clears.',
      today.sunrise,
      today.ishraqEnd,
      null,
      'dhuhr',
      today.dhuhr,
      false,
      false
    );
  }

  // Ishraq / Duha
  if (t < today.zawalStart.getTime()) {
    return mk(
      'ISHRAQ_DUHA',
      'calm',
      'Ishraq & Duha',
      'Duha',
      'Permissible window for Ishraq (2–4 rak’ahs), Duha/Chasht (up to 12), and making up any missed Qaza prayers before Zawal begins.',
      today.ishraqEnd,
      today.zawalStart,
      null,
      'dhuhr',
      today.dhuhr,
      true,
      true
    );
  }

  // Solar Zenith / Istiwa' forbidden window
  if (t < today.dhuhr.getTime()) {
    return mk(
      'HARAM_ZAWAL_ISTIWA',
      'forbidden',
      'Forbidden · Zenith (Zawal)',
      'Forbidden',
      'Solar meridian (Istiwa’): all salah — Fard, Wajib, Qaza, and Nafl — is strictly prohibited and invalid until the sun passes zenith and Dhuhr enters.',
      today.zawalStart,
      today.dhuhr,
      null,
      'dhuhr',
      today.dhuhr,
      false,
      false
    );
  }

  // Dhuhr
  if (t < today.asr.getTime()) {
    if (t >= today.asr.getTime() - warnMs) {
      return mk(
        'DHUHR_URGENT_10M',
        'warning',
        'Dhuhr Closing Soon',
        'Urgent · Dhuhr',
        'Less than 10 minutes until Asr enters (Hanafi 2× shadow). Complete Dhuhr Fard now so it does not roll into Qaza.',
        new Date(today.asr.getTime() - warnMs),
        today.asr,
        'dhuhr',
        'asr',
        today.asr,
        true,
        true
      );
    }
    return mk(
      'DHUHR_ACTIVE',
      'calm',
      'Dhuhr',
      'Dhuhr',
      'Active window for Dhuhr (4 Sunnah, 4 Fard, 2 Sunnah). Qaza and Nafl prayers are fully valid throughout.',
      today.dhuhr,
      today.asr,
      'dhuhr',
      'asr',
      today.asr,
      true,
      true
    );
  }

  // Asr before Isfirar
  if (t < today.isfirarStart.getTime()) {
    if (t >= today.isfirarStart.getTime() - warnMs) {
      return mk(
        'ASR_URGENT_10M',
        'warning',
        'Asr Before Makruh Window',
        '10m to Isfirar',
        'Less than 10 minutes until Isfirar (yellowing sun). Pray Asr now before the Makruh Tahrimi window begins.',
        new Date(today.isfirarStart.getTime() - warnMs),
        today.isfirarStart,
        'asr',
        'maghrib',
        today.maghrib,
        true,
        !todayLog.prayed.asr
      );
    }
    return mk(
      'ASR_ACTIVE',
      'calm',
      'Asr',
      'Asr',
      settings.madhab === 'hanafi'
        ? 'Hanafi Asr (shadow equals twice object height). Nafl becomes disliked after completing Asr Fard, though Qaza remains valid until Isfirar.'
        : 'Asr window (1× shadow). Nafl becomes disliked after Asr Fard; Qaza remains valid until Isfirar.',
      today.asr,
      today.isfirarStart,
      'asr',
      'maghrib',
      today.maghrib,
      true,
      !todayLog.prayed.asr
    );
  }

  // Pre-sunset Isfirar — THE HANAFI ASR EXCEPTION
  if (t < today.maghrib.getTime()) {
    const asrDone = Boolean(todayLog.prayed.asr);
    if (!asrDone) {
      return mk(
        'MAKRUH_ISFIRAR_ASR_EXCEPTION',
        'makruh',
        'Makruh · Pray Today’s Asr',
        'Asr Exception',
        'Hanafi Isfirar exception: delaying until now is Makruh Tahrimi, yet today’s Asr Fard MUST still be prayed immediately before Maghrib. All Nafl and all previous Qaza prayers are strictly invalid.',
        today.isfirarStart,
        today.maghrib,
        'asr',
        'maghrib',
        today.maghrib,
        false,
        false
      );
    }
    return mk(
      'HARAM_ISFIRAR_AFTER_ASR',
      'forbidden',
      'Forbidden · Pre-Sunset (Isfirar)',
      'Forbidden',
      'Because today’s Asr is already prayed, ALL salah — Nafl and all missed Qaza prayers — is strictly prohibited and invalid until sunset (Maghrib).',
      today.isfirarStart,
      today.maghrib,
      null,
      'maghrib',
      today.maghrib,
      false,
      false
    );
  }

  // Maghrib
  if (t < today.isha.getTime()) {
    if (t >= today.isha.getTime() - warnMs) {
      return mk(
        'MAGHRIB_URGENT_10M',
        'warning',
        'Maghrib Closing Soon',
        'Urgent · Maghrib',
        'Less than 10 minutes until Isha enters. Complete Maghrib Fard (3 rak’ahs) now to avoid missing its window.',
        new Date(today.isha.getTime() - warnMs),
        today.isha,
        'maghrib',
        'isha',
        today.isha,
        true,
        true
      );
    }
    return mk(
      'MAGHRIB_ACTIVE',
      'preferred',
      'Maghrib',
      'Maghrib',
      'Promptly praying Maghrib (3 Fard + 2 Sunnah) is Mustahabb. Unnecessarily delaying until the twilight fades deeply is Makruh.',
      today.maghrib,
      today.isha,
      'maghrib',
      'isha',
      today.isha,
      true,
      true
    );
  }

  // Isha after Maghrib (today) — Valid across ALL 4 madhhabs until true dawn (Fajr)!
  if (t < today.islamicMidnight.getTime()) {
    const mMeta = getMadhabMeta(settings.madhab);
    if (t >= today.islamicMidnight.getTime() - warnMs) {
      return mk(
        'ISHA_WITR_URGENT_10M',
        'warning',
        'Isha & Witr (Preferred Closing)',
        '10m to Midnight',
        `Preferred window closes at Islamic midnight — still valid until Fajr! ${mMeta.witrStatus} shares the Isha window.`,
        today.isha,
        today.nextFajr,
        'isha',
        'fajr',
        today.nextFajr,
        true,
        true
      );
    }
    return mk(
      'ISHA_WITR_ACTIVE',
      'calm',
      'Isha & Witr',
      'Isha · Night',
      `Combined night window valid until Fajr (${mMeta.label}). ${mMeta.ishaPreferredNote} Witr: ${mMeta.witrStatus}.`,
      today.isha,
      today.nextFajr,
      'isha',
      'fajr',
      today.nextFajr,
      true,
      true
    );
  }

  // After today's Islamic Midnight before tomorrow's Fajr
  const ishaWitrDone = Boolean(todayLog.prayed.isha && todayLog.prayed.witr);
  if (!ishaWitrDone) {
    const mMeta = getMadhabMeta(settings.madhab);
    return mk(
      'ISHA_PAST_MIDNIGHT_MAKRUH',
      'makruh',
      'Isha & Witr (Valid Until Fajr)',
      'Late · Valid',
      settings.madhab === 'hanafi'
        ? 'Past Islamic midnight — delaying without excuse is Makruh in Hanafi fiqh, yet BOTH Isha and Wajib Witr remain completely valid until Fajr (Subh Sadiq).'
        : `Past preferred night window — still valid ada’ until Fajr (${mMeta.label}). Complete Isha and ${mMeta.witrStatus} before dawn.`,
      today.islamicMidnight,
      today.nextFajr,
      'isha',
      'fajr',
      today.nextFajr,
      true,
      true
    );
  }

  if (t >= today.lastThirdStart.getTime()) {
    return mk(
      'TAHAJJUD_PREFERRED',
      'preferred',
      'Last Third · Tahajjud',
      'Tahajjud',
      'The blessed final third of the night. Ideal for Tahajjud, heartfelt Dua, and Istighfar before Fajr.',
      today.lastThirdStart,
      today.nextFajr,
      null,
      'fajr',
      today.nextFajr,
      true,
      true
    );
  }

  return mk(
    'ISHA_WITR_ACTIVE',
    'calm',
    'Night Window · Before Tahajjud',
    'Night',
    'Isha and Witr are logged. Voluntary night prayer and Qaza remain valid until Fajr.',
    today.islamicMidnight,
    today.lastThirdStart,
    null,
    'fajr',
    today.nextFajr,
    true,
    true
  );
}

export function getPrayerLabel(key: ObligatoryKey): string {
  switch (key) {
    case 'fajr':
      return 'Fajr';
    case 'dhuhr':
      return 'Dhuhr';
    case 'asr':
      return 'Asr';
    case 'maghrib':
      return 'Maghrib';
    case 'isha':
      return 'Isha';
    case 'witr':
      return 'Witr (Wajib)';
  }
}

export function getQiblaCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

export interface AlertScheduleItem {
  id: number;
  at: number; // epoch ms
  title: string;
  body: string;
  kind: 'entry' | 'warning' | 'makruh' | 'qaza' | 'adhkar' | 'tahajjud' | 'task';
  sound: 'chime' | 'takbir' | 'vibrate' | 'silent';
  url?: string;
  actionLabel?: string;
  prayerKey?: ObligatoryKey;
}

function buildLocalDateAtHHMM(baseDay: Date, hhmm: string, timeZone: string): Date | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return null;
  const targetH = Math.max(0, Math.min(23, Number(m[1])));
  const targetM = Math.max(0, Math.min(59, Number(m[2])));
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).formatToParts(baseDay);
    const curH = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
    const curM = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const diffMin = targetH * 60 + targetM - (curH * 60 + curM);
    return new Date(baseDay.getTime() + diffMin * 60_000);
  } catch {
    const copy = new Date(baseDay);
    copy.setHours(targetH, targetM, 0, 0);
    return copy;
  }
}

export function buildUpcomingAlerts(now: Date, settings: AppSettings): AlertScheduleItem[] {
  const alerts: AlertScheduleItem[] = [];
  const tNow = now.getTime();
  const tz = settings.location.timeZone || 'UTC';
  let idCounter = 1000;

  const pushIfFuture = (
    date: Date,
    title: string,
    body: string,
    kind: AlertScheduleItem['kind'],
    sound: AlertScheduleItem['sound'] = 'chime',
    extra?: { url?: string; actionLabel?: string; prayerKey?: ObligatoryKey }
  ) => {
    if (date.getTime() > tNow + 5_000) {
      alerts.push({
        id: idCounter++,
        at: date.getTime(),
        title,
        body,
        kind,
        sound,
        url: extra?.url || '/salah',
        actionLabel: extra?.actionLabel,
        prayerKey: extra?.prayerKey,
      });
    }
  };

  for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
    const dayDate = new Date(tNow + dayOffset * 86_400_000);
    const s = computeDaySchedule(dayDate, settings);
    const warnMs = settings.warningLeadMinutes * 60_000;

    // 1. All 5 Obligatory Salah Entries
    if (settings.notifications.onEntry) {
      pushIfFuture(
        s.fajr,
        'Fajr Entered',
        `2 Sunnah Mu’akkadah + 2 Fard in ${settings.location.label}. Say "Alhamdulillahilladhi ahyana ba’da ma amatana" on waking.`,
        'entry',
        settings.notifications.prayerSound.fajr,
        { url: '/salah', actionLabel: 'Mark Fajr Prayed', prayerKey: 'fajr' }
      );
      pushIfFuture(
        s.dhuhr,
        'Dhuhr Entered',
        `4 Sunnah + 4 Fard + 2 Sunnah in ${settings.location.label}.`,
        'entry',
        settings.notifications.prayerSound.dhuhr,
        { url: '/salah', actionLabel: 'Mark Dhuhr Prayed', prayerKey: 'dhuhr' }
      );
      pushIfFuture(
        s.asr,
        'Asr Entered',
        `4 Fard (${settings.madhab === 'hanafi' ? 'Hanafi 2× shadow' : 'Shafi’i 1× shadow'}). Evening Adhkar opens shortly.`,
        'entry',
        settings.notifications.prayerSound.asr,
        { url: '/salah', actionLabel: 'Mark Asr Prayed', prayerKey: 'asr' }
      );
      pushIfFuture(
        s.maghrib,
        'Maghrib Entered',
        'Sunset — pray 3 Fard + 2 Sunnah promptly while the twilight is fresh.',
        'entry',
        settings.notifications.prayerSound.maghrib,
        { url: '/salah', actionLabel: 'Mark Maghrib Prayed', prayerKey: 'maghrib' }
      );
      pushIfFuture(
        s.isha,
        'Isha Entered',
        '4 Fard + 2 Sunnah + 3 Wajib Witr. Preferred before Islamic midnight.',
        'entry',
        settings.notifications.prayerSound.isha,
        { url: '/salah', actionLabel: 'Mark Isha Prayed', prayerKey: 'isha' }
      );
    }

    // 2. Post-Salah Adhkar Reminders (+15m after each obligatory prayer)
    if (settings.notifications.postSalahAdhkar) {
      const postBody =
        'Astaghfirullah (3×), Ayat al-Kursi, SubhanAllah (33×), Alhamdulillah (33×), Allahu Akbar (34×).';
      pushIfFuture(addMinutes(s.fajr, 15), 'Post-Fajr Adhkar', postBody, 'adhkar', 'chime', { url: '/dhikr?situation=post_salah', actionLabel: 'Open Adhkar' });
      pushIfFuture(addMinutes(s.dhuhr, 15), 'Post-Dhuhr Adhkar', postBody, 'adhkar', 'chime', { url: '/dhikr?situation=post_salah', actionLabel: 'Open Adhkar' });
      pushIfFuture(addMinutes(s.asr, 15), 'Post-Asr & Evening Adhkar', postBody, 'adhkar', 'chime', { url: '/dhikr?situation=post_salah', actionLabel: 'Open Adhkar' });
      pushIfFuture(addMinutes(s.maghrib, 15), 'Post-Maghrib Adhkar', postBody, 'adhkar', 'chime', { url: '/dhikr?situation=post_salah', actionLabel: 'Open Adhkar' });
      pushIfFuture(addMinutes(s.isha, 15), 'Post-Isha Adhkar', postBody, 'adhkar', 'chime', { url: '/dhikr?situation=post_salah', actionLabel: 'Open Adhkar' });
    }

    // 3. Cutoff Warnings before windows expire
    if (settings.notifications.warning10m) {
      pushIfFuture(new Date(s.sunrise.getTime() - warnMs), `${settings.warningLeadMinutes}m Left · Fajr`, 'Complete Fajr before sunrise or it becomes invalid (Hanafi).', 'warning', 'chime', { url: '/salah', prayerKey: 'fajr' });
      pushIfFuture(new Date(s.asr.getTime() - warnMs), `${settings.warningLeadMinutes}m Left · Dhuhr`, 'Dhuhr closes shortly as Asr enters.', 'warning', 'chime', { url: '/salah', prayerKey: 'dhuhr' });
      pushIfFuture(new Date(s.isfirarStart.getTime() - warnMs), `${settings.warningLeadMinutes}m Before Isfirar`, 'Pray Asr before the Makruh Tahrimi pre-sunset window.', 'warning', 'chime', { url: '/salah', prayerKey: 'asr' });
      pushIfFuture(new Date(s.isha.getTime() - warnMs), `${settings.warningLeadMinutes}m Left · Maghrib`, 'Maghrib closes shortly as Isha enters.', 'warning', 'chime', { url: '/salah', prayerKey: 'maghrib' });
      pushIfFuture(new Date(s.islamicMidnight.getTime() - warnMs), `${settings.warningLeadMinutes}m to Midnight`, 'Preferred Isha & Wajib Witr window ends at Islamic midnight.', 'warning', 'chime', { url: '/salah', prayerKey: 'witr' });
    }

    // 4. Forbidden & Makruh Windows
    if (settings.notifications.makruhStart) {
      pushIfFuture(s.sunrise, 'Forbidden Window · Sunrise (Tulu’)', 'All salah including Qaza is invalid until Ishraq clears.', 'makruh', 'vibrate', { url: '/salah' });
      pushIfFuture(s.zawalStart, 'Forbidden Window · Zawal (Istiwa’)', 'Solar zenith: all salah including Qaza is invalid until Dhuhr.', 'makruh', 'vibrate', { url: '/salah' });
      pushIfFuture(s.isfirarStart, 'Makruh Window · Isfirar', 'Only today’s Asr Fard may be prayed now; Nafl and old Qaza are invalid.', 'makruh', 'vibrate', { url: '/salah' });
    }

    // 5. Ishraq / Duha Prayer
    if (settings.notifications.ishraqReminder) {
      pushIfFuture(s.ishraqEnd, 'Ishraq & Duha Open', 'Sunrise forbidden window cleared — 2–4 rak’ahs of Ishraq / Duha & morning Qaza valid.', 'entry', 'chime', { url: '/salah' });
    }

    // 6. Morning Adhkar (Full Sunnah Set)
    if (settings.notifications.morningAdhkar) {
      pushIfFuture(
        addMinutes(s.ishraqEnd, 2),
        'Morning Adhkar (Full Set)',
        'Sayyidul Istighfar, Bismillahilladhi la yadurru (3×), Hasbiyallah (7×), and 3 Quls (3×).',
        'adhkar',
        'chime',
        { url: '/dhikr?situation=morning', actionLabel: 'Open Adhkar' }
      );
    }

    // 7. Midday Istighfar & Tawakkul Check-in
    if (settings.notifications.middayIstighfar) {
      const middayMs = s.ishraqEnd.getTime() + (s.zawalStart.getTime() - s.ishraqEnd.getTime()) * 0.5;
      if (middayMs > s.ishraqEnd.getTime() + 30 * 60_000) {
        pushIfFuture(
          new Date(middayMs),
          'Midday Istighfar & Rizq Check',
          'Pause 60 seconds: Astaghfirullah wa atubu ilayh — shield against anxiety and trust in Ar-Razzaq (71:10–12).',
          'adhkar',
          'chime',
          { url: '/dhikr?id=astaghfirullah', actionLabel: 'Open Tasbih' }
        );
      }
    }

    // 8. Evening Adhkar (Classic Hanafi Window after Asr)
    if (settings.notifications.eveningAdhkar) {
      pushIfFuture(
        addMinutes(s.asr, 25),
        'Evening Adhkar (Full Set)',
        'Sayyidul Istighfar, A’udhu bikalimatillah (3×), Bismillahilladhi la yadurru (3×), and 3 Quls (3×).',
        'adhkar',
        'chime',
        { url: '/dhikr?situation=evening', actionLabel: 'Open Adhkar' }
      );
    }

    // 9. Friday (Jumu’ah) Surah Al-Kahf & Salawat
    if (settings.notifications.fridayAdhkar) {
      let isFriday = dayDate.getDay() === 5;
      try {
        const wd = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz }).format(dayDate);
        isFriday = wd === 'Fri';
      } catch {
        // fallback already set
      }
      if (isFriday) {
        pushIfFuture(
          addMinutes(s.ishraqEnd, 60),
          'Jumu’ah · Surah Al-Kahf & Salawat',
          'Read Surah Al-Kahf and send abundant Salawat upon the Prophet ﷺ today.',
          'adhkar',
          'chime',
          { url: '/quran?surah=18', actionLabel: 'Read Al-Kahf' }
        );
        pushIfFuture(
          addMinutes(s.maghrib, -45),
          'Jumu’ah · Hour of Acceptance',
          'Final hour before Maghrib — gather your heartfelt Duas and Salawat.',
          'adhkar',
          'chime',
          { url: '/duas', actionLabel: 'Open Duas' }
        );
      }
    }

    // 10. Witr (Wajib) Reminder (45m before Islamic Midnight)
    if (settings.notifications.witrReminder) {
      pushIfFuture(
        addMinutes(s.islamicMidnight, -45),
        'Witr (Wajib) Reminder',
        'Pray 3 rak’ahs of Wajib Witr before midnight (Hanafi).',
        'entry',
        'chime',
        { url: '/salah', actionLabel: 'Mark Witr Prayed', prayerKey: 'witr' }
      );
    }

    // 11. Before-Sleep Adhkar & Surah Al-Mulk
    if (settings.notifications.sleepAdhkar) {
      const targetBed = buildLocalDateAtHHMM(dayDate, settings.notifications.sleepReminderTime || '22:30', tz);
      const minAfterIsha = addMinutes(s.isha, 35);
      const sleepAt =
        targetBed && targetBed.getTime() >= minAfterIsha.getTime() ? targetBed : minAfterIsha;
      pushIfFuture(
        sleepAt,
        'Before Sleep · Adhkar & Al-Mulk',
        'Surah Al-Mulk (67), Ayat al-Kursi, Al-Baqarah 2:285–286, Tasbih Fatimah (33/33/34), and 3 Quls.',
        'adhkar',
        'chime',
        { url: '/quran?surah=67', actionLabel: 'Read Al-Mulk' }
      );
    }

    // 12. Last Third · Tahajjud & Pre-Dawn Istighfar
    if (settings.notifications.tahajjudWindow) {
      pushIfFuture(
        s.lastThirdStart,
        'Last Third · Tahajjud & Istighfar',
        'The blessed final third of the night before Fajr — Duas answered and "wal-mustaghfirina bil-ashar" (51:18).',
        'tahajjud',
        'silent',
        { url: '/dhikr?id=astaghfirullah', actionLabel: 'Open Istighfar' }
      );
    }

    // 13. Daily Ayah Reflection Reminder
    if (settings.notifications.dailyAyah ?? true) {
      const ayahAt = buildLocalDateAtHHMM(dayDate, settings.notifications.dailyAyahTime || '08:30', tz);
      if (ayahAt) {
        pushIfFuture(
          ayahAt,
          'Daily Ayah · Read & Reflect',
          'Open today’s curated Qur’an verse with translation and tafsir insight.',
          'adhkar',
          'chime',
          { url: '/', actionLabel: 'Read Ayah' }
        );
      }
    }

    // 14. Daily Hadith Learning Reminder
    if (settings.notifications.dailyHadith ?? true) {
      const hadithAt = buildLocalDateAtHHMM(dayDate, settings.notifications.dailyHadithTime || '19:30', tz);
      if (hadithAt) {
        pushIfFuture(
          hadithAt,
          'Daily Hadith · Learn & Apply',
          'Read today’s verified Sahih Hadith with concise scholarly commentary.',
          'adhkar',
          'chime',
          { url: '/', actionLabel: 'Read Hadith' }
        );
      }
    }
  }

  return alerts.sort((a, b) => a.at - b.at).slice(0, 120);
}

export function generateSalahIcs(now: Date, settings: AppSettings): string {
  const alerts = buildUpcomingAlerts(now, settings);
  const fmt = (ms: number) =>
    new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//أَلِيشَا//Salah Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:أَلِيشَا · Salah & Adhkar',
  ];
  for (const a of alerts) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:alisha-${a.id}-${a.at}@alisha-deen`,
      `DTSTAMP:${fmt(Date.now())}`,
      `DTSTART:${fmt(a.at)}`,
      `DTEND:${fmt(a.at + 5 * 60_000)}`,
      `SUMMARY:${a.title}`,
      `DESCRIPTION:${a.body.replace(/\n/g, ' ')}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${a.title}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
