'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen, Play, Shield } from 'lucide-react';
import {
  ADHKAR_LIBRARY,
  DHIKR_CATEGORIES,
  LIFE_SITUATIONS,
  type DhikrItem,
} from '@/lib/adhkar-knowledge';
import { SPECIAL_DAYS_ADHKAR } from '@/lib/special-days-adhkar';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import {
  getTodayDhikrCounts,
  incrementDhikr,
  loadDhikrGoals,
  saveDhikrGoal,
  setDhikrCount,
} from '@/lib/storage';
import { TasbihInstrument } from '@/components/dhikr/TasbihInstrument';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { CraftTabs } from '@/components/ui/CraftTabs';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function DhikrContent() {
  const params = useSearchParams();
  const { mounted, dateKey } = useApp();
  const audio = useQuranAudio();

  const [viewMode, setViewMode] = useState<'daily' | 'special'>('daily');
  const [category, setCategory] = useState('all');
  const [selectedSituation, setSelectedSituation] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState(ADHKAR_LIBRARY[0].id);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [goals, setGoals] = useState<Record<string, number>>({});
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [customGoalInput, setCustomGoalInput] = useState('');

  useEffect(() => {
    if (!mounted) return;
    setCounts(getTodayDhikrCounts(dateKey));
    setGoals(loadDhikrGoals());
    try {
      const savedSound = window.localStorage.getItem('alisha_dhikr_sound_v1');
      if (savedSound === 'off') setSoundEnabled(false);
    } catch {
      // ignore
    }

    const qId = params.get('id');
    const qSit = params.get('situation');
    if (qId && ADHKAR_LIBRARY.some((d) => d.id === qId)) {
      setSelectedId(qId);
    }
    if (qSit && LIFE_SITUATIONS.some((s) => s.id === qSit)) {
      setSelectedSituation(qSit);
      const sit = LIFE_SITUATIONS.find((s) => s.id === qSit);
      if (sit?.dhikrIds[0]) setSelectedId(sit.dhikrIds[0]);
    }
  }, [mounted, dateKey, params]);

  const RIZQ_PRIORITY_ORDER = [
    'istighfar',
    'sayyidul_istighfar',
    'hasbunallah',
    'huda_tuqa_ghina',
    'alhamdulillah',
    'la_hawla',
    'ya_hayyu_ya_qayyum',
    'salawat',
  ];
  const sortRizqFirst = (list: DhikrItem[]) =>
    [...list].sort((a, b) => {
      const ia = RIZQ_PRIORITY_ORDER.indexOf(a.id);
      const ib = RIZQ_PRIORITY_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  const filteredList = useMemo(() => {
    if (selectedSituation) {
      const sit = LIFE_SITUATIONS.find((s) => s.id === selectedSituation);
      if (sit) return sortRizqFirst(ADHKAR_LIBRARY.filter((d) => sit.dhikrIds.includes(d.id)));
    }
    if (category === 'all') return sortRizqFirst(ADHKAR_LIBRARY);
    if (['morning', 'evening', 'post_salah', 'sleep'].includes(category)) {
      return sortRizqFirst(
        ADHKAR_LIBRARY.filter((d) =>
          d.routineGroups?.includes(category as 'morning' | 'evening' | 'post_salah' | 'sleep')
        )
      );
    }
    return sortRizqFirst(ADHKAR_LIBRARY.filter((d) => d.category === category));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, selectedSituation]);

  const activeDhikr: DhikrItem = useMemo(() => {
    return (
      filteredList.find((d) => d.id === selectedId) ||
      ADHKAR_LIBRARY.find((d) => d.id === selectedId) ||
      ADHKAR_LIBRARY[0]
    );
  }, [filteredList, selectedId]);

  const currentCount = counts[activeDhikr.id] || 0;
  const activeGoal = goals[activeDhikr.id] || activeDhikr.targetDaily;

  const handleTap = () => {
    const next = incrementDhikr(dateKey, activeDhikr.id, 1);
    setCounts({ ...next });
  };

  const handleDecrement = () => {
    const next = incrementDhikr(dateKey, activeDhikr.id, -1);
    setCounts({ ...next });
  };

  const handleReset = () => {
    const next = setDhikrCount(dateKey, activeDhikr.id, 0);
    setCounts({ ...next });
  };

  const applyGoal = (val: number) => {
    saveDhikrGoal(activeDhikr.id, val);
    setGoals((prev) => ({ ...prev, [activeDhikr.id]: val }));
    setCustomGoalInput('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Remembrance, Arabic roots & verified perspectives"
        title="Adhkar"
        arabicWatermark="الأذكار"
        rightSlot={
          <Link href="/duas">
            <Button variant="subtle" size="sm">
              Open Duas →
            </Button>
          </Link>
        }
      />

      {/* Shared-Element Mode Switch: Daily Tasbih vs Special Days Adhkar */}
      <CraftTabs
        layoutKey="dhikr-mode"
        value={viewMode}
        onChange={setViewMode}
        items={[
          { id: 'daily', label: 'Daily Adhkar & Tasbih', badge: ADHKAR_LIBRARY.length },
          { id: 'special', label: 'Special Days & Occasions', badge: SPECIAL_DAYS_ADHKAR.length },
        ]}
      />

      {viewMode === 'special' ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {SPECIAL_DAYS_ADHKAR.map((item) => (
            <CraftSurface key={item.id} className="rounded-3xl p-5 sm:p-6 space-y-3.5">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-brass">
                  {item.when}
                </div>
                <h3 className="mt-1 font-serif text-2xl text-ivory">{item.occasion}</h3>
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
      ) : (
      <>
      {/* Life-Situation Prescription Finder */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">
            What are you carrying right now?
          </h2>
          {selectedSituation && (
            <button
              onClick={() => setSelectedSituation(null)}
              className="text-xs text-brass hover:underline"
            >
              Clear filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LIFE_SITUATIONS.map((sit) => {
            const active = selectedSituation === sit.id;
            return (
              <button
                key={sit.id}
                onClick={() => {
                  if (active) {
                    setSelectedSituation(null);
                  } else {
                    setSelectedSituation(sit.id);
                    setCategory('all');
                    if (sit.dhikrIds[0]) setSelectedId(sit.dhikrIds[0]);
                  }
                }}
                className={cn(
                  'min-w-0 rounded-2xl border px-3 py-2.5 text-left transition-all hover:border-brass/50',
                  active
                    ? 'border-brass bg-brass text-brass-contrast'
                    : 'border-hairline/70 bg-surface/85 text-ivory'
                )}
              >
                <div className="break-words text-xs font-semibold leading-snug">{sit.label}</div>
                <div className={cn('text-[10.5px]', active ? 'text-brass-contrast/80' : 'text-muted')}>
                  {sit.dhikrIds.length} adhkar
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Category Filter Strip */}
      {!selectedSituation && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {DHIKR_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCategory(c.id);
                const first =
                  c.id === 'all'
                    ? ADHKAR_LIBRARY[0]
                    : ['morning', 'evening', 'post_salah', 'sleep'].includes(c.id)
                    ? ADHKAR_LIBRARY.find((d) =>
                        d.routineGroups?.includes(c.id as 'morning' | 'evening' | 'post_salah' | 'sleep')
                      )
                    : ADHKAR_LIBRARY.find((d) => d.category === c.id);
                if (first) setSelectedId(first.id);
              }}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                category === c.id
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Studio Grid — items-start prevents sibling cards stretching unevenly */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.08fr_1fr]">
        {/* Left: Active Dhikr & Brass Tasbih Instrument (sticky on desktop!) */}
        <section className="instrument-card brass-frame flex flex-col justify-between rounded-3xl p-5 sm:p-7 lg:sticky lg:top-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-sacred/40 bg-sacred/12 px-3 py-1 text-[11px] font-medium text-sacred">
                {activeDhikr.benefitsCategory}
              </span>
              {activeDhikr.quranAudio && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() =>
                    audio.playRange({
                      ...activeDhikr.quranAudio!,
                      contextLabel: activeDhikr.transliteration,
                    })
                  }
                >
                  <Play className="h-3 w-3 fill-current" />
                  Recite Audio
                </Button>
              )}
            </div>

            <p className="font-arabic-script selectable mt-6 break-words text-center text-2xl text-ivory sm:text-4xl">
              {activeDhikr.arabic}
            </p>
            <p className="mt-3 text-center text-sm font-medium text-brass">
              {activeDhikr.transliteration}
            </p>
            <p className="selectable mt-2 text-center text-sm leading-relaxed text-muted">
              {activeDhikr.translation}
            </p>
          </div>

          <div className="mt-7">
            <TasbihInstrument
              count={currentCount}
              goal={activeGoal}
              soundEnabled={soundEnabled}
              onToggleSound={() =>
                setSoundEnabled((s) => {
                  const next = !s;
                  try {
                    window.localStorage.setItem('alisha_dhikr_sound_v1', next ? 'on' : 'off');
                  } catch {
                    // ignore
                  }
                  return next;
                })
              }
              onTap={handleTap}
              onDecrement={handleDecrement}
              onReset={handleReset}
            />

            {/* Quick Targets */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {[1, 3, 33, 34, 99, 100, 313].map((g) => (
                <button
                  key={g}
                  onClick={() => applyGoal(g)}
                  className={cn(
                    'rounded-full border px-2.5 py-1 font-mono text-[11px]',
                    activeGoal === g
                      ? 'border-brass bg-brass/18 text-brass'
                      : 'border-hairline text-muted hover:text-ivory'
                  )}
                >
                  {g}
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = parseInt(customGoalInput, 10);
                  if (v > 0) applyGoal(v);
                }}
                className="flex items-center gap-1"
              >
                <input
                  id="dhikr-custom-goal"
                  name="dhikr-custom-goal"
                  type="number"
                  min={1}
                  max={10000}
                  aria-label="Custom daily dhikr goal"
                  value={customGoalInput}
                  onChange={(e) => setCustomGoalInput(e.target.value)}
                  placeholder="Custom"
                  className="h-7 w-20 rounded-full border border-hairline bg-raised px-2.5 font-mono text-[11px] text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
                />
              </form>
            </div>
          </div>
        </section>

        {/* Right: Unfolding Root Armor & Dual-Lens Knowledge Panel (never clipped!) */}
        <section className="flex flex-col gap-4">
          <div className="instrument-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-brass">
              <Shield className="h-3.5 w-3.5" />
              Arabic Root
            </div>
            <div className="mt-2 font-arabic text-2xl text-ivory" dir="rtl">
              {activeDhikr.rootLetters}
            </div>
            <p className="mt-1 text-sm font-medium text-ivory/90">{activeDhikr.rootMeaning}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {activeDhikr.linguisticBreakdown}
            </p>
          </div>

          {activeDhikr.perspectives.map((p, idx) => (
            <div key={idx} className="instrument-card rounded-3xl p-5 sm:p-6">
              <h3 className="font-serif text-xl text-ivory">{p.title}</h3>
              <p className="selectable mt-2 text-sm leading-relaxed text-ivory/90">{p.insight}</p>
              <p className="mt-3 font-mono text-[11px] text-brass">{p.proof}</p>
              {p.gradingNote && (
                <p className="mt-2 rounded-xl border border-hairline/60 bg-raised/45 p-3 text-xs leading-relaxed text-muted">
                  {p.gradingNote}
                </p>
              )}
            </div>
          ))}

          <div className="instrument-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-muted">
              <BookOpen className="h-3.5 w-3.5 text-brass" />
              Presence & Virtue
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ivory/90">{activeDhikr.virtue}</p>
            <p className="mt-3 border-l-2 border-brass/50 pl-3 text-xs leading-relaxed text-muted">
              {activeDhikr.khushuVisualization}
            </p>
            <p className="mt-3 font-mono text-[11px] text-subtle">{activeDhikr.hadithReference}</p>
          </div>
        </section>
      </div>

      {/* Browse All Filtered Adhkar — Prominent Arabic Script + items-start (zero blank stretch!) */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          Collection ({filteredList.length})
        </h2>
        <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredList.map((d) => {
            const c = counts[d.id] || 0;
            const g = goals[d.id] || d.targetDaily;
            const active = d.id === activeDhikr.id;
            return (
              <button
                key={d.id}
                onClick={() => {
                  setSelectedId(d.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="block w-full text-left"
              >
                <CraftSurface
                  className={cn(
                    'rounded-2xl p-4 transition-colors',
                    active && 'border-brass/75 bg-brass/10'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-brass">{d.rootLetters}</span>
                    <span className={cn('rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums', c >= g ? 'border-sacred/45 bg-sacred/14 text-sacred' : 'border-hairline/70 text-muted')}>
                      {c}/{g}
                    </span>
                  </div>

                  {/* Full Arabic Calligraphy — zero truncation */}
                  <p
                    className="font-arabic-script mt-3 break-words text-right text-[22px] leading-[1.9] text-ivory group-hover:text-brass transition-colors"
                    dir="rtl"
                  >
                    {d.arabic}
                  </p>

                  <div className="mt-2 break-words text-xs font-semibold leading-snug text-brass/90">
                    {d.transliteration}
                  </div>
                  <div className="mt-1 break-words text-[11px] leading-snug text-muted">
                    {d.benefitsCategory}
                  </div>

                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-raised">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', c >= g ? 'bg-sacred' : 'bg-brass')}
                      style={{ width: `${Math.min(100, (c / Math.max(1, g)) * 100)}%` }}
                    />
                  </div>
                </CraftSurface>
              </button>
            );
          })}
        </div>
      </section>
      </>
      )}
    </motion.div>
  );
}

export default function DhikrPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-muted">Loading Adhkar…</div>}>
      <DhikrContent />
    </Suspense>
  );
}
