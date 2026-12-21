'use client';

import { useEffect, useState } from 'react';
import { AlishaArabicWordmark } from './AlishaLogo';

const SESSION_KEY = 'alisha_splash_shown_v1';

/**
 * Ultra-fast, battery-light editorial splash screen.
 * Runs STRICTLY ONCE per fresh app launch (guarded by sessionStorage).
 * Navigating between routes or returning to an already-open tab skips it instantly.
 */
export function SplashScreen() {
  const [stage, setStage] = useState<'idle' | 'show' | 'exit' | 'done'>('idle');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === '1') {
        setStage('done');
        return;
      }
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      setStage('done');
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStage('done');
      return;
    }

    setStage('show');
    const exitTimer = window.setTimeout(() => setStage('exit'), 980);
    const doneTimer = window.setTimeout(() => setStage('done'), 1360);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (stage === 'idle' || stage === 'done') return null;

  return (
    <div
      role="presentation"
      onClick={() => setStage('exit')}
      style={{ backgroundColor: 'rgb(var(--bg-rgb))' }}
      className={`fixed inset-0 z-[1000] flex cursor-pointer flex-col items-center justify-center px-6 text-center transition-opacity duration-[360ms] ease-out ${
        stage === 'exit' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Drawn Rub el Hizb + Astrolabe Crest (Pure CSS SVG stroke draw, 0 JS loops) */}
      <div className="relative flex h-28 w-28 items-center justify-center">
        <svg viewBox="0 0 100 100" fill="none" className="h-full w-full text-brass">
          <circle
            cx="50"
            cy="50"
            r="44"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            className="animate-splash-draw"
          />
          <rect
            x="28"
            y="28"
            width="44"
            height="44"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.4"
            className="animate-splash-draw"
          />
          <rect
            x="28"
            y="28"
            width="44"
            height="44"
            rx="2"
            transform="rotate(45 50 50)"
            stroke="currentColor"
            strokeWidth="1.4"
            className="animate-splash-draw"
          />
          <path
            d="M54 39.5a11 11 0 1 0 0 21 8.8 8.8 0 1 1 0-21Z"
            fill="currentColor"
            opacity="0.92"
          />
        </svg>
      </div>

      {/* Cool Calligraphic Arabic Wordmark + Refined English Serif */}
      <div className="animate-splash-word mt-4 flex flex-col items-center">
        <AlishaArabicWordmark className="text-[clamp(2.8rem,10vw,4rem)]" showRule />
        <span className="mt-3 font-serif text-2xl tracking-[0.14em] text-ivory">
          Alisha
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-subtle">
          Salah · Qur’an · Adhkar
        </span>
      </div>
    </div>
  );
}
