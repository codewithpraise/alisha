'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AKHLAQ_TRAITS, REFLECTION_PROMPTS } from '@/lib/adhkar-knowledge';
import { useApp } from '@/lib/app-context';
import {
  loadAkhlaqLogs,
  loadMuhasabah,
  saveAkhlaqLogs,
  saveMuhasabah,
} from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { AkhlaqLogEntry, MuhasabahEntry } from '@/lib/types';

export default function MuhasabahPage() {
  const { mounted, dateKey } = useApp();
  const [tab, setTab] = useState<'tawbah' | 'akhlaq'>('tawbah');

  // Tawbah recovery log
  const [entries, setEntries] = useState<MuhasabahEntry[]>([]);
  const [category, setCategory] = useState('Attention & Time');
  const [trigger, setTrigger] = useState('');
  const [nextStep, setNextStep] = useState('');

  // Akhlaq traits log
  const [selectedTrait, setSelectedTrait] = useState(AKHLAQ_TRAITS[0].id);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [reflection, setReflection] = useState('');
  const [akhlaqLogs, setAkhlaqLogs] = useState<AkhlaqLogEntry[]>([]);

  useEffect(() => {
    if (!mounted) return;
    setEntries(loadMuhasabah());
    setAkhlaqLogs(loadAkhlaqLogs());
  }, [mounted]);

  const submitRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trigger.trim() || !nextStep.trim()) return;
    const item: MuhasabahEntry = {
      id: `muh-${Date.now()}`,
      date: dateKey,
      category,
      trigger: trigger.trim(),
      nextStep: nextStep.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...entries];
    setEntries(next);
    saveMuhasabah(next);
    setTrigger('');
    setNextStep('');
    toast.success('Recorded privately on this device');
  };

  const submitAkhlaq = (e: React.FormEvent) => {
    e.preventDefault();
    const item: AkhlaqLogEntry = {
      id: `akh-${Date.now()}`,
      traitId: selectedTrait,
      date: dateKey,
      rating,
      reflection: reflection.trim(),
    };
    const next = [item, ...akhlaqLogs];
    setAkhlaqLogs(next);
    saveAkhlaqLogs(next);
    setReflection('');
    toast.success('Character reflection saved');
  };

  const activeTraitObj = AKHLAQ_TRAITS.find((t) => t.id === selectedTrait) || AKHLAQ_TRAITS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          Private to this device · Honest accountability without despair
        </p>
        <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
          Muhasabah
        </h1>
      </div>

      {/* Mercy Anchor Verse (39:53) */}
      <section className="instrument-card brass-frame rounded-3xl p-5 sm:p-6">
        <p className="font-arabic-script selectable text-right text-2xl text-ivory sm:text-3xl">
          قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          “Say, O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins.” — Surah Az-Zumar (39:53)
        </p>
      </section>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('tawbah')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium',
            tab === 'tawbah'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Tawbah & Recovery
        </button>
        <button
          onClick={() => setTab('akhlaq')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium',
            tab === 'akhlaq'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Akhlaq Traits ({AKHLAQ_TRAITS.length})
        </button>
      </div>

      {tab === 'tawbah' ? (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <form onSubmit={submitRecovery} className="instrument-card rounded-3xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-ivory">Record a Reset</h2>
            <label className="block text-xs text-muted">
              Area
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory focus:border-brass focus:outline-none"
              >
                <option>Attention & Time</option>
                <option>Salah Delay</option>
                <option>Speech & Anger</option>
                <option>Gaze & Habits</option>
                <option>Anxiety & Trust</option>
              </select>
            </label>
            <label className="block text-xs text-muted">
              What pulled you off balance?
              <input
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder="Fatigue, scrolling late, frustration after a call…"
                className="mt-1.5 h-11 w-full rounded-xl border border-hairline bg-raised px-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </label>
            <label className="block text-xs text-muted">
              One concrete repair step
              <input
                value={nextStep}
                onChange={(e) => setNextStep(e.target.value)}
                placeholder="Pray 2 rak’ahs, make wudu, leave phone outside bedroom…"
                className="mt-1.5 h-11 w-full rounded-xl border border-hairline bg-raised px-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </label>
            <Button type="submit" variant="primary" className="w-full">
              <Check className="h-4 w-4" /> Save Tawbah & Continue
            </Button>
          </form>

          <div className="space-y-4">
            <div className="instrument-card rounded-3xl p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brass">
                Evening Reflection Prompts
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
                {REFLECTION_PROMPTS.slice(0, 4).map((p, i) => (
                  <li key={i} className="border-l border-brass/40 pl-3">
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <div className="instrument-card rounded-3xl p-5">
              <h3 className="font-serif text-xl text-ivory">Recent Resets ({entries.length})</h3>
              {entries.length === 0 ? (
                <p className="mt-3 text-xs text-muted">Your private recovery log starts here.</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {entries.slice(0, 6).map((item) => (
                    <div key={item.id} className="rounded-xl border border-hairline/60 bg-raised/40 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-brass">{item.category} · {item.date}</span>
                        <button
                          onClick={() => {
                            const next = entries.filter((e) => e.id !== item.id);
                            setEntries(next);
                            saveMuhasabah(next);
                          }}
                          className="text-subtle hover:text-danger"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-ivory/90">{item.trigger}</p>
                      <p className="mt-1 text-sacred">Next: {item.nextStep}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <form onSubmit={submitAkhlaq} className="instrument-card rounded-3xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-ivory">Log Character Practice</h2>
            <label className="block text-xs text-muted">
              Trait
              <select
                value={selectedTrait}
                onChange={(e) => setSelectedTrait(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory focus:border-brass focus:outline-none"
              >
                {AKHLAQ_TRAITS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs leading-relaxed text-muted">{activeTraitObj.description}</p>
            <div>
              <div className="mb-2 text-xs text-muted">Today’s honesty check (1–5)</div>
              <div className="flex gap-2">
                {([1, 2, 3, 4, 5] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRating(r)}
                    className={cn(
                      'h-10 w-10 rounded-full border font-mono text-sm',
                      rating === r
                        ? 'border-brass bg-brass text-brass-contrast font-semibold'
                        : 'border-hairline bg-raised text-muted hover:text-ivory'
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <label className="block text-xs text-muted">
              Brief note
              <textarea
                rows={3}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Where did you hold restraint or slip today?"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-raised p-3 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </label>
            <Button type="submit" variant="primary" className="w-full">
              Save Trait Check-In
            </Button>
          </form>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            {AKHLAQ_TRAITS.map((t) => {
              const logs = akhlaqLogs.filter((l) => l.traitId === t.id);
              const avg = logs.length
                ? (logs.reduce((s, l) => s + l.rating, 0) / logs.length).toFixed(1)
                : '—';
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTrait(t.id)}
                  className={cn(
                    'instrument-card rounded-2xl p-4 text-left transition-colors hover:border-brass/50',
                    selectedTrait === t.id && 'border-brass/70 bg-brass/10'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ivory">{t.name}</span>
                    <span className="font-mono text-xs text-brass">
                      {logs.length ? `${avg}/5 (${logs.length})` : 'Not logged'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{t.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
