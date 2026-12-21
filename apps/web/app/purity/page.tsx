'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Droplets, Heart, Play, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { getHijriParts } from '@/lib/hijri-calendar';
import {
  deletePurityCycle,
  EMPTY_PURITY,
  endActivePurityCycle,
  loadPurityState,
  loadRoutineChecks,
  savePurityState,
  startPurityCycle,
  toggleRoutineCheck,
} from '@/lib/storage';
import {
  GHUSL_STEPS_HANAFI,
  HANAFI_WOMENS_RULES,
  PERIOD_PAIN_SCIENCE,
  PREGNANCY_POSTPARTUM_GUIDE,
  WOMENS_DUAS,
  type WomensDuaItem,
} from '@/lib/womens-fiqh';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { CraftTabs } from '@/components/ui/CraftTabs';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PurityState } from '@/lib/types';

type TabId = 'tracker' | 'pain_science' | 'pregnancy' | 'duas' | 'guidance' | 'ghusl';

const SITUATION_FILTERS: { id: 'all' | WomensDuaItem['situation']; label: string }[] = [
  { id: 'all', label: 'All Duas' },
  { id: 'pain', label: 'Period Pain & Cramps' },
  { id: 'bleeding_distress', label: 'Comfort & Healing' },
  { id: 'emotional', label: 'Mood, PMS & Fatigue' },
  { id: 'pregnancy_birth', label: 'Pregnancy & Newborn' },
  { id: 'recovery', label: 'After Ghusl' },
];

