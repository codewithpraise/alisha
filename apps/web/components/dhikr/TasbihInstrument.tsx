'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { hapticTap, playAcousticCue } from '@/lib/native-bridge';
import { cn } from '@/lib/utils';

export function TasbihInstrument({
  count,
  goal,
  soundEnabled,
  onToggleSound,
  onTap,
  onReset,
}: {
  count: number;
  goal: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTap: () => void;
  onReset: () => void;
}) {
  const [rippleKey, setRippleKey] = useState(0);
  const safeGoal = Math.max(1, goal);
  const pct = Math.min(1, count / safeGoal);
  const lap = Math.floor(count / safeGoal);
  const size = 264;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const beadCount = Math.min(33, safeGoal);
  const beads = Array.from({ length: beadCount }, (_, i) => i);

  const handlePress = () => {
    setRippleKey((k) => k + 1);
    hapticTap('light');
    if (soundEnabled) {
      playAcousticCue((count + 1) % safeGoal === 0 ? 'bell' : 'wood');
    }
    onTap();
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-[264px] w-[264px] items-center justify-center">
        {/* Expanding tap ripple */}
        {rippleKey > 0 && (
          <span
            key={rippleKey}
            className="pointer-events-none absolute inset-6 rounded-full border border-brass/70 animate-bead-ripple"
          />
        )}

        {/* Engraved Brass Bead Ring */}
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full -rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={radius + 14}
            fill="none"
            stroke="rgb(var(--border-rgb))"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          {beads.map((i) => {
            const angle = (i / beadCount) * Math.PI * 2;
            const x = cx + Math.cos(angle) * (radius + 14);
            const y = cy + Math.sin(angle) * (radius + 14);
            const active = i / beadCount < (count % safeGoal) / safeGoal || (count > 0 && count % safeGoal === 0);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={i % 11 === 0 ? 3.2 : 2}
                fill={active ? 'rgb(var(--accent-rgb))' : 'rgb(var(--border-rgb))'}
                fillOpacity={active ? 1 : 0.55}
              />
            );
          })}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgb(var(--border-rgb))"
            strokeOpacity="0.45"
            strokeWidth="6"
          />
          <motion.circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={pct >= 1 ? 'rgb(var(--sacred-rgb))' : 'rgb(var(--accent-rgb))'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - pct) }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          />
        </svg>

        {/* Central Tactile Disc — explicit fixed dimensions prevent overflow */}
        <motion.button
          whileTap={{ scale: 0.94 }}
          onClick={handlePress}
          className={cn(
            'relative z-10 flex h-44 w-44 flex-col items-center justify-center rounded-full border bg-surface/95 shadow-instrument transition-colors focus-visible:outline-brass',
            pct >= 1 ? 'border-sacred/60' : 'border-brass/40 hover:border-brass/75'
          )}
          aria-label="Count dhikr"
        >
          <span className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-ivory">
            {count}
          </span>
          <span className="mt-1.5 font-mono text-xs text-muted">
            Goal {safeGoal}
          </span>
          <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.14em] text-brass">
            {lap >= 1 ? `Round ${lap} Complete` : 'Tap to count'}
          </span>
        </motion.button>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={onReset}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-xs font-medium text-muted hover:border-brass/50 hover:text-ivory"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <button
          onClick={onToggleSound}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
            soundEnabled
              ? 'border-brass/50 bg-brass/15 text-brass'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundEnabled ? 'Bead Tone On' : 'Silent'}
        </button>
      </div>
    </div>
  );
}
