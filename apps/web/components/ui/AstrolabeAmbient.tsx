'use client';

import { useEffect, useRef } from 'react';

/**
 * Featherweight live HTML5 Canvas Celestial Astrolabe:
 * - Rotating engraved antique-brass celestial rings & meridian ticks.
 * - Multi-depth warm starfield dust responding subtly to pointer & scroll drift.
 * - Reads live CSS custom properties (--accent-rgb, --sky-glow-rgb) so it blends
 *   into all 6 solar sky phases and Daylight Parchment automatically.
 * - Capped at ~30fps, pauses when tab hidden, and respects prefers-reduced-motion.
 */
export function AstrolabeAmbient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchOrSmall = () =>
      window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
    const isMotionSubtle = () =>
      reduced ||
      document.documentElement.getAttribute('data-motion') === 'subtle' ||
      isTouchOrSmall();
    let staticMode = isMotionSubtle();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Deterministic gentle star dust particles (zero randomness flicker on redraw)
    const starCount = width < 768 ? 28 : 54;
    const stars = Array.from({ length: starCount }, (_, i) => ({
      x: ((i * 73.137) % 100) / 100,
      y: ((i * 41.913) % 100) / 100,
      r: 0.6 + (i % 4) * 0.42,
      depth: 0.25 + (i % 5) * 0.16,
      phase: i * 1.31,
    }));

    let pointerX = 0.5;
    let pointerY = 0.25;
    let smoothX = 0.5;
    let smoothY = 0.25;
    let scrollY = window.scrollY || 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerX = e.clientX / Math.max(1, width);
      pointerY = e.clientY / Math.max(1, height);
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let accentRgb = '214, 172, 92';
    let glowRgb = '110, 128, 184';
    let isLight = false;
    let colorTick = 0;

    const readPalette = () => {
      const cs = getComputedStyle(document.documentElement);
      const a = cs.getPropertyValue('--accent-rgb').trim().replace(/\s+/g, ', ');
      const g = cs.getPropertyValue('--sky-glow-rgb').trim().replace(/\s+/g, ', ');
      if (a) accentRgb = a;
      if (g) glowRgb = g;
      const themeAttr = document.documentElement.getAttribute('data-theme');
      isLight = themeAttr === 'parchment' || themeAttr === 'blush';
    };
    readPalette();

    let rafId = 0;
    let lastDraw = 0;
    let startTime = performance.now();

    const draw = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      if (!staticMode && now - lastDraw < 85) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;

      if (staticMode || colorTick++ % 30 === 0) readPalette();

      const t = staticMode ? 0 : (now - startTime) * 0.001;
      smoothX += (pointerX - smoothX) * 0.04;
      smoothY += (pointerY - smoothY) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // Soft zenith atmospheric glow shifting gently with pointer
      const gx = width * (0.5 + (smoothX - 0.5) * 0.14);
      const gy = -height * 0.08 + smoothY * 60;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.72);
      grad.addColorStop(0, `rgba(${glowRgb}, ${isLight ? 0.16 : 0.22})`);
      grad.addColorStop(0.55, `rgba(${accentRgb}, ${isLight ? 0.04 : 0.045})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Rotating engraved astrolabe celestial rings anchored near upper-right zenith
      const cx = width * (width < 768 ? 0.85 : 0.78) + (smoothX - 0.5) * -18;
      const cy = height * 0.14 - Math.min(scrollY * 0.08, 120) + (smoothY - 0.5) * -14;
      const baseR = Math.min(width, height) * (width < 768 ? 0.42 : 0.34);

      ctx.save();
      ctx.translate(cx, cy);

      // Outer graduated ring
      ctx.save();
      ctx.rotate(t * 0.018);
      ctx.strokeStyle = `rgba(${accentRgb}, ${isLight ? 0.14 : 0.11})`;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 36; i++) {
        const ang = (i * Math.PI * 2) / 36;
        const len = i % 3 === 0 ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (baseR - len), Math.sin(ang) * (baseR - len));
        ctx.lineTo(Math.cos(ang) * baseR, Math.sin(ang) * baseR);
        ctx.stroke();
      }
      ctx.restore();

      // Inner counter-rotating dashed orbital ring
      ctx.save();
      ctx.rotate(-t * 0.012);
      ctx.setLineDash([4, 10]);
      ctx.strokeStyle = `rgba(${accentRgb}, ${isLight ? 0.12 : 0.085})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Two delicate orthogonal meridian crosshairs
      ctx.beginPath();
      ctx.moveTo(-baseR * 1.15, 0);
      ctx.lineTo(baseR * 1.15, 0);
      ctx.moveTo(0, -baseR * 1.15);
      ctx.lineTo(0, baseR * 1.15);
      ctx.strokeStyle = `rgba(${accentRgb}, ${isLight ? 0.06 : 0.04})`;
      ctx.stroke();
      ctx.restore();

      // Innermost hairline 8-point Rub el Hizb geometric whisper
      ctx.save();
      ctx.rotate(t * 0.008);
      ctx.strokeStyle = `rgba(${accentRgb}, ${isLight ? 0.11 : 0.075})`;
      ctx.lineWidth = 0.7;
      const sq = baseR * 0.32;
      ctx.strokeRect(-sq, -sq, sq * 2, sq * 2);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-sq, -sq, sq * 2, sq * 2);
      ctx.restore();

      ctx.restore();

      // Subtle floating starlight dust particles (only dark themes)
      if (!isLight) {
        for (const s of stars) {
          const twinkle = reduced ? 0.45 : 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.85 + s.phase));
          const sx = (s.x * width + (smoothX - 0.5) * -24 * s.depth + width) % width;
          const sy = (s.y * height - scrollY * 0.06 * s.depth + height * 4) % height;
          ctx.fillStyle = `rgba(${accentRgb}, ${twinkle * 0.48})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Zero idle battery waste on mobile/touch, reduced motion, or hidden tabs
      if (!staticMode && !document.hidden) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const redrawOnce = () => {
      staticMode = isMotionSubtle();
      readPalette();
      draw(performance.now());
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!staticMode && !rafId) {
        lastDraw = 0;
        rafId = requestAnimationFrame(draw);
      }
    };
    const mo = new MutationObserver(() => {
      if (isMotionSubtle() || !rafId) redrawOnce();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-sky', 'data-accent', 'data-motion'],
    });
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(draw);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      mo.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="manuscript-grain" />
      {/* Subtle architectural vignette framing */}
      <div
        className="fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.22) 100%)',
        }}
      />
    </div>
  );
}
