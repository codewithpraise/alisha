'use client';

import { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useApp } from '@/lib/app-context';

export function AstrolabeAmbient() {
  const { salahState } = useApp();
  const { scrollYProgress } = useScroll();
  const slowRotate = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const counterRotate = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const [pointer, setPointer] = useState({ x: 50, y: 18 });

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setPointer({
          x: (e.clientX / window.innerWidth) * 100,
          y: (e.clientY / window.innerHeight) * 100,
        });
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  const isDay = salahState.skyPhase === 'duha' || salahState.skyPhase === 'day';
  const starOpacity = isDay ? 0.08 : 0.42;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Dynamic pointer-reactive warm atmospheric horizon bloom */}
      <div
        className="absolute inset-0 transition-[background] duration-700"
        style={{
          background: `radial-gradient(640px circle at ${pointer.x}% ${pointer.y}%, rgb(var(--accent-rgb) / 0.08), transparent 62%), radial-gradient(ellipse 95% 58% at 50% -12%, rgb(var(--sky-glow-rgb) / var(--sky-glow-alpha)), transparent 68%), radial-gradient(ellipse 70% 45% at 88% 102%, rgb(var(--accent-rgb) / 0.06), transparent 65%)`,
        }}
      />

      {/* Fine drifting celestial starfield coordinates */}
      <svg
        className="absolute inset-0 h-full w-full"
        style={{ opacity: starOpacity, transition: 'opacity 1.2s ease' }}
      >
        {[
          [8, 12, 1.3], [19, 26, 1], [31, 8, 1.5], [44, 19, 1], [57, 11, 1.2],
          [69, 24, 1.4], [82, 9, 1.1], [93, 21, 1.3], [14, 48, 0.9], [77, 42, 1.1],
          [62, 58, 0.9], [28, 66, 1], [86, 68, 1.2], [5, 78, 1], [49, 82, 0.9],
        ].map(([x, y, r], i) => (
          <circle
            key={i}
            cx={`${x}%`}
            cy={`${y}%`}
            r={r}
            fill="rgb(var(--text-rgb))"
            opacity={i % 3 === 0 ? 0.75 : 0.35}
          />
        ))}
      </svg>

      {/* Oversized engraved brass astrolabe rings rotating with scroll */}
      <motion.div
        style={{ rotate: slowRotate }}
        className="absolute -right-[260px] -top-[240px] h-[680px] w-[680px] opacity-[0.14] md:-right-[200px] md:-top-[220px] md:h-[820px] md:w-[820px]"
      >
        <svg viewBox="0 0 800 800" className="h-full w-full">
          <circle cx="400" cy="400" r="380" fill="none" stroke="rgb(var(--accent-rgb))" strokeWidth="0.9" />
          <circle cx="400" cy="400" r="335" fill="none" stroke="rgb(var(--accent-rgb))" strokeWidth="0.6" strokeDasharray="4 10" />
          <circle cx="400" cy="400" r="268" fill="none" stroke="rgb(var(--border-rgb))" strokeWidth="0.8" />
          <circle cx="400" cy="400" r="185" fill="none" stroke="rgb(var(--accent-rgb))" strokeWidth="0.7" />
          <line x1="20" y1="400" x2="780" y2="400" stroke="rgb(var(--accent-rgb))" strokeWidth="0.5" />
          <line x1="400" y1="20" x2="400" y2="780" stroke="rgb(var(--accent-rgb))" strokeWidth="0.5" />
          {Array.from({ length: 36 }, (_, i) => {
            const ang = (i * 10 * Math.PI) / 180;
            const x1 = 400 + Math.cos(ang) * 366;
            const y1 = 400 + Math.sin(ang) * 366;
            const x2 = 400 + Math.cos(ang) * (i % 3 === 0 ? 388 : 378);
            const y2 = 400 + Math.sin(ang) * (i % 3 === 0 ? 388 : 378);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgb(var(--accent-rgb))"
                strokeWidth={i % 3 === 0 ? 1.4 : 0.7}
              />
            );
          })}
          {/* Rub el Hizb centered inside */}
          <rect
            x="290"
            y="290"
            width="220"
            height="220"
            fill="none"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth="0.6"
          />
          <rect
            x="290"
            y="290"
            width="220"
            height="220"
            transform="rotate(45 400 400)"
            fill="none"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth="0.6"
          />
        </svg>
      </motion.div>

      {/* Counter-rotating subtle bottom-left geometric arc */}
      <motion.div
        style={{ rotate: counterRotate }}
        className="absolute -bottom-[280px] -left-[220px] hidden h-[540px] w-[540px] opacity-[0.09] lg:block"
      >
        <svg viewBox="0 0 600 600" className="h-full w-full">
          <circle cx="300" cy="300" r="280" fill="none" stroke="rgb(var(--accent-rgb))" strokeWidth="1" strokeDasharray="2 12" />
          <circle cx="300" cy="300" r="210" fill="none" stroke="rgb(var(--border-rgb))" strokeWidth="0.8" />
          <circle cx="300" cy="300" r="140" fill="none" stroke="rgb(var(--accent-rgb))" strokeWidth="0.7" />
        </svg>
      </motion.div>

      {/* Ultra-fine film / manuscript grain */}
      <div className="manuscript-grain" />
    </div>
  );
}
