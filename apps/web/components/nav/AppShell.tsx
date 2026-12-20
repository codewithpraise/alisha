'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  Compass,
  HandHeart,
  HeartHandshake,
  ListChecks,
  MoonStar,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Scale,
  ScrollText,
  Search,
  Settings,
  Sun,
  TrendingUp,
  Wind,
} from 'lucide-react';
import Lenis from 'lenis';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { cn, formatCountdown } from '@/lib/utils';
import { AlishaLogo } from '@/components/ui/AlishaLogo';
import { AstrolabeAmbient } from '@/components/ui/AstrolabeAmbient';

const PRIMARY_NAV = [
  { href: '/', label: 'Today', icon: Sun },
  { href: '/salah', label: 'Salah', icon: Compass },
  { href: '/quran', label: 'Qur’an', icon: BookOpen },
  { href: '/dhikr', label: 'Adhkar', icon: HandHeart },
  { href: '/tasks', label: 'Tasks', icon: ListChecks },
];

const SECONDARY_NAV = [
  { href: '/duas', label: 'Duas', icon: ScrollText },
  { href: '/hadith', label: 'Hadith', icon: Scale },
  { href: '/names', label: '99 Names', icon: MoonStar },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/muhasabah', label: 'Muhasabah', icon: HeartHandshake },
  { href: '/sakinah', label: 'Sakinah', icon: Wind },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
];

function isActivePath(pathname: string, href: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const target = href.replace(/\/+$/, '') || '/';
  if (target === '/') return clean === '/';
  return clean === target || clean.startsWith(`${target}/`);
}

