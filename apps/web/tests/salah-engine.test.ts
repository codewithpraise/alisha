import assert from 'node:assert/strict';
import {
  computeDaySchedule,
  evaluateSalahState,
  PRESET_LOCATIONS,
  resolveEffectiveMethod,
} from '../lib/salah-engine';
import { DEFAULT_SETTINGS, emptyDayLog } from '../lib/storage';
import { getDateKey } from '../lib/utils';

const islamabad = PRESET_LOCATIONS.find((l) => l.label.startsWith('Islamabad'))!;
const london = PRESET_LOCATIONS.find((l) => l.label.startsWith('London'))!;

// 1. Auto method resolution
const isbSettings = { ...DEFAULT_SETTINGS, location: islamabad, method: 'auto' as const, madhab: 'hanafi' as const };
const ldnSettings = { ...DEFAULT_SETTINGS, location: london, method: 'auto' as const, madhab: 'hanafi' as const };
assert.equal(resolveEffectiveMethod(isbSettings), 'karachi', 'Islamabad should resolve to Karachi 18°');
assert.equal(resolveEffectiveMethod(ldnSettings), 'moonsighting', 'London should resolve to Moonsighting Committee');

// 2. Summer vs Winter London sanity (no hardcoded offset drift!)
const ldnWinter = computeDaySchedule(new Date('2026-01-15T12:00:00Z'), ldnSettings);
const ldnSummer = computeDaySchedule(new Date('2026-07-15T12:00:00Z'), ldnSettings);
assert.ok(ldnWinter.maghrib.getUTCHours() < 18, 'London winter sunset should be before 18:00 UTC');
assert.ok(ldnSummer.maghrib.getUTCHours() >= 20, 'London summer sunset should be after 20:00 UTC');

// 3. Verify all Hanafi edge states in Islamabad
const day = new Date('2026-06-10T00:00:00+05:00');
const sch = computeDaySchedule(day, isbSettings);
const dk = getDateKey(day, islamabad.timeZone);
const logUnprayed = emptyDayLog(dk);

// Fajr 5m before sunrise => URGENT 10M WARNING
const fajrUrgent = evaluateSalahState(new Date(sch.sunrise.getTime() - 5 * 60_000), isbSettings, logUnprayed);
assert.equal(fajrUrgent.kind, 'FAJR_URGENT_10M');
assert.equal(fajrUrgent.severity, 'warning');

// Sunrise + 5m => HARAM_SUNRISE_TULU, Qaza disallowed, Fajr flagged missed
const tulu = evaluateSalahState(new Date(sch.sunrise.getTime() + 5 * 60_000), isbSettings, logUnprayed);
assert.equal(tulu.kind, 'HARAM_SUNRISE_TULU');
assert.equal(tulu.qazaAllowed, false);
assert.ok(tulu.missedSinceLastCheck.includes('fajr'));

// Zawal - 5m => HARAM_ZAWAL_ISTIWA, Qaza disallowed
const zawal = evaluateSalahState(new Date(sch.solarNoon.getTime() - 5 * 60_000), isbSettings, logUnprayed);
assert.equal(zawal.kind, 'HARAM_ZAWAL_ISTIWA');
assert.equal(zawal.qazaAllowed, false);

// Isfirar Hanafi Asr exception: unprayed vs prayed
const isfirarTime = new Date(sch.maghrib.getTime() - 8 * 60_000);
const isfirarUnprayed = evaluateSalahState(isfirarTime, isbSettings, logUnprayed);
assert.equal(isfirarUnprayed.kind, 'MAKRUH_ISFIRAR_ASR_EXCEPTION');
assert.equal(isfirarUnprayed.qazaAllowed, false);

const logAsrDone = emptyDayLog(dk);
logAsrDone.prayed.asr = new Date().toISOString();
const isfirarPrayed = evaluateSalahState(isfirarTime, isbSettings, logAsrDone);
assert.equal(isfirarPrayed.kind, 'HARAM_ISFIRAR_AFTER_ASR');
assert.equal(isfirarPrayed.severity, 'forbidden');

// Past midnight unprayed Isha/Witr => MAKRUH_PAST_MIDNIGHT
const lateNight = new Date(sch.islamicMidnight.getTime() + 20 * 60_000);
const lateState = evaluateSalahState(lateNight, isbSettings, logUnprayed);
assert.equal(lateState.kind, 'ISHA_PAST_MIDNIGHT_MAKRUH');
assert.equal(lateState.severity, 'makruh');

console.log('ALL HANAFI SALAH FIQH TESTS PASSED ✓');
