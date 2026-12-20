'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight, Copy, Droplets, MoonStar } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { getDayOccasions, getHijriParts } from '@/lib/hijri-calendar';
import { SPECIAL_DAYS_ADHKAR } from '@/lib/special-days-adhkar';
import {
  EMPTY_PURITY,
  loadFastEntries,
  loadPurityState,
  removeFastEntry,
  saveFastEntry,
} from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { CraftTabs } from '@/components/ui/CraftTabs';
import { Button } from '@/components/ui/button';
import { cn, getDateKey } from '@/lib/utils';
import type { FastKind, FastLogEntry, PurityState } from '@/lib/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const FAST_KINDS: { id: FastKind; label: string; color: string }[] = [
  { id: 'ramadan', label: 'Ramadan', color: 'text-brass border-brass/50 bg-brass/15' },
  { id: 'qaza', label: 'Qaza (Makeup)', color: 'text-warn border-warn/50 bg-warn/14' },
  { id: 'shawwal', label: 'Shawwal (6)', color: 'text-sacred border-sacred/50 bg-sacred/14' },
  { id: 'shaban', label: 'Sha’ban', color: 'text-brass border-brass/40 bg-brass/10' },
  { id: 'white_day', label: 'White Day (13–15)', color: 'text-sacred border-sacred/45 bg-sacred/12' },
  { id: 'mon_thu', label: 'Mon / Thu', color: 'text-sacred border-sacred/40 bg-sacred/10' },
  { id: 'arafah', label: 'Arafah', color: 'text-brass border-brass/55 bg-brass/18' },
  { id: 'ashura', label: 'Ashura / Tasu’a', color: 'text-brass border-brass/45 bg-brass/12' },
  { id: 'dhul_hijjah', label: 'Dhul-Hijjah (1–9)', color: 'text-brass border-brass/45 bg-brass/12' },
  { id: 'voluntary', label: 'Voluntary (Nafl)', color: 'text-ivory border-hairline bg-raised/60' },
];

