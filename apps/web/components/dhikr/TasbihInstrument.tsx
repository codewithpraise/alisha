'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { hapticTap, playAcousticCue, vibratePattern } from '@/lib/native-bridge';
import { cn } from '@/lib/utils';

interface Ripple {
  id: number;
  x: number;
  y: number;
  milestone: boolean;
}

interface FloatingPulse {
  id: number;
  x: number;
  y: number;
  label: string;
  drift: number;
}

export function TasbihInstrument({
  count,
  goal,
  soundEnabled,
  onToggleSound,
  onTap,
  onDecrement,
  onReset,
}: {
  count: number;
  goal: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTap: () => void;
  onDecrement?: () => void;
  onReset: () => void;
}) {
  const safeGoal = Math.max(1, goal);
  const progress = (count % safeGoal === 0 && count > 0) ? 1 : (count % safeGoal) / safeGoal;
  const lap = Math.floor(count / safeGoal);
  const inCycle = count > 0 && count % safeGoal === 0 ? safeGoal : count % safeGoal;
  const beadCount = Math.min(33, safeGoal);
  const filledBeads = Math.round((inCycle / safeGoal) * beadCount);

  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [pulses, setPulses] = useState<FloatingPulse[]>([]);
  const [milestoneFlash, setMilestoneFlash] = useState(false);
  const [glint, setGlint] = useState({ x: 50, y: 25 });
  const idRef = useRef(0);
  const discRef = useRef<HTMLButtonElement>(null);

  const size = 304;
  const cx = size / 2;
  const cy = size / 2;
  const outerRingR = 136;
  const beadR = 121;
  const arcR = 104;
  const circumference = 2 * Math.PI * arcR;
  const vernierRotate = (count % beadCount) * (360 / beadCount);

  const playBeadClick = useCallback((isDivider: boolean, isGoal: boolean) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    if (isGoal) {
      playAcousticCue('bell');
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const t = ctx.currentTime;

      // Woody misbahah bead resonance (higher clear chime on every 11th divider bead)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isDivider ? 'sine' : 'triangle';
      const baseFreq = isDivider ? 680 : 410 + ((count % 5) * 18);
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(isDivider ? 310 : 145, t + 0.065);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isDivider ? 0.14 : 0.11, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (isDivider ? 0.14 : 0.075));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);

      // Subtle crisp click transient
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.014), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isDivider ? 2400 : 1650;
      filter.Q.value = 1.6;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.09, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.014);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t);

      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {
      // ignore blocked audio
    }
  }, [count, soundEnabled]);

  const fireTap = useCallback(
    (clientX?: number, clientY?: number) => {
      const nextCount = count + 1;
      const isGoal = nextCount % safeGoal === 0;
      const isDivider = nextCount % 11 === 0 || nextCount % 33 === 0;

      // Local coordinates relative to button
      let lx = 90;
      let ly = 90;
      if (discRef.current && clientX !== undefined && clientY !== undefined) {
        const rect = discRef.current.getBoundingClientRect();
        lx = clientX - rect.left;
        ly = clientY - rect.top;
        setGlint({ x: (lx / rect.width) * 100, y: (ly / rect.height) * 100 });
      }

      const id = ++idRef.current;
      setRipples((prev) => [...prev.slice(-4), { id, x: lx, y: ly, milestone: isGoal }]);
      setPulses((prev) => [
        ...prev.slice(-5),
        {
          id,
          x: lx,
          y: ly,
          label: isGoal ? 'Complete' : isDivider ? '+1' : '+1',
          drift: ((id % 5) - 2) * 10,
        },
      ]);

      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 1950);
      setTimeout(() => {
        setPulses((prev) => prev.filter((p) => p.id !== id));
      }, 850);

      if (isGoal) {
        setMilestoneFlash(true);
        setTimeout(() => setMilestoneFlash(false), 1200);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          vibratePattern([18, 45, 26]);
        } else {
          hapticTap('medium');
        }
      } else {
        hapticTap(isDivider ? 'medium' : 'light');
      }

      playBeadClick(isDivider, isGoal);
      onTap();
    },
    [count, onTap, playBeadClick, safeGoal]
  );

  // Space / Enter shortcut for effortless eyes-closed counting on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.code === 'Space') {
        e.preventDefault();
        fireTap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fireTap]);

  const isMilestone = milestoneFlash || (count > 0 && count % safeGoal === 0);

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex h-[304px] w-[304px] max-w-full items-center justify-center"
        style={{ perspective: 900 }}
      >
        {/* Serene Breathing Aura Behind the Instrument (Slow 7s Calm Pulse) */}
        <motion.div
          animate={{
            scale: isMilestone ? [1, 1.24, 1] : [0.96, 1.07, 0.96],
            opacity: isMilestone ? 0.62 : [0.18, 0.30, 0.18],
          }}
          transition={
            isMilestone
              ? { duration: 1.15, ease: 'easeOut' }
              : { duration: 7, repeat: Infinity, ease: 'easeInOut' }
          }
          className="pointer-events-none absolute inset-5 rounded-full blur-2xl"
          style={{
            background: isMilestone
              ? 'radial-gradient(circle, rgb(var(--sacred-rgb) / 0.72), transparent 68%)'
              : 'radial-gradient(circle, rgb(var(--accent-rgb) / 0.56), transparent 68%)',
          }}
        />

        {/* Soothing Outer Concentric Water-Halo Waves (triggered gently on every tap) */}
        <AnimatePresence>
          {ripples.slice(-3).map((r) => (
            <React.Fragment key={`outer-${r.id}`}>
              <motion.span
                initial={{ scale: 0.62, opacity: 0.52 }}
                animate={{ scale: 1.22, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.45, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'pointer-events-none absolute inset-4 rounded-full border',
                  r.milestone ? 'border-sacred/70' : 'border-brass/55'
                )}
              />
              <motion.span
                initial={{ scale: 0.66, opacity: 0.32 }}
                animate={{ scale: 1.38, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.9, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'pointer-events-none absolute inset-2 rounded-full border',
                  r.milestone ? 'border-sacred/45' : 'border-brass/35'
                )}
              />
            </React.Fragment>
          ))}
        </AnimatePresence>

        {/* Milestone Double Shockwave Ring */}
        <AnimatePresence>
          {milestoneFlash && (
            <>
              <motion.span
                initial={{ scale: 0.78, opacity: 0.9 }}
                animate={{ scale: 1.24, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-2 rounded-full border-2 border-sacred"
              />
              <motion.span
                initial={{ scale: 0.85, opacity: 0.7 }}
                animate={{ scale: 1.38, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.25, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-2 rounded-full border border-brass"
              />
            </>
          )}
        </AnimatePresence>

        {/* Outer Rotating Brass Astrolabe Vernier Dial */}
        <motion.svg
          viewBox={`0 0 ${size} ${size}`}
          animate={{ rotate: vernierRotate }}
          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle
            cx={cx}
            cy={cy}
            r={outerRingR}
            fill="none"
            stroke="rgb(var(--border-rgb))"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          {Array.from({ length: 60 }, (_, i) => {
            const ang = (i * 6 * Math.PI) / 180;
            const len = i % 5 === 0 ? 7 : 3.5;
            return (
              <line
                key={i}
                x1={cx + Math.cos(ang) * (outerRingR - len)}
                y1={cy + Math.sin(ang) * (outerRingR - len)}
                x2={cx + Math.cos(ang) * outerRingR}
                y2={cy + Math.sin(ang) * outerRingR}
                stroke={i % 15 === 0 ? 'rgb(var(--accent-rgb))' : 'rgb(var(--border-rgb))'}
                strokeOpacity={i % 5 === 0 ? 0.8 : 0.38}
                strokeWidth={i % 15 === 0 ? 1.5 : 0.9}
              />
            );
          })}
        </motion.svg>

        {/* Fixed Engraved Bead Ring + Spring Progress Arc */}
        <svg viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
          {Array.from({ length: beadCount }, (_, i) => {
            const angle = (i / beadCount) * Math.PI * 2;
            const x = cx + Math.cos(angle) * beadR;
            const y = cy + Math.sin(angle) * beadR;
            const isLit = i < filledBeads;
            const isDivider = i > 0 && i % 11 === 0;
            const isCurrent = i === filledBeads - 1 && count > 0;
            return (
              <motion.circle
                key={i}
                cx={x}
                cy={y}
                initial={false}
                animate={{
                  r: isCurrent ? 5.2 : isDivider ? 3.8 : isLit ? 3.1 : 2.1,
                  opacity: isLit ? 1 : 0.35,
                }}
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                fill={
                  isMilestone && isLit
                    ? 'rgb(var(--sacred-rgb))'
                    : isLit
                    ? 'rgb(var(--accent-rgb))'
                    : 'rgb(var(--border-rgb))'
                }
              />
            );
          })}

          <circle
            cx={cx}
            cy={cy}
            r={arcR}
            fill="none"
            stroke="rgb(var(--border-rgb))"
            strokeOpacity="0.4"
            strokeWidth="5.5"
          />
          <motion.circle
            cx={cx}
            cy={cy}
            r={arcR}
            fill="none"
            stroke={isMilestone ? 'rgb(var(--sacred-rgb))' : 'rgb(var(--accent-rgb))'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - progress) }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          />
        </svg>

        {/* Central Tactile Precision Brass Disc (Zero 3D Tilt) */}
        <motion.button
          ref={discRef}
          type="button"
          onClick={(e) => fireTap(e.clientX, e.clientY)}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={cn(
            'relative z-10 flex h-44 w-44 flex-col items-center justify-center overflow-hidden rounded-full border bg-surface/95 shadow-instrument select-none transition-colors focus-visible:outline-brass',
            isMilestone ? 'border-sacred/75' : 'border-brass/50 hover:border-brass/85'
          )}
          aria-label={`Count dhikr. Current count ${count} of ${safeGoal}`}
        >
          {/* Specular metallic rim reflection reacting to tap position */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-80"
            style={{
              background: `radial-gradient(120px circle at ${glint.x}% ${glint.y}%, rgb(var(--accent-rgb) / 0.22), transparent 62%)`,
            }}
          />

          {/* Dual Soothing Touch-Origin Water Ripples */}
          <AnimatePresence>
            {ripples.map((r) => (
              <React.Fragment key={r.id}>
                <motion.span
                  initial={{ scale: 0.12, opacity: 0.72 }}
                  animate={{ scale: 3.4, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px]',
                    r.milestone ? 'border-sacred' : 'border-brass'
                  )}
                  style={{ left: r.x, top: r.y }}
                />
                <motion.span
                  initial={{ scale: 0.08, opacity: 0.42 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border',
                    r.milestone ? 'border-sacred/60' : 'border-brass/60'
                  )}
                  style={{ left: r.x, top: r.y }}
                />
              </React.Fragment>
            ))}
          </AnimatePresence>

          {/* Odometer Rolling Number */}
          <div className="relative z-10 flex h-14 items-center justify-center overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={count}
                initial={{ y: 24, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -22, opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-ivory"
              >
                {count}
              </motion.span>
            </AnimatePresence>
          </div>

          <span className="relative z-10 mt-1 font-mono text-[11px] text-muted">
            Goal {safeGoal} · {Math.round((inCycle / safeGoal) * 100)}%
          </span>
          <span
            className={cn(
              'relative z-10 mt-2 text-[10px] font-semibold uppercase tracking-[0.16em]',
              isMilestone ? 'text-sacred' : 'text-brass'
            )}
          >
            {isMilestone ? `Round ${Math.max(1, lap)} Complete` : 'Tap or Space'}
          </span>
        </motion.button>

        {/* Floating +1 micro-pulses rising above finger */}
        <AnimatePresence>
          {pulses.map((p) => (
            <motion.span
              key={p.id}
              initial={{ opacity: 0.95, y: 0, x: 0, scale: 0.85 }}
              animate={{ opacity: 0, y: -56, x: p.drift, scale: 1.15 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'pointer-events-none absolute left-1/2 top-[34%] z-20 -translate-x-1/2 font-mono text-xs font-semibold',
                p.label === 'Complete' ? 'text-sacred' : 'text-brass'
              )}
            >
              {p.label}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Tactile Instrument Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {onDecrement && count > 0 && (
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              onDecrement();
            }}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-hairline bg-surface px-3 text-xs font-medium text-muted transition-colors hover:border-brass/50 hover:text-ivory"
            aria-label="Undo last count"
          >
            <Minus className="h-3.5 w-3.5" /> Undo
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-xs font-medium text-muted transition-colors hover:border-brass/50 hover:text-ivory"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
            soundEnabled
              ? 'border-brass/50 bg-brass/15 text-brass'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundEnabled ? 'Bead Click On' : 'Silent'}
        </button>
      </div>
    </div>
  );
}
