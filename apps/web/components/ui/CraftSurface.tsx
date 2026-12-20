'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Architectural Astrolabe CraftSurface (Zero 3D Tilt):
 * - Flat, museum-grade composure with NO rotateX/rotateY wobble.
 * - Pointer/finger-tracking warm ambient inner glow (replicated on mobile touch-hold).
 * - Razor-thin 1px metallic brass border-beam filament that traces the perimeter toward the cursor.
 * - Engraved L-bracket corner reticles that lock gently inward on hover or touch-hold.
 * - Subtle tactile detent press feedback.
 */
export function CraftSurface({
  children,
  className,
  elevated = false,
  interactive = true,
}: {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
  interactive?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; angle: number }>({
    x: 160,
    y: 80,
    angle: 135,
  });

  const updatePointer = (clientX: number, clientY: number) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90;
    setPos({ x, y, angle });
  };

  return (
    <div
      ref={ref}
      style={{
        touchAction: 'pan-y',
        transform: pressed ? 'scale(0.994)' : 'none',
      }}
      onPointerEnter={(e) => {
        if (!interactive) return;
        if (e.pointerType === 'mouse') {
          setActive(true);
          updatePointer(e.clientX, e.clientY);
        }
      }}
      onPointerDown={(e) => {
        if (!interactive) return;
        setActive(true);
        setPressed(true);
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!interactive || !active) return;
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerUp={() => {
        setPressed(false);
        setActive(false);
      }}
      onPointerCancel={() => {
        setPressed(false);
        setActive(false);
      }}
      onPointerLeave={() => {
        setPressed(false);
        setActive(false);
      }}
      className={cn(
        'group relative min-w-0 max-w-full overflow-hidden rounded-3xl border bg-surface/84 backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-200 ease-out',
        active
          ? 'border-brass/45 shadow-[0_18px_46px_-26px_rgb(var(--accent-rgb)/0.34)]'
          : 'border-hairline/65 shadow-none',
        elevated && 'brass-frame shadow-instrument',
        className
      )}
    >
      {/* 1. Cursor/touch-following perimeter conic brass border beam */}
      <div
        aria-hidden="true"
        className="craft-glow-layer pointer-events-none absolute inset-0 rounded-[inherit] p-[1px] transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background: `conic-gradient(from ${pos.angle}deg at 50% 50%, rgb(var(--accent-rgb) / 0.92) 0deg, rgb(var(--accent-strong-rgb) / 0.55) 26deg, transparent 88deg, transparent 295deg, rgb(var(--accent-rgb) / 0.35) 360deg)`,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />

      {/* 2. Soft inner radial ambient sheen */}
      <div
        aria-hidden="true"
        className="craft-glow-layer pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background: `radial-gradient(340px circle at ${pos.x}px ${pos.y}px, rgb(var(--accent-rgb) / 0.13), transparent 64%)`,
        }}
      />

      {/* 3. Engraved architectural corner reticles (lock gently inward on hover/hold) */}
      <span
        aria-hidden="true"
        className={cn(
          'craft-glow-layer pointer-events-none absolute left-2.5 top-2.5 z-20 h-2.5 w-2.5 border-l border-t border-brass transition-all duration-300 ease-out',
          active ? 'translate-x-0 translate-y-0 opacity-90' : '-translate-x-1 -translate-y-1 opacity-0'
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'craft-glow-layer pointer-events-none absolute right-2.5 top-2.5 z-20 h-2.5 w-2.5 border-r border-t border-brass transition-all duration-300 ease-out',
          active ? 'translate-x-0 translate-y-0 opacity-90' : 'translate-x-1 -translate-y-1 opacity-0'
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'craft-glow-layer pointer-events-none absolute bottom-2.5 left-2.5 z-20 h-2.5 w-2.5 border-b border-l border-brass transition-all duration-300 ease-out',
          active ? 'translate-x-0 translate-y-0 opacity-90' : '-translate-x-1 translate-y-1 opacity-0'
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'craft-glow-layer pointer-events-none absolute bottom-2.5 right-2.5 z-20 h-2.5 w-2.5 border-b border-r border-brass transition-all duration-300 ease-out',
          active ? 'translate-x-0 translate-y-0 opacity-90' : 'translate-x-1 translate-y-1 opacity-0'
        )}
      />

      {/* 4. Subtle top hairline filament */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-[1px] transition-opacity duration-300"
        style={{
          opacity: active ? 0.9 : 0.16,
          background: 'linear-gradient(90deg, transparent, rgb(var(--accent-rgb) / 0.8), transparent)',
        }}
      />

      <div className="relative z-10 min-w-0">{children}</div>
    </div>
  );
}