type SidebarMode = 'expanded' | 'collapsed';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const { mounted, salahState, pendingQazaCount, setSearchOpen } = useApp();
  const audio = useQuranAudio();
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('expanded');
  const lenisRef = useRef<Lenis | null>(null);

  // Always start every new page from the very top (both native window & Lenis)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    lenisRef.current?.scrollTo(0, { immediate: true });
  }, [pathname]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('alisha_sidebar_mode');
      if (saved === 'collapsed' || saved === 'expanded') setSidebarMode(saved);
    } catch {
      // ignore
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarMode((prev) => {
          const next = prev === 'expanded' ? 'collapsed' : 'expanded';
          try { window.localStorage.setItem('alisha_sidebar_mode', next); } catch {}
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--sidebar-w',
      sidebarMode === 'expanded' ? '248px' : '74px'
    );
  }, [sidebarMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const lenis = new Lenis({
      duration: 0.9,
      smoothWheel: true,
      prevent: (node) =>
        Boolean(
          node.closest('[data-lenis-prevent]') ||
          node.closest('[role="dialog"]') ||
          node.closest('[data-vaul-drawer]')
        ),
    });
    lenisRef.current = lenis;
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const toggleSidebar = () => {
    setSidebarMode((prev) => {
      const next = prev === 'expanded' ? 'collapsed' : 'expanded';
      try { window.localStorage.setItem('alisha_sidebar_mode', next); } catch {}
      return next;
    });
  };

  const collapsed = sidebarMode === 'collapsed';

  const pillColor =
    salahState.severity === 'forbidden'
      ? 'border-danger/60 bg-danger/15 text-danger'
      : salahState.severity === 'makruh' || salahState.severity === 'warning'
      ? 'border-warn/60 bg-warn/15 text-warn'
      : salahState.severity === 'preferred'
      ? 'border-sacred/50 bg-sacred/15 text-sacred'
      : 'border-brass/45 bg-brass/12 text-brass';

  return (
    <div className="relative min-h-[100dvh] w-full max-w-full overflow-x-clip">
      <AstrolabeAmbient />

      {/* DESKTOP: ALWAYS-PINNED FIXED COLLAPSIBLE SIDEBAR */}
      <motion.aside
        animate={{ width: collapsed ? 74 : 248 }}
        transition={{ type: 'spring', stiffness: 360, damping: 36 }}
        className="fixed bottom-0 left-0 top-0 z-40 hidden flex-col border-r border-hairline/55 bg-deep/85 px-2.5 py-5 backdrop-blur-2xl md:flex"
      >
        <div className={cn('mb-5 flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between px-1.5')}>
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 text-ivory transition-opacity hover:opacity-90"
            title="Alisha"
          >
            <AlishaLogo className="h-7 w-7 shrink-0 text-brass" />
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="min-w-0 overflow-hidden whitespace-nowrap"
                >
                  <div className="font-serif text-[26px] leading-none tracking-tight text-ivory">
                    Alisha
                  </div>
                  <div className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-muted">
                    {mounted ? salahState.skyPhase : 'night'} sky
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          <button
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar (⌘B)' : 'Close sidebar (⌘B)'}
            aria-label={collapsed ? 'Expand sidebar' : 'Close sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-hairline/70 bg-surface/75 text-muted transition-colors hover:border-brass/60 hover:text-brass"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <Link
          href="/salah"
          title={mounted ? `${salahState.headline} — ${formatCountdown(salahState.remainingSeconds)}` : 'Salah'}
          className={cn(
            'mb-5 flex items-center rounded-2xl border transition-colors hover:bg-raised/60',
            collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5',
            pillColor
          )}
        >
          {collapsed ? (
            <Compass className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <div className="min-w-0 pr-2">
                <div className="truncate text-xs font-semibold">{mounted ? salahState.shortBadge : 'Salah'}</div>
                <div className="mt-0.5 font-mono text-[11px] tabular-nums opacity-90">
                  {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
                </div>
              </div>
              {pendingQazaCount > 0 && (
                <span className="shrink-0 rounded-full bg-danger px-2 py-0.5 font-mono text-[10px] font-semibold text-danger-contrast">
                  {pendingQazaCount}Q
                </span>
              )}
            </>
          )}
        </Link>

        <nav
          data-lenis-prevent
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5"
          aria-label="Main navigation"
        >
          <div>
            {!collapsed && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
                Daily
              </div>
            )}
            <div className="space-y-1">
              {PRIMARY_NAV.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={cn(
                      'relative flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors',
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                      active ? 'text-ivory' : 'text-muted hover:bg-raised/50 hover:text-ivory'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-active"
                        className="absolute inset-0 rounded-xl border border-brass/35 bg-brass/14"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon className={cn('relative z-10 h-4 w-4 shrink-0', active && 'text-brass')} />
                    {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            {!collapsed && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
                Library & Reflection
              </div>
            )}
            <div className="space-y-1">
              {SECONDARY_NAV.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={cn(
                      'relative flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors',
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                      active ? 'text-ivory' : 'text-muted hover:bg-raised/50 hover:text-ivory'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-active"
                        className="absolute inset-0 rounded-xl border border-brass/35 bg-brass/14"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon className={cn('relative z-10 h-4 w-4 shrink-0', active && 'text-brass')} />
                    {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="mt-4 space-y-1.5 border-t border-hairline/55 pt-3">
          <button
            onClick={() => setSearchOpen(true)}
            title="Search (⌘K)"
            className={cn(
              'flex w-full items-center rounded-xl py-2 text-xs text-muted transition-colors hover:bg-raised/60 hover:text-ivory',
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Search className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Search</span>}
            </span>
            {!collapsed && (
              <kbd className="rounded border border-hairline/80 bg-surface px-1.5 py-0.5 font-mono text-[10px] text-subtle">
                ⌘K
              </kbd>
            )}
          </button>

          <Link
            href="/settings"
            title="Settings"
            className={cn(
              'flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3',
              isActivePath(pathname, '/settings')
                ? 'border border-brass/35 bg-brass/14 text-brass'
                : 'text-muted hover:bg-raised/60 hover:text-ivory'
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">Settings</span>}
          </Link>
        </div>
      </motion.aside>

      {/* MAIN COLUMN — cleanly offset from fixed desktop sidebar */}
      <div
        className="relative z-10 flex min-h-[100dvh] w-full min-w-0 max-w-full flex-col transition-[padding-left] duration-300 md:pl-[var(--sidebar-w,248px)]"
      >
        {/* DEDICATED MOBILE MASTHEAD (Zero horizontal scroll, crisp equal-width 5-slot secondary rail) */}
        <header className="sticky top-0 z-30 w-full border-b border-hairline/50 bg-deep/90 backdrop-blur-2xl md:hidden">
          <div className="pt-safe flex items-center justify-between gap-2 px-3 pb-2">
            <Link href="/" className="flex shrink-0 items-center gap-1.5 text-ivory">
              <AlishaLogo className="h-5 w-5 text-brass" />
              <span className="font-serif text-[21px] leading-none tracking-tight">Alisha</span>
            </Link>

            <Link
              href="/salah"
              className={cn(
                'flex min-w-0 max-w-[152px] items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
                pillColor
              )}
            >
              <span className="truncate">{mounted ? salahState.shortBadge : 'Salah'}</span>
              <span className="shrink-0 font-mono tabular-nums">
                {mounted ? formatCountdown(salahState.remainingSeconds) : '--:--'}
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-1">
              {audio.isOpen && (
                <button
                  onClick={() => audio.togglePlay()}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-brass/45 bg-brass/15 text-brass"
                  aria-label={audio.isPlaying ? 'Pause recitation' : 'Play recitation'}
                >
                  {audio.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline/75 bg-surface/85 text-ivory"
                aria-label="Search"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/settings"
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border',
                  isActivePath(pathname, '/settings')
                    ? 'border-brass bg-brass text-brass-contrast'
                    : 'border-hairline/75 bg-surface/85 text-ivory'
                )}
                aria-label="Settings"
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Balanced 4×2 secondary route grid — ZERO horizontal clipping or hidden routes on 360px phones */}
          <div className="grid grid-cols-4 gap-1 px-2 pb-2">
            {SECONDARY_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex min-w-0 items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[10px] font-medium transition-colors',
                    active
                      ? 'border-brass bg-brass text-brass-contrast font-semibold'
                      : 'border-hairline/55 bg-surface/65 text-muted'
                  )}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/settings"
              className={cn(
                'flex min-w-0 items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[10px] font-medium transition-colors',
                isActivePath(pathname, '/settings')
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline/55 bg-surface/65 text-muted'
              )}
            >
              <Settings className="h-3 w-3 shrink-0" />
              <span className="truncate">Settings</span>
            </Link>
          </div>
        </header>

        {/* Fluid Canvas */}
        <main
          className={cn(
            'mx-auto w-full min-w-0 max-w-6xl flex-1 px-3.5 pt-4 sm:px-6 lg:px-10 md:pt-8 transition-[max-width] duration-300',
            collapsed && 'max-w-[1440px]',
            audio.isOpen ? 'pb-48 md:pb-32' : 'pb-28 md:pb-14'
          )}
        >
          {children}
        </main>
      </div>

      {/* DEDICATED MOBILE FLOATING ISLAND DOCK */}
      <nav
        aria-label="Primary mobile navigation"
        className="pb-safe fixed inset-x-3 bottom-2 z-30 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 rounded-[26px] border border-hairline/80 bg-deep/92 px-1.5 py-1.5 shadow-dock backdrop-blur-2xl">
          {PRIMARY_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-medium transition-colors',
                  active ? 'text-brass-contrast' : 'text-muted'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-island-active"
                    className="absolute inset-0 rounded-2xl bg-brass"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
                <span className="relative z-10 max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
