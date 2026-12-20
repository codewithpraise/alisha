'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { addSakinahSession } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn } from '@/lib/utils';

const PATTERNS = [
  { id: 'calm', label: 'Quiet 4–4–6', inhale: 4, hold: 4, exhale: 6, note: 'Longer exhale eases nervous tension before Salah or sleep.' },
  { id: 'sleep', label: 'Rest 4–7–8', inhale: 4, hold: 7, exhale: 8, note: 'Slow settling cadence for late nights.' },
  { id: 'box', label: 'Steady 4–4–4–4', inhale: 4, hold: 4, exhale: 4, note: 'Even rhythm before exams or difficult conversations.' },
];

const CHAINS = [
  {
    id: 'acceptance',
    title: 'Moving Toward Calm',
    steps: [
      { word: 'Sabr', ar: 'صبر', mean: 'Holding steady through the first wave without reacting harshly.' },
      { word: 'Tawakkul', ar: 'توكل', mean: 'Doing what lies within your hand, then releasing the outcome to Allah.' },
      { word: 'Rida', ar: 'رضا', mean: 'Making peace with the wisdom hidden inside today’s decree.' },
      { word: 'Sakinah', ar: 'سكينة', mean: 'The quiet groundedness Allah sends into a trusting chest.' },
    ],
  },
  {
    id: 'renewal',
    title: 'Returning After a Slip',
    steps: [
      { word: 'Nadam', ar: 'ندم', mean: 'Honest regret without spiralling into self-hatred.' },
      { word: 'Istighfar', ar: 'استغفار', mean: 'Asking Allah for the shield (mighfar) and fresh trust in His care.' },
      { word: '‘Azm', ar: 'عزم', mean: 'Quiet resolve to guard the next hour cleanly.' },
      { word: 'Rahmah', ar: 'رحمة', mean: 'Remembering His mercy outpaces every shortcoming.' },
    ],
  },
];