export default function CalendarPage() {
  const { mounted, now, settings, updateSettings } = useApp();
  const [tab, setTab] = useState<'calendar' | 'special_adhkar'>('calendar');
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [fastEntries, setFastEntries] = useState<Record<string, FastLogEntry>>({});
  const [purity, setPurity] = useState<PurityState>(EMPTY_PURITY);
  const [chosenKind, setChosenKind] = useState<FastKind>('voluntary');

  useEffect(() => {
    if (!mounted) return;
    const sync = () => {
      setFastEntries(loadFastEntries());
      setPurity(loadPurityState());
    };
    sync();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now);
    window.addEventListener('alisha:fasts-changed', sync);
    window.addEventListener('alisha:purity-changed', sync);
    return () => {
      window.removeEventListener('alisha:fasts-changed', sync);
      window.removeEventListener('alisha:purity-changed', sync);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const offset = settings.hijriOffsetDays || 0;
  const tz = settings.location.timeZone;
  const todayKey = getDateKey(now, tz);

  // Suggest smart default fast kind when selecting a day
  useEffect(() => {
    const h = getHijriParts(selectedDate, offset);
    const dow = selectedDate.getDay();
    if (h.month === 9) setChosenKind('ramadan');
    else if (h.month === 10 && h.day >= 2) setChosenKind('shawwal');
    else if (h.month === 8) setChosenKind('shaban');
    else if (h.month === 12 && h.day === 9) setChosenKind('arafah');
    else if (h.month === 12 && h.day <= 8) setChosenKind('dhul_hijjah');
    else if (h.month === 1 && (h.day === 9 || h.day === 10)) setChosenKind('ashura');
    else if ([13, 14, 15].includes(h.day)) setChosenKind('white_day');
    else if (dow === 1 || dow === 4) setChosenKind('mon_thu');
    else setChosenKind('voluntary');
  }, [selectedDate, offset]);

  const isDateInCycle = (key: string) =>
    purity.cycles.some((c) => key >= c.startDate && (!c.endDate || key <= c.endDate));

  const monthCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { date: Date; key: string; inMonth: boolean; hijri: ReturnType<typeof getHijriParts>; occasions: ReturnType<typeof getDayOccasions> }[] = [];
    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(year, month, -i, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: false, hijri: h, occasions: getDayOccasions(d, h) });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: true, hijri: h, occasions: getDayOccasions(d, h) });
    }
    while (cells.length % 7 !== 0) {
      const d = new Date(year, month, daysInMonth + (cells.length - startDow - daysInMonth) + 1, 12);
      const h = getHijriParts(d, offset);
      cells.push({ date: d, key: getDateKey(d, tz), inMonth: false, hijri: h, occasions: getDayOccasions(d, h) });
    }
    return cells;
  }, [cursor, offset, tz]);

  const fastCounts = useMemo(() => {
    const vals = Object.values(fastEntries);
    const countKind = (k: FastKind) => vals.filter((v) => v.kind === k).length;
    return {
      total: vals.length,
      ramadan: countKind('ramadan'),
      shawwal: countKind('shawwal'),
      shaban: countKind('shaban'),
      qaza: countKind('qaza'),
      sunnah: countKind('white_day') + countKind('mon_thu') + countKind('arafah') + countKind('ashura') + countKind('dhul_hijjah'),
    };
  }, [fastEntries]);

  const upcomingMilestones = useMemo(() => {
    const targets: { key: string; label: string; match: (h: ReturnType<typeof getHijriParts>) => boolean; note: string }[] = [
      { key: 'white', label: 'White Days (13–15)', match: (h) => h.day === 13 && h.month !== 9, note: 'Ayyam al-Beed recommended monthly fasts.' },
      { key: 'shaban', label: 'Sha’ban Begins', match: (h) => h.month === 8 && h.day === 1, note: 'Abundant Sunnah fasts preparing for Ramadan (Bukhari 1969).' },
      { key: 'ramadan', label: 'Ramadan Begins', match: (h) => h.month === 9 && h.day === 1, note: 'Obligatory month of fasting & Qur’an.' },
      { key: 'eid_fitr', label: 'Eid al-Fitr', match: (h) => h.month === 10 && h.day === 1, note: '1 Shawwal — fasting prohibited today; 6 fasts follow.' },
      { key: 'arafah', label: 'Day of Arafah', match: (h) => h.month === 12 && h.day === 9, note: '9 Dhul-Hijjah — fast expiates two years (Muslim 1162).' },
      { key: 'eid_adha', label: 'Eid al-Adha', match: (h) => h.month === 12 && h.day === 10, note: '10 Dhul-Hijjah — Takbirat al-Tashriq active.' },
      { key: 'ashura', label: 'Day of Ashura', match: (h) => h.month === 1 && h.day === 10, note: '10 Muharram — pair with 9th or 11th.' },
    ];
    const found: { key: string; label: string; daysAway: number; dateStr: string; note: string }[] = [];
    for (const t of targets) {
      for (let d = 0; d <= 366; d++) {
        const dt = new Date(now.getTime() + d * 86_400_000);
        const h = getHijriParts(dt, offset);
        if (t.match(h)) {
          found.push({
            key: t.key,
            label: t.label,
            daysAway: d,
            dateStr: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }).format(dt),
            note: t.note,
          });
          break;
        }
      }
    }
    return found.sort((a, b) => a.daysAway - b.daysAway);
  }, [now, offset, tz]);

  const selectedKey = getDateKey(selectedDate, tz);
  const selectedHijri = getHijriParts(selectedDate, offset);
  const selectedOccasions = getDayOccasions(selectedDate, selectedHijri);
  const selectedEntry = fastEntries[selectedKey];
  const isForbiddenFast =
    (selectedHijri.month === 10 && selectedHijri.day === 1) ||
    (selectedHijri.month === 12 && selectedHijri.day >= 10 && selectedHijri.day <= 13);
  const selectedExcused = isDateInCycle(selectedKey);

  const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(cursor);
  const firstInMonthHijri = getHijriParts(new Date(cursor.getFullYear(), cursor.getMonth(), 15, 12), offset);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Umm al-Qura Hijri · Ramadan, Shawwal, Sha’ban & Special Adhkar"
        title="Calendar & Fasts"
        arabicWatermark="التقويم"
        rightSlot={
          <select
            aria-label="Hijri moonsighting offset"
            value={offset}
            onChange={(e) => updateSettings({ ...settings, hijriOffsetDays: Number(e.target.value) })}
            className="h-8 rounded-full border border-hairline bg-raised px-3 text-xs text-ivory focus:border-brass focus:outline-none"
          >
            {[-2, -1, 0, 1, 2].map((o) => (
              <option key={o} value={o}>
                Hijri {o === 0 ? '±0d' : o > 0 ? `+${o}d` : `${o}d`}
              </option>
            ))}
          </select>
        }
      />

      <CraftTabs
        layoutKey="calendar-tabs"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'calendar', label: 'Calendar & Fast Tracker', badge: mounted ? fastCounts.total : 0 },
          { id: 'special_adhkar', label: 'Special Days Adhkar', badge: SPECIAL_DAYS_ADHKAR.length },
        ]}
      />

      {tab === 'calendar' && (
        <div className="space-y-6">
          {/* Open Season Progress Strip (Ramadan · Shawwal · Sha'ban · Qaza · Sunnah) */}
          <div className="grid grid-cols-2 gap-4 border-y border-hairline/50 py-5 sm:grid-cols-5">
            {[
              { label: 'Ramadan', val: `${fastCounts.ramadan}/30`, sub: 'obligatory' },
              { label: 'Shawwal', val: `${fastCounts.shawwal}/6`, sub: 'full-year reward' },
              { label: 'Sha’ban', val: `${fastCounts.shaban}`, sub: 'prep fasts' },
              { label: 'Sunnah Days', val: `${fastCounts.sunnah}`, sub: 'Mon/Thu/White/Arafah' },
              { label: 'Qaza Made Up', val: `${fastCounts.qaza}`, sub: 'logged makeup' },
            ].map((s) => (
              <div key={s.label} className="min-w-0">
                <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted">{s.label}</div>
                <div className="mt-1 font-serif text-3xl tabular-nums text-ivory">{mounted ? s.val : '0'}</div>
                <div className="text-[10.5px] text-subtle">{s.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_0.95fr]">
            {/* Month Grid */}
            <CraftSurface className="p-4 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl text-ivory">{monthLabel}</h2>
                  <p className="font-mono text-xs text-brass">
                    {firstInMonthHijri.monthName} {firstInMonthHijri.year} AH
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="subtle"
                    size="icon"
                    aria-label="Previous month"
                    onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="subtle"
                    size="xs"
                    onClick={() => {
                      setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                      setSelectedDate(now);
                    }}
                  >
                    Today
                  </Button>
                  <Button
                    variant="subtle"
                    size="icon"
                    aria-label="Next month"
                    onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-subtle">
                {WEEKDAYS.map((w) => <div key={w} className="py-1">{w}</div>)}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {monthCells.map((cell) => {
                  const isToday = cell.key === todayKey;
                  const isSel = cell.key === selectedKey;
                  const entry = fastEntries[cell.key];
                  const inCycle = isDateInCycle(cell.key);
                  const hasSacred = cell.occasions.some((o) => o.kind === 'sacred' || o.kind === 'obligatory');
                  const hasSunnah = cell.occasions.some((o) => o.kind === 'sunnah');
                  return (
                    <button
                      key={cell.key}
                      onClick={() => setSelectedDate(cell.date)}
                      className={cn(
                        'flex min-h-[54px] flex-col items-center justify-between rounded-xl border p-1.5 transition-colors sm:min-h-[66px] sm:p-2',
                        !cell.inMonth && 'opacity-35',
                        isSel
                          ? 'border-brass bg-brass/20 text-ivory'
                          : isToday
                          ? 'border-brass/65 bg-brass/10'
                          : 'border-hairline/45 bg-raised/30 hover:border-brass/45'
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className={cn('font-mono text-[11px] font-semibold tabular-nums', isToday ? 'text-brass' : 'text-ivory')}>
                          {cell.date.getDate()}
                        </span>
                        {entry ? (
                          <Check className="h-3 w-3 text-sacred" />
                        ) : inCycle ? (
                          <Droplets className="h-2.5 w-2.5 text-brass/80" />
                        ) : null}
                      </div>
                      <div className="font-mono text-[9.5px] text-muted">{cell.hijri.day}</div>
                      <div className="flex items-center gap-1">
                        {hasSacred && <span className="h-1.5 w-1.5 rounded-full bg-brass" />}
                        {hasSunnah && <span className="h-1.5 w-1.5 rounded-full bg-sacred" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap gap-4 border-t border-hairline/45 pt-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brass" /> Ramadan / Sacred / Jumu’ah</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sacred" /> Sunnah Fast</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3 w-3 text-sacred" /> Fast Kept</span>
                <span className="inline-flex items-center gap-1.5"><Droplets className="h-3 w-3 text-brass" /> Hayd/Nifas</span>
              </div>
            </CraftSurface>

            {/* Day Inspector & Categorized Fast Logger */}
            <div className="flex flex-col gap-5">
              <CraftSurface elevated className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                  <MoonStar className="h-3.5 w-3.5" /> Selected Day
                </div>
                <div>
                  <h3 className="font-serif text-3xl text-ivory">{selectedHijri.formatted}</h3>
                  <p className="text-xs text-muted">
                    {new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(selectedDate)}
                  </p>
                </div>

                {selectedExcused && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-sacred/45 bg-sacred/10 px-3 py-2.5 text-xs">
                    <span className="text-ivory/90">
                      Recorded cycle day (Hayd/Nifas). Fasting paused; if Ramadan, auto-counted as Qaza fast owed.
                    </span>
                    <Link href="/purity" className="shrink-0 text-sacred hover:underline">Open</Link>
                  </div>
                )}

                {selectedOccasions.length > 0 && (
                  <div className="space-y-2">
                    {selectedOccasions.map((o) => (
                      <div
                        key={o.label}
                        className={cn(
                          'rounded-xl border px-3.5 py-2 text-xs',
                          o.kind === 'obligatory' || o.kind === 'sacred'
                            ? 'border-brass/40 bg-brass/10'
                            : 'border-sacred/40 bg-sacred/10'
                        )}
                      >
                        <div className="font-semibold text-ivory">{o.label}</div>
                        <div className="mt-0.5 text-muted">{o.note}</div>
                      </div>
                    ))}
                  </div>
                )}

                {isForbiddenFast ? (
                  <p className="rounded-xl border border-danger/45 bg-danger/10 p-3 text-xs text-danger">
                    Fasting is prohibited on Eid al-Fitr, Eid al-Adha, and the Days of Tashriq (11–13 Dhul-Hijjah).
                  </p>
                ) : (
                  <div className="space-y-3 border-t border-hairline/45 pt-3">
                    <label htmlFor="calendar-fast-kind" className="block text-xs text-muted">
                      Fast Type
                      <select
                        id="calendar-fast-kind"
                        name="calendar-fast-kind"
                        value={selectedEntry?.kind || chosenKind}
                        onChange={(e) => setChosenKind(e.target.value as FastKind)}
                        className="mt-1 h-9 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
                      >
                        {FAST_KINDS.map((fk) => (
                          <option key={fk.id} value={fk.id}>{fk.label}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex gap-2">
                      <Button
                        variant={selectedEntry ? 'sacred' : 'primary'}
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          saveFastEntry(selectedKey, chosenKind);
                          toast.success(`Logged ${FAST_KINDS.find((k) => k.id === chosenKind)?.label} fast`);
                        }}
                      >
                        <Check className="h-4 w-4" /> {selectedEntry ? 'Update Fast Type' : 'Log Fast Kept'}
                      </Button>
                      {selectedEntry && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            removeFastEntry(selectedKey);
                            toast('Removed fast log');
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </CraftSurface>

              {/* Upcoming Milestones */}
              <div className="border-t border-hairline/55 pt-4">
                <h3 className="font-serif text-2xl text-ivory">Upcoming Sacred Days</h3>
                <div className="mt-2 divide-y divide-hairline/45">
                  {upcomingMilestones.map((m) => (
                    <div key={m.key} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-ivory">{m.label}</div>
                        <div className="mt-0.5 text-[11px] text-muted">{m.dateStr} · {m.note}</div>
                      </div>
                      <span className="shrink-0 rounded-full border border-brass/35 bg-brass/10 px-2.5 py-0.5 font-mono text-[11px] text-brass">
                        {m.daysAway === 0 ? 'Today' : `${m.daysAway}d`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Special Days Adhkar */}
      {tab === 'special_adhkar' && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {SPECIAL_DAYS_ADHKAR.map((item) => (
            <CraftSurface key={item.id} className="rounded-3xl p-5 sm:p-6 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-brass">
                    {item.when}
                  </div>
                  <h3 className="mt-1 font-serif text-2xl text-ivory">{item.occasion}</h3>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`${item.occasion}\n\n${item.arabic}\n\n${item.transliteration}\n\n${item.translation}\n— ${item.reference}`);
                      toast.success('Copied special-day dhikr');
                    } catch {}
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                  aria-label="Copy dhikr"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="font-arabic-script selectable text-right text-2xl text-ivory">{item.arabic}</p>
              <p className="text-xs italic text-brass/90">{item.transliteration}</p>
              <p className="selectable text-sm leading-relaxed text-ivory/90">{item.translation}</p>
              <p className="border-t border-hairline/40 pt-2.5 text-xs leading-relaxed text-muted">
                {item.note} <span className="font-mono text-[11px] text-subtle">({item.reference})</span>
              </p>
            </CraftSurface>
          ))}
        </div>
      )}
    </motion.div>
  );
}