export default function PurityPage() {
  const { mounted, now, dateKey, settings, refreshAll } = useApp();
  const audio = useQuranAudio();

  const [tab, setTab] = useState<TabId>('tracker');
  const [state, setState] = useState<PurityState>(EMPTY_PURITY);
  const [duaFilter, setDuaFilter] = useState<'all' | WomensDuaItem['situation']>('all');
  const [ghuslChecks, setGhuslChecks] = useState<Record<string, boolean>>({});
  const [startKind, setStartKind] = useState<'hayd' | 'nifas'>('hayd');
  const [startDateInput, setStartDateInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  useEffect(() => {
    if (!mounted) return;
    setStartDateInput(dateKey);
    const sync = () => {
      setState(loadPurityState());
      setGhuslChecks(loadRoutineChecks());
    };
    sync();
    window.addEventListener('alisha:purity-changed', sync);
    return () => window.removeEventListener('alisha:purity-changed', sync);
  }, [mounted, dateKey]);

  const activeCycle = state.cycles.find((c) => !c.endDate) || null;

  // Live elapsed hours & days for active cycle
  const elapsed = useMemo(() => {
    if (!activeCycle) return null;
    const startMs = new Date(`${activeCycle.startDate}T00:00:00`).getTime();
    const diffHours = Math.max(0, (now.getTime() - startMs) / 3_600_000);
    const diffDays = Math.floor(diffHours / 24) + 1;
    const maxDays = activeCycle.kind === 'nifas' ? 40 : 10;
    const overMax = diffDays > maxDays;
    const underMin = activeCycle.kind === 'hayd' && diffHours < 72;
    return { diffHours: Math.round(diffHours), diffDays, maxDays, overMax, underMin };
  }, [activeCycle, now]);

  // Count how many Ramadan dates overlap any recorded cycle -> auto-owed makeup fasts!
  const ramadanDaysExcused = useMemo(() => {
    if (!mounted) return 0;
    const offset = settings.hijriOffsetDays || 0;
    const seen = new Set<string>();
    for (const c of state.cycles) {
      const start = new Date(`${c.startDate}T12:00:00Z`);
      const end = new Date(`${c.endDate || dateKey}T12:00:00Z`);
      let cur = start;
      let guard = 0;
      while (cur.getTime() <= end.getTime() && guard < 60) {
        const k = cur.toISOString().slice(0, 10);
        const hijri = getHijriParts(cur, offset);
        if (hijri.month === 9) seen.add(k);
        cur = new Date(cur.getTime() + 86_400_000);
        guard++;
      }
    }
    return seen.size;
  }, [dateKey, mounted, settings.hijriOffsetDays, state.cycles]);

  const totalQazaFastsOwed = Math.max(
    0,
    ramadanDaysExcused + state.manualQazaFastsOffset - state.qazaFastsCleared
  );

  const filteredDuas = useMemo(() => {
    if (duaFilter === 'all') return WOMENS_DUAS;
    return WOMENS_DUAS.filter((d) => d.situation === duaFilter);
  }, [duaFilter]);

  const copyDua = async (d: WomensDuaItem) => {
    try {
      await navigator.clipboard.writeText(`${d.title}\n\n${d.arabic}\n\n${d.transliteration}\n\n${d.translation}\n— ${d.reference}`);
      toast.success('Copied du’a');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-7"
    >
      <EditorialHeader
        eyebrow="Private on this device · Hanafi Fiqh · Pain Relief Duas"
        title="Purity & Women"
        arabicWatermark="الطهارة"
        rightSlot={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline/70 bg-surface/80 px-3 py-1 text-[11px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-sacred" /> 100% Local & Private
          </span>
        }
      />

      <CraftTabs
        layoutKey="purity-tabs"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'tracker', label: 'Cycle & Auto-Skip' },
          { id: 'pain_science', label: 'Pain Relief Guide' },
          { id: 'pregnancy', label: 'Pregnancy & Nifas' },
          { id: 'duas', label: 'Pain & Care Duas', badge: WOMENS_DUAS.length },
          { id: 'guidance', label: 'Hanafi Rulings' },
          { id: 'ghusl', label: 'Ghusl' },
        ]}
      />

      {/* TAB 1: TRACKER */}
      {tab === 'tracker' && (
        <div className="space-y-6">
          <CraftSurface elevated className="rounded-3xl p-6 sm:p-8">
            {activeCycle ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-sacred/45 bg-sacred/14 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sacred">
                      <Droplets className="h-3.5 w-3.5" />
                      Active · {activeCycle.kind === 'nifas' ? 'Post-Natal (Nifas)' : 'Menstruation (Hayd)'}
                    </div>
                    <h2 className="mt-3 font-serif text-4xl text-ivory">
                      Day {elapsed?.diffDays} of {elapsed?.maxDays} max
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Started {activeCycle.startDate} · All 6 daily prayers are automatically paused with <strong className="text-ivory">zero Qaza owed</strong>.
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => {
                      endActivePurityCycle(dateKey);
                      refreshAll();
                      setTab('ghusl');
                      toast.success('Marked pure — Ghusl checklist ready');
                    }}
                  >
                    <Check className="h-4 w-4" /> End Cycle & Perform Ghusl
                  </Button>
                </div>

                {elapsed?.overMax && (
                  <div className="rounded-2xl border border-warn/50 bg-warn/12 p-4 text-xs leading-relaxed text-warn">
                    <strong>Hanafi notice:</strong> Bleeding has exceeded {elapsed.maxDays} days. In Hanafi fiqh, days beyond your established habit / maximum ({elapsed.maxDays} days) are classified as <em>Istihadah</em> (non-menstrual bleeding) — pray with fresh Wudu per prayer time and consult a qualified female scholar (<em>alimah</em>) or doctor.
                  </div>
                )}
                {elapsed?.underMin && (
                  <div className="rounded-2xl border border-hairline/70 bg-raised/45 p-3.5 text-xs text-muted">
                    Hanafi reminder: Minimum <em>Hayd</em> is 3 full days (72 hours). If bleeding stops before 72 hours, those days are treated as <em>Istihadah</em>.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-3xl text-ivory">Currently in a State of Purity (Tuhr)</h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-muted">
                    Starting a cycle pauses all automatic Salah Qaza warnings across Today & Salah, and logs any overlapping Ramadan days toward your makeup fast count automatically.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3 text-xs text-muted">
                  <label htmlFor="purity-kind">
                    Type
                    <select
                      id="purity-kind"
                      name="purity-kind"
                      value={startKind}
                      onChange={(e) => setStartKind(e.target.value as 'hayd' | 'nifas')}
                      className="mt-1 block h-10 rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                    >
                      <option value="hayd">Period (Hayd)</option>
                      <option value="nifas">Post-Natal (Nifas)</option>
                    </select>
                  </label>
                  <label htmlFor="purity-start-date">
                    Start Date
                    <input
                      id="purity-start-date"
                      name="purity-start-date"
                      type="date"
                      value={startDateInput}
                      onChange={(e) => setStartDateInput(e.target.value)}
                      className="mt-1 block h-10 rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
                    />
                  </label>
                  <label htmlFor="purity-note" className="min-w-[180px] flex-1">
                    Optional Note
                    <input
                      id="purity-note"
                      name="purity-note"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Symptoms, pain level, reminder…"
                      className="mt-1 block h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory placeholder:text-subtle"
                    />
                  </label>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      startPurityCycle(startDateInput || dateKey, startKind, noteInput.trim() || undefined);
                      setNoteInput('');
                      refreshAll();
                      toast.success('Prayer auto-skip active — no Qaza will be logged');
                    }}
                  >
                    <Droplets className="h-4 w-4" /> Start {startKind === 'nifas' ? 'Nifas' : 'Period'}
                  </Button>
                </div>
              </div>
            )}
          </CraftSurface>

          {/* Ramadan Makeup Fast Counter (Auto-Linked!) */}
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="border-t border-brass/40 pt-5 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
                Makeup Fasts Owed (Ramadan)
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-serif text-5xl tabular-nums text-ivory">{totalQazaFastsOwed}</span>
                <span className="text-xs text-muted">
                  ({ramadanDaysExcused} auto-detected from Ramadan cycles · {state.qazaFastsCleared} made up)
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant={totalQazaFastsOwed > 0 ? 'sacred' : 'outline'}
                  size="xs"
                  className={totalQazaFastsOwed <= 0 ? 'disabled:opacity-75 disabled:text-muted' : undefined}
                  disabled={totalQazaFastsOwed <= 0}
                  onClick={() => {
                    savePurityState({ ...state, qazaFastsCleared: state.qazaFastsCleared + 1 });
                    toast.success('Logged 1 makeup fast completed');
                  }}
                >
                  -1 Makeup Fast Kept
                </Button>
                <Button
                  variant="subtle"
                  size="xs"
                  onClick={() => {
                    savePurityState({ ...state, manualQazaFastsOffset: state.manualQazaFastsOffset + 1 });
                  }}
                >
                  +1 Add Past Owed
                </Button>
              </div>
            </div>

            <div className="border-t border-hairline/55 pt-5 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                Quick Comfort
              </div>
              <p className="text-sm text-ivory/90">
                Experiencing cramps, lower-back ache, or emotional heaviness today?
              </p>
              <Button variant="subtle" size="sm" onClick={() => setTab('duas')}>
                <Heart className="h-3.5 w-3.5 text-brass" /> Open Pain & Comfort Duas
              </Button>
            </div>
          </div>

          {/* Cycle History */}
          <section className="space-y-3 border-t border-hairline/50 pt-6">
            <h3 className="font-serif text-2xl text-ivory">Recorded History ({state.cycles.length})</h3>
            {state.cycles.length === 0 ? (
              <p className="text-sm text-muted">No cycles recorded yet. Everything stays strictly on this device.</p>
            ) : (
              <div className="divide-y divide-hairline/45">
                {state.cycles.map((c) => {
                  const s = new Date(`${c.startDate}T12:00:00Z`).getTime();
                  const e = new Date(`${c.endDate || dateKey}T12:00:00Z`).getTime();
                  const days = Math.max(1, Math.round((e - s) / 86_400_000) + 1);
                  return (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                      <div>
                        <div className="font-medium text-ivory">
                          {c.kind === 'nifas' ? 'Nifas' : 'Hayd'} ·{' '}
                          <span className="font-mono text-brass">
                            {c.startDate} → {c.endDate || 'Active'}
                          </span>
                          <span className="ml-2 text-xs text-muted">({days} day{days === 1 ? '' : 's'})</span>
                        </div>
                        {c.note && <div className="mt-0.5 text-xs text-muted">{c.note}</div>}
                      </div>
                      <button
                        onClick={() => {
                          if (confirm('Delete this cycle record?')) {
                            deletePurityCycle(c.id);
                            refreshAll();
                          }
                        }}
                        className="rounded-full p-1.5 text-muted hover:bg-raised hover:text-danger"
                        aria-label="Delete cycle"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: EVIDENCE-BASED PERIOD PAIN RELIEF */}
      {tab === 'pain_science' && (
        <div className="space-y-5">
          <div className="border-l-2 border-brass/70 pl-4 text-sm leading-relaxed text-muted">
            Fact-checked summary of <strong className="text-ivory">ACOG, NHS &amp; Cochrane</strong> clinical guidelines for primary period cramps (<em>dysmenorrhea</em>). Severe pain is real, physiological, and treatable — pair practical medical care with du’a and rest.
          </div>

          <div className="grid items-start gap-4 md:grid-cols-2">
            {PERIOD_PAIN_SCIENCE.map((card) => (
              <CraftSurface key={card.id} className="space-y-3 rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
                      card.tier === 'Medical Safety'
                        ? 'border-danger/45 bg-danger/12 text-danger'
                        : card.tier === 'First-Line Clinical'
                        ? 'border-sacred/45 bg-sacred/12 text-sacred'
                        : 'border-brass/40 bg-brass/12 text-brass'
                    )}
                  >
                    {card.tier}
                  </span>
                  <span className="text-[10.5px] text-subtle">{card.source}</span>
                </div>
                <h3 className="font-serif text-2xl leading-snug text-ivory">{card.title}</h3>
                <p className="text-xs leading-relaxed text-muted">
                  <strong className="text-ivory/90">Why it works: </strong>
                  {card.mechanism}
                </p>
                <p className="border-t border-hairline/40 pt-3 text-sm leading-relaxed text-ivory/90">
                  {card.howTo}
                </p>
              </CraftSurface>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline/60 bg-raised/35 px-4 py-3 text-xs text-muted">
            <span>Educational wellness summary — always confirm medication dosing &amp; contraindications with a pharmacist or doctor.</span>
            <Button variant="subtle" size="xs" onClick={() => { setTab('duas'); setDuaFilter('pain'); }}>
              Open Pain Duas →
            </Button>
          </div>
        </div>
      )}

      {/* TAB: PREGNANCY & POSTPARTUM */}
      {tab === 'pregnancy' && (
        <div className="space-y-5">
          <div className="border-l-2 border-sacred/70 pl-4 text-sm leading-relaxed text-muted">
            Practical <strong className="text-ivory">Hanafi Fiqh + NHS/ACOG safety guidance</strong> covering fasting while pregnant or breastfeeding, praying comfortably, postpartum <em>Nifas</em>, and welcoming a newborn.
          </div>

          <div className="divide-y divide-hairline/50 border-y border-hairline/50">
            {PREGNANCY_POSTPARTUM_GUIDE.map((item, idx) => (
              <section key={item.heading} className="space-y-2 py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl text-ivory">
                    <span className="mr-3 font-mono text-xs text-brass">0{idx + 1}</span>
                    {item.heading}
                  </h3>
                  <span className="font-mono text-[10.5px] text-subtle">{item.source}</span>
                </div>
                <p className="max-w-3xl text-sm leading-relaxed text-ivory/88">{item.body}</p>
              </section>
            ))}
          </div>

          <Button variant="primary" size="sm" onClick={() => { setTab('duas'); setDuaFilter('pregnancy_birth'); }}>
            <Heart className="h-3.5 w-3.5" /> Open Pregnancy &amp; Newborn Duas →
          </Button>
        </div>
      )}

      {/* TAB 2: PAIN RELIEF, PMS, PREGNANCY & COMFORT DUAS */}
      {tab === 'duas' && (
        <div className="space-y-5">
          <div className="no-scrollbar flex flex-wrap gap-1.5">
            {SITUATION_FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setDuaFilter(f.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  duaFilter === f.id
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline bg-surface/75 text-muted hover:text-ivory'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            {filteredDuas.map((d) => (
              <CraftSurface key={d.id} className="rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-brass">
                      {d.reference}
                    </span>
                    <h3 className="mt-1 font-serif text-2xl leading-snug text-ivory">{d.title}</h3>
                  </div>
                  <button
                    onClick={() => copyDua(d)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                    aria-label="Copy du’a"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="font-arabic-script selectable text-right text-2xl leading-relaxed text-ivory sm:text-[26px]">
                  {d.arabic}
                </p>
                <p className="text-xs italic leading-relaxed text-brass/90">{d.transliteration}</p>
                <p className="selectable text-sm leading-relaxed text-ivory/92">{d.translation}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/45 pt-3">
                  <p className="max-w-lg text-xs leading-relaxed text-muted">{d.howTo}</p>
                  {d.audioSurah && d.audioStart && d.audioEnd && (
                    <Button
                      variant="primary"
                      size="xs"
                      onClick={() =>
                        audio.playRange({
                          surah: d.audioSurah!,
                          startAyah: d.audioStart!,
                          endAyah: d.audioEnd!,
                          contextLabel: d.title,
                        })
                      }
                    >
                      <Play className="h-3 w-3 fill-current" /> Listen
                    </Button>
                  )}
                </div>
              </CraftSurface>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: AUTHENTIC GUIDANCE */}
      {tab === 'guidance' && (
        <div className="space-y-6">
          <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-2">
            {HANAFI_WOMENS_RULES.map((rule, i) => (
              <div key={rule.title} className="border-t border-hairline/55 pt-4">
                <span className="font-mono text-[11px] text-brass">0{i + 1}</span>
                <h3 className="mt-1 font-serif text-2xl text-ivory">{rule.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{rule.detail}</p>
              </div>
            ))}
          </div>
          <p className="rounded-2xl border border-hairline/60 bg-raised/35 p-4 text-xs leading-relaxed text-muted">
            Note: This summary covers standard Hanafi rulings for everyday guidance. For irregular cycles, spotting, prolonged bleeding (<em>istihadah</em>), or postpartum calculations, please consult a qualified female scholar (<em>alimah</em>) or local mufti — and consult a doctor for severe pain, fainting, or unusually heavy bleeding.
          </p>
        </div>
      )}

      {/* TAB 4: HANAFI GHUSL CHECKLIST */}
      {tab === 'ghusl' && (
        <div className="space-y-4">
          <p className="max-w-2xl text-sm text-muted">
            Once bleeding stops cleanly, complete the three obligatory (<em>Fard</em>) acts below alongside the Sunnah sequence before resuming Salah.
          </p>
          <div className="divide-y divide-hairline/50 border-y border-hairline/50">
            {GHUSL_STEPS_HANAFI.map((step) => {
              const done = Boolean(ghuslChecks[step.id]);
              return (
                <button
                  key={step.id}
                  onClick={() => setGhuslChecks(toggleRoutineCheck(step.id))}
                  className="flex w-full items-start gap-3.5 py-4 text-left transition-colors hover:bg-brass/[0.03]"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                      done ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                    )}
                  >
                    {done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className={cn('text-sm leading-relaxed', done ? 'line-through text-muted' : 'text-ivory')}>
                      {step.label}
                    </span>
                    {step.fard && (
                      <span className="ml-2 rounded-full border border-brass/45 bg-brass/12 px-2 py-0.5 font-mono text-[9.5px] uppercase text-brass">
                        Obligatory
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
