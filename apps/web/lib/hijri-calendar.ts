export interface HijriParts {
  day: number;
  month: number; // 1..12
  monthName: string;
  year: number;
  formatted: string;
}

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabi’ al-Awwal',
  'Rabi’ al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thaniyah',
  'Rajab',
  'Sha’ban',
  'Ramadan',
  'Shawwal',
  'Dhul-Qa’dah',
  'Dhul-Hijjah',
] as const;

export function getHijriParts(date: Date, offsetDays = 0): HijriParts {
  const adjusted = new Date(date.getTime() + offsetDays * 86_400_000);
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    const monthName = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))];
    return {
      day,
      month,
      monthName,
      year,
      formatted: `${day} ${monthName} ${year} AH`,
    };
  } catch {
    return { day: 1, month: 1, monthName: 'Muharram', year: 1448, formatted: '1 Muharram 1448 AH' };
  }
}

export interface IslamicOccasion {
  label: string;
  kind: 'obligatory' | 'sunnah' | 'sacred';
  note: string;
}

export function getDayOccasions(date: Date, hijri: HijriParts): IslamicOccasion[] {
  const out: IslamicOccasion[] = [];
  const dow = date.getDay(); // 0 Sun, 1 Mon, 4 Thu, 5 Fri

  if (hijri.month === 9) {
    out.push({ label: 'Ramadan', kind: 'obligatory', note: 'Obligatory fast & heightened Qur’an.' });
    if (hijri.day >= 21 && hijri.day % 2 === 1) {
      out.push({ label: 'Odd Night (Last 10)', kind: 'sacred', note: 'Seek Laylatul Qadr in prayer and du’a.' });
    }
  }
  if (hijri.month === 10 && hijri.day === 1) {
    out.push({ label: 'Eid al-Fitr', kind: 'sacred', note: 'Festival of breaking the fast — fasting forbidden today.' });
  }
  if (hijri.month === 12 && hijri.day === 9) {
    out.push({ label: 'Day of Arafah', kind: 'sunnah', note: 'Fasting expiates two years for non-pilgrims (Sahih Muslim 1162).' });
  }
  if (hijri.month === 12 && hijri.day === 10) {
    out.push({ label: 'Eid al-Adha', kind: 'sacred', note: 'Festival of sacrifice — fasting forbidden today.' });
  }
  if (hijri.month === 12 && hijri.day >= 11 && hijri.day <= 13) {
    out.push({ label: 'Days of Tashriq', kind: 'sacred', note: 'Remembrance & gratitude; fasting prohibited.' });
  }
  if (hijri.month === 1 && hijri.day === 10) {
    out.push({ label: 'Ashura', kind: 'sunnah', note: 'Fasting (with 9th or 11th) expiates the prior year (Muslim 1162).' });
  }
  if (hijri.month === 1 && hijri.day === 9) {
    out.push({ label: 'Tasu’a', kind: 'sunnah', note: 'Recommended fast paired with Ashura.' });
  }
  if ([13, 14, 15].includes(hijri.day) && !(hijri.month === 12 && hijri.day === 13) && hijri.month !== 9) {
    out.push({ label: 'White Day', kind: 'sunnah', note: 'Ayyam al-Beed — recommended monthly fast.' });
  }
  if ((dow === 1 || dow === 4) && hijri.month !== 9 && !(hijri.month === 10 && hijri.day === 1) && !(hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13)) {
    out.push({ label: dow === 1 ? 'Monday Fast' : 'Thursday Fast', kind: 'sunnah', note: 'Deeds are presented on Mondays and Thursdays (Tirmidhi 747).' });
  }
  if (dow === 5) {
    out.push({ label: 'Jumu’ah', kind: 'sacred', note: 'Surah Al-Kahf, abundant Salawat & afternoon hour of acceptance.' });
  }
  return out;
}
