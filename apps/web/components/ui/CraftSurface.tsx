'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Interactive tactile surface:
 * - On desktop: cursor-following brass light sheen, border illumination & subtle 3D micro-tilt on hover.
 * - On phone: holding a finger on the card replicates the exact same hover light sheen,
 *   luminous border, and subtle elevation without interfering with vertical scroll (touch-action: pan-y).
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
  const [spot, setSpot] = useState<{ x: number; y: number; rx: number; ry: number }>({
    x: 50,
    y: 50,
    rx: 0,
    ry: 0,
  });

  const updatePointer = (clientX: number, clientY: number) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const nx = rect.width ? (x / rect.width) * 2 - 1 : 0;
    const ny = rect.height ? (y / rect.height) * 2 - 1 : 0;
    setSpot({
      x,
      y,
      rx: Math.max(-2.2, Math.min(2.2, -ny * 2.2)),
      ry: Math.max(-2.2, Math.min(2.2, nx * 2.2)),
    });
  };

  return (
    <div
      ref={ref}
      style={{
        touchAction: 'pan-y',
        transform: active
          ? `perspective(1000px) rotateX(${spot.rx}deg) rotateY(${spot.ry}deg) translateY(-1px)`
          : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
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
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!interactive || !active) return;
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerUp={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onPointerLeave={() => setActive(false)}
      className={cn(
        'group relative min-w-0 max-w-full overflow-hidden rounded-3xl border bg-surface/82 backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform',
        active
          ? 'border-brass/65 shadow-[0_14px_40px_-20px_rgb(var(--accent-rgb)/0.38)]'
          : 'border-hairline/65 shadow-none',
        elevated && 'brass-frame shadow-instrument',
        className
      )}
    >
      {/* Dynamic pointer/finger brass illumination spotlight */}
      <div
        aria-hidden="true"
        className="craft-glow-layer pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background: `radial-gradient(340px circle at ${spot.x}px ${spot.y}px, rgb(var(--accent-rgb) / 0.14), transparent 62%)`,
        }}
      />
      {/* Delicate corner highlight line */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-[1px] transition-opacity duration-300"
        style={{
          opacity: active ? 0.9 : 0.15,
          background: 'linear-gradient(90deg, transparent, rgb(var(--accent-rgb) / 0.85), transparent)',
        }}
      />
      <div className="relative z-10 min-w-0">{children}</div>
    </div>
  );
}