export default function SakinahPage() {
  const { dateKey } = useApp();
  const [tab, setTab] = useState<'breath' | 'tadabbur'>('breath');

  const [patternIdx, setPatternIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [secLeft, setSecLeft] = useState(PATTERNS[0].inhale);
  const [cycles, setCycles] = useState(0);

  const [chainIdx, setChainIdx] = useState(0);
  const [unlockedStep, setUnlockedStep] = useState(0);

  const pattern = PATTERNS[patternIdx];
  const chain = CHAINS[chainIdx];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecLeft((s) => {
        if (s > 1) return s - 1;
        if (phase === 'Inhale') {
          setPhase('Hold');
          return pattern.hold;
        }
        if (phase === 'Hold') {
          setPhase('Exhale');
          return pattern.exhale;
        }
        setPhase('Inhale');
        setCycles((c) => c + 1);
        return pattern.inhale;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pattern, phase, running]);

  const resetBreath = () => {
    setRunning(false);
    setPhase('Inhale');
    setSecLeft(pattern.inhale);
    if (cycles >= 2) {
      addSakinahSession({
        id: `sak-${Date.now()}`,
        date: dateKey,
        pattern: pattern.label,
        minutes: Math.max(1, Math.round((cycles * (pattern.inhale + pattern.hold + pattern.exhale)) / 60)),
      });
      toast.success('Sakinah session logged');
    }
    setCycles(0);
  };

  const orbScale = !running ? 0.92 : phase === 'Inhale' ? 1.18 : phase === 'Hold' ? 1.18 : 0.84;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Slow breathing & contemplative reflection"
        title="Sakinah"
        arabicWatermark="السكينة"
      />

      <div className="flex gap-2">
        <button
          onClick={() => setTab('breath')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium',
            tab === 'breath'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Guided Breath
        </button>
        <button
          onClick={() => setTab('tadabbur')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium',
            tab === 'tadabbur'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Tadabbur Flow
        </button>
      </div>

      {tab === 'breath' ? (
        <section className="instrument-card brass-frame flex flex-col items-center rounded-3xl px-6 py-10 text-center">
          <div className="flex flex-wrap justify-center gap-2">
            {PATTERNS.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => {
                  setPatternIdx(idx);
                  setRunning(false);
                  setPhase('Inhale');
                  setSecLeft(p.inhale);
                  setCycles(0);
                }}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs',
                  patternIdx === idx
                    ? 'border-brass bg-brass/20 text-brass font-medium'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <p className="mt-3 max-w-md text-xs text-muted">{pattern.note}</p>

          <div className="relative my-10 flex h-64 w-64 items-center justify-center">
            {/* Geometric Rub el Hizb Sacred Breath Lotus */}
            <motion.div
              animate={{ scale: orbScale, rotate: running ? 90 : 0 }}
              transition={{ duration: phase === 'Inhale' ? pattern.inhale : phase === 'Exhale' ? pattern.exhale : 0.7, ease: 'easeInOut' }}
              className="absolute h-44 w-44 rounded-3xl border border-brass/45 bg-brass/10"
            />
            <motion.div
              animate={{ scale: orbScale, rotate: running ? -45 : 45 }}
              transition={{ duration: phase === 'Inhale' ? pattern.inhale : phase === 'Exhale' ? pattern.exhale : 0.7, ease: 'easeInOut' }}
              className="absolute h-44 w-44 rounded-3xl border border-brass/35 bg-sky-radial"
            />
            <motion.div
              animate={{ scale: orbScale * 0.92 }}
              transition={{ duration: phase === 'Inhale' ? pattern.inhale : phase === 'Exhale' ? pattern.exhale : 0.7, ease: 'easeInOut' }}
              className="relative flex h-36 w-36 flex-col items-center justify-center rounded-full border border-brass/70 bg-surface/95 shadow-instrument"
            >
              <span className="text-[11px] uppercase tracking-[0.18em] text-brass">
                {running ? phase : 'Ready'}
              </span>
              <span className="mt-1 font-mono text-5xl font-semibold tabular-nums text-ivory">
                {secLeft}
              </span>
            </motion.div>
          </div>

          <div className="font-mono text-xs text-muted">Completed cycles: {cycles}</div>

          <div className="mt-6 flex gap-2.5">
            <Button variant="primary" size="lg" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Begin'}
            </Button>
            <Button variant="subtle" size="lg" onClick={resetBreath}>
              <RotateCcw className="h-4 w-4" /> Save & Reset
            </Button>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHAINS.map((c, idx) => (
              <button
                key={c.id}
                onClick={() => {
                  setChainIdx(idx);
                  setUnlockedStep(0);
                }}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-medium',
                  chainIdx === idx ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {c.title}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {chain.steps.map((st, idx) => {
              const done = idx < unlockedStep;
              const current = idx === unlockedStep;
              return (
                <button
                  key={st.word}
                  disabled={idx > unlockedStep}
                  onClick={() => {
                    if (idx === unlockedStep) {
                      const next = idx + 1;
                      setUnlockedStep(next);
                      if (next === chain.steps.length) {
                        addSakinahSession({
                          id: `tad-${Date.now()}`,
                          date: dateKey,
                          pattern: 'Tadabbur',
                          minutes: 2,
                          chainCompleted: chain.title,
                        });
                        toast.success(`Completed reflection: ${chain.title}`);
                      }
                    }
                  }}
                  className={cn(
                    'instrument-card rounded-3xl p-6 text-left transition-all',
                    done && 'border-sacred/50 bg-sacred/10',
                    current && 'border-brass/75 bg-brass/12 hover:-translate-y-0.5',
                    idx > unlockedStep && 'opacity-45'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-brass">Step {idx + 1}</span>
                    {done && <Check className="h-4 w-4 text-sacred" />}
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-serif text-3xl text-ivory">{st.word}</span>
                    <span className="font-arabic text-2xl text-brass">{st.ar}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{st.mean}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </motion.div>
  );
}
