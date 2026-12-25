'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Droplets,
  HandHeart,
  HeartHandshake,
  Landmark,
  Layers,
  ListChecks,
  Mic,
  MoonStar,
  PanelLeft,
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
  X,
} from 'lucide-react';
import Lenis from 'lenis';
import { useApp } from '@/lib/app-context';
import { useI18n, type I18nKey } from '@/lib/i18n';
import { SALAH_KIND_UR, SKY_PHASE_UR } from '@/lib/urdu-ui-map';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { cn, formatCountdown } from '@/lib/utils';
import { AlishaArabicWordmark, AlishaLogo } from '@/components/ui/AlishaLogo';
import { AstrolabeAmbient } from '@/components/ui/AstrolabeAmbient';

interface NavEntry {
  href: string;
  label: string;
  labelKey: I18nKey;
  ar?: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Desktop primary group
const DESKTOP_PRIMARY: NavEntry[] = [
  { href: '/', label: 'Today', labelKey: 'today', ar: 'اليوم', icon: Sun },
  { href: '/salah', label: 'Salah', labelKey: 'salah', ar: 'الصلاة', icon: Compass },
  { href: '/quran', label: 'Qur’an', labelKey: 'quran', ar: 'القرآن', icon: BookOpen },
  { href: '/dhikr', label: 'Adhkar', labelKey: 'adhkar', ar: 'الأذكار', icon: HandHeart },
  { href: '/tasks', label: 'Tasks', labelKey: 'tasks', ar: 'العمل', icon: ListChecks },
];

const DESKTOP_LIBRARY: NavEntry[] = [
  { href: '/duas', label: 'Duas', labelKey: 'duas', ar: 'الأدعية', icon: ScrollText },
  { href: '/hadith', label: 'Hadith', labelKey: 'hadith', ar: 'الحديث', icon: Scale },
  { href: '/masail', label: 'Masail of Deen', labelKey: 'masail', ar: 'المسائل', icon: Scale },
  { href: '/qiraat', label: 'Qira’at & Talaffuz', labelKey: 'qiraat', ar: 'القراءات', icon: Mic },
  { href: '/names', label: '99 Names', labelKey: 'names', ar: 'الأسماء', icon: MoonStar },
  { href: '/calendar', label: 'Calendar & Fasts', labelKey: 'calendar', ar: 'التقويم', icon: CalendarDays },
  { href: '/topics', label: 'Deen & Life', labelKey: 'topics', ar: 'الحياة', icon: Layers },
  { href: '/knowledge', label: 'History & Deen', labelKey: 'knowledge', ar: 'التاريخ', icon: Landmark },
  { href: '/purity', label: 'Purity & Women', labelKey: 'purity', ar: 'الطهارة', icon: Droplets },
  { href: '/muhasabah', label: 'Muhasabah', labelKey: 'muhasabah', ar: 'المحاسبة', icon: HeartHandshake },
  { href: '/sakinah', label: 'Sakinah', labelKey: 'sakinah', ar: 'السكينة', icon: Wind },
  { href: '/progress', label: 'Progress', labelKey: 'progress', ar: 'الاستقامة', icon: TrendingUp },
];

// Mobile bottom floating island dock — Settings moved RIGHT HERE as requested!
const MOBILE_BOTTOM_NAV: NavEntry[] = [
  { href: '/', label: 'Today', labelKey: 'today', icon: Sun },
  { href: '/salah', label: 'Salah', labelKey: 'salah', icon: Compass },
  { href: '/quran', label: 'Qur’an', labelKey: 'quran', icon: BookOpen },
  { href: '/dhikr', label: 'Adhkar', labelKey: 'adhkar', icon: HandHeart },
  { href: '/settings', label: 'Settings', labelKey: 'settings', icon: Settings },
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
  const { mounted, salahState, pendingQazaCount, activePurityCycle, settings, updateSettings, setSearchOpen } = useApp();
  const { isUr, t } = useI18n();
  const audio = useQuranAudio();
  const toggleLanguage = () => updateSettings({ ...settings, language: isUr ? 'en' : 'ur' });
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('expanded');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  const visibleLibrary = DESKTOP_LIBRARY.filter(
    (item) => item.href !== '/purity' || settings.showWomensFiqh !== false
  );

  // Close mobile sidebar drawer & jump cleanly to top on every route transition
  useEffect(() => {
    setMobileMenuOpen(false);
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
      } else if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--sidebar-w',
      sidebarMode === 'expanded' ? '252px' : '74px'
    );
  }, [sidebarMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const lenis = new Lenis({
      duration: 0.85,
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
      if (document.hidden) {
        rafId = 0;
        return;
      }
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    const onVis = () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!rafId) {
        rafId = requestAnimationFrame(raf);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    rafId = requestAnimationFrame(raf);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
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
  const excused = Boolean(activePurityCycle);

  const pillColor = excused
    ? 'border-sacred/50 bg-sacred/14 text-sacred'
    : salahState.severity === 'forbidden'
    ? 'border-danger/60 bg-danger/15 text-danger'
    : salahState.severity === 'makruh' || salahState.severity === 'warning'
    ? 'border-warn/60 bg-warn/15 text-warn'
    : salahState.severity === 'preferred'
    ? 'border-sacred/50 bg-sacred/15 text-sacred'
    : 'border-brass/45 bg-brass/12 text-brass';

  return (
    <div className="relative min-h-[100dvh] w-full max-w-full overflow-x-clip">
      <AstrolabeAmbient />

      {/* ================================================================
          DESKTOP: PINNED FIXED COLLAPSIBLE SIDEBAR (⌘B)
         ================================================================ */}
      <motion.aside
        animate={{ width: collapsed ? 74 : 252 }}
        transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        className={cn(
          'fixed bottom-0 top-0 z-40 hidden flex-col border-hairline/45 bg-deep/78 px-2.5 py-5 backdrop-blur-2xl md:flex',
          isUr ? 'right-0 border-l' : 'left-0 border-r'
        )}
      >
        <div className={cn('mb-5 flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between px-1.5')}>
          <Link href="/" className="flex min-w-0 items-center gap-2.5 text-ivory hover:opacity-90" title="أَلِيشَا">
            <AlishaLogo className="h-7 w-7 shrink-0 text-brass" />
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="min-w-0 overflow-hidden whitespace-nowrap"
                >
                  <AlishaArabicWordmark className="text-[28px]" />
                  <div className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">
                    {isUr
                      ? `${mounted ? SKY_PHASE_UR[salahState.skyPhase] : 'رات'} ${t('skySuffix')}`
                      : `${mounted ? salahState.skyPhase : 'night'} ${t('skySuffix')}`}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          <button
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-hairline/65 bg-surface/70 text-muted transition-colors hover:border-brass/60 hover:text-brass"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <Link
          href={excused ? '/purity' : '/salah'}
          className={cn(
            'mb-5 flex items-center rounded-2xl border transition-colors hover:bg-raised/60',
            collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5',
            pillColor
          )}
        >
          {collapsed ? (
            excused ? <Droplets className="h-4 w-4 shrink-0" /> : <Compass className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <div className="min-w-0 pr-2">
                <div className="break-words text-xs font-semibold leading-snug">
                  {mounted
                    ? excused
                      ? `${t('excused')} · ${isUr ? (activePurityCycle?.kind === 'nifas' ? 'نفاس' : 'حیض') : (activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd')}`
                      : isUr
                      ? SALAH_KIND_UR[salahState.kind]?.shortBadge || salahState.shortBadge
                      : salahState.shortBadge
                    : t('salah')}
                </div>
                <div className="mt-0.5 font-mono text-[11px] tabular-nums opacity-90">
                  {mounted ? (excused ? (isUr ? 'کوئی قضا نہیں' : 'No Qaza owed') : formatCountdown(salahState.remainingSeconds)) : '--:--'}
                </div>
              </div>
              {!excused && pendingQazaCount > 0 && (
                <span className="shrink-0 rounded-full bg-danger px-2 py-0.5 font-mono text-[10px] font-semibold text-danger-contrast">
                  {pendingQazaCount}Q
                </span>
              )}
            </>
          )}
        </Link>

        <nav
          data-lenis-prevent
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5"
          aria-label="Main navigation"
        >
          <div>
            {!collapsed && (
              <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-subtle">
                {t('daily')}
              </div>
            )}
            <div className="space-y-0.5">
              {DESKTOP_PRIMARY.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                const lbl = t(item.labelKey);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={lbl}
                    className={cn(
                      'relative flex items-center rounded-xl py-1.5 text-[13.5px] font-medium transition-colors',
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                      active ? 'text-ivory' : 'text-muted hover:bg-raised/45 hover:text-ivory'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-active"
                        className="absolute inset-0 rounded-xl border border-brass/35 bg-brass/14"
                        transition={{ type: 'spring', stiffness: 430, damping: 36 }}
                      />
                    )}
                    <Icon className={cn('relative z-10 h-4 w-4 shrink-0', active && 'text-brass')} />
                    {!collapsed && <span className="relative z-10 leading-snug">{lbl}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            {!collapsed && (
              <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-subtle">
                {t('knowledgeAndHeart')}
              </div>
            )}
            <div className="space-y-0.5">
              {visibleLibrary.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                const lbl = t(item.labelKey);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={lbl}
                    className={cn(
                      'relative flex items-center rounded-xl py-1.5 text-[13px] font-medium transition-colors',
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                      active ? 'text-ivory' : 'text-muted hover:bg-raised/45 hover:text-ivory'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-rail-active"
                        className="absolute inset-0 rounded-xl border border-brass/35 bg-brass/14"
                        transition={{ type: 'spring', stiffness: 430, damping: 36 }}
                      />
                    )}
                    <Icon className={cn('relative z-10 h-4 w-4 shrink-0', active && 'text-brass')} />
                    {!collapsed && <span className="relative z-10 leading-snug">{lbl}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="mt-3 space-y-1 border-t border-hairline/45 pt-2.5">
          <button
            type="button"
            onClick={toggleLanguage}
            title={isUr ? 'Switch to English' : 'اردو میں تبدیل کریں'}
            className={cn(
              'flex w-full items-center rounded-xl border border-hairline/60 bg-surface/65 py-1.5 text-xs font-medium text-ivory transition-colors hover:border-brass/60',
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            )}
          >
            {collapsed ? (
              <span className="text-[11px] font-semibold text-brass">{isUr ? 'EN' : 'اردو'}</span>
            ) : (
              <>
                <span className="text-muted">{isUr ? 'زبان' : 'Language'}</span>
                <span className="rounded-full bg-brass/18 px-2 py-0.5 text-[11px] font-semibold text-brass">
                  {isUr ? 'English ←' : 'اردو'}
                </span>
              </>
            )}
          </button>

          <button
            onClick={() => setSearchOpen(true)}
            title="Search (⌘K)"
            className={cn(
              'flex w-full items-center rounded-xl py-2 text-xs text-muted transition-colors hover:bg-raised/55 hover:text-ivory',
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Search className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>{t('search')}</span>}
            </span>
            {!collapsed && (
              <kbd className="rounded border border-hairline/80 bg-surface px-1.5 py-0.5 font-mono text-[10px] text-subtle">
                ⌘K
              </kbd>
            )}
          </button>

        <Link
          href="/settings"
          title={t('settings')}
          className={cn(
            'flex items-center rounded-xl py-2 text-[13.5px] font-medium transition-colors',
            collapsed ? 'justify-center px-0' : 'gap-3 px-3',
            isActivePath(pathname, '/settings')
              ? 'border border-brass/35 bg-brass/14 text-brass'
              : 'text-muted hover:bg-raised/55 hover:text-ivory'
          )}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="leading-snug">{t('settings')}</span>}
        </Link>
        </div>
      </motion.aside>

      {/* ================================================================
          MAIN COLUMN
         ================================================================ */}
      <div
        className={cn(
          'relative z-10 flex min-h-[100dvh] w-full min-w-0 max-w-full flex-col transition-[padding] duration-300',
          isUr ? 'md:pr-[var(--sidebar-w,252px)]' : 'md:pl-[var(--sidebar-w,252px)]'
        )}
      >
        {/* ALWAYS-TRANSPARENT FLOATING MOBILE HEADER: Zero background bar, zero logo/wordmark — crisp floating key controls! */}
        <header className="pointer-events-none sticky top-0 z-30 w-full bg-transparent md:hidden">
          <div className="pt-safe flex items-center justify-between gap-2 px-3 pb-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline/90 bg-deep/92 text-ivory shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition-transform active:scale-95 hover:border-brass/60"
              aria-label="Open menu"
            >
              <PanelLeft className="h-4 w-4 text-brass" />
            </button>

            <Link
              href={excused ? '/purity' : '/salah'}
              className={cn(
                'pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold leading-none shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-md',
                pillColor
              )}
            >
              <span className="whitespace-nowrap">
                {mounted
                  ? excused
                    ? t('excused')
                    : isUr
                    ? SALAH_KIND_UR[salahState.kind]?.shortBadge || salahState.shortBadge
                    : salahState.shortBadge
                  : t('salah')}
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {mounted ? (excused ? (isUr ? 'حیض' : 'Hayd') : formatCountdown(salahState.remainingSeconds)) : '--:--'}
              </span>
            </Link>

            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              {audio.isOpen && (
                <button
                  onClick={() => audio.togglePlay()}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-brass/55 bg-deep/92 text-brass shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition-transform active:scale-95"
                  aria-label={audio.isPlaying ? 'Pause recitation' : 'Play recitation'}
                >
                  {audio.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline/90 bg-deep/92 text-ivory shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition-transform active:scale-95 hover:border-brass/60"
                aria-label="Search"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Fluid Canvas with Awwwards Editorial Page-Turn Transition */}
        <main
          className={cn(
            'mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pt-5 sm:px-6 lg:px-10 md:pt-8 transition-[max-width] duration-300',
            collapsed && 'max-w-[1440px]',
            audio.isOpen ? 'pb-48 md:pb-32' : 'pb-28 md:pb-16'
          )}
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* ================================================================
          MOBILE FULL-HEIGHT SLIDE-OVER SIDEBAR (ALL Pages & Sections!)
         ================================================================ */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-50 bg-void/72 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              data-lenis-prevent
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="fixed bottom-0 left-0 top-0 z-50 flex w-[84vw] max-w-[320px] flex-col border-r border-hairline/60 bg-deep/96 backdrop-blur-2xl md:hidden"
              aria-label="Mobile navigation drawer"
            >
              <div className="pt-safe flex items-center justify-between border-b border-hairline/45 px-5 pb-4">
                <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 text-ivory">
                  <AlishaLogo className="h-7 w-7 text-brass" />
                  <div>
                    <AlishaArabicWordmark className="text-[26px]" />
                    <div className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">
                      {mounted ? salahState.skyPhase : 'night'} sky
                    </div>
                  </div>
                </Link>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline/75 text-muted hover:text-ivory"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 space-y-5">
                <Link
                  href={excused ? '/purity' : '/salah'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn('flex items-center justify-between rounded-2xl border px-3.5 py-3', pillColor)}
                >
                  <div>
                    <div className="text-xs font-semibold">
                      {excused
                        ? `${t('excused')} · ${isUr ? (activePurityCycle?.kind === 'nifas' ? 'نفاس' : 'حیض') : (activePurityCycle?.kind === 'nifas' ? 'Nifas' : 'Hayd')}`
                        : isUr
                        ? SALAH_KIND_UR[salahState.kind]?.headline || salahState.headline
                        : salahState.headline}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums opacity-90">
                      {excused ? (isUr ? 'کوئی قضا نہیں' : 'No Qaza owed') : formatCountdown(salahState.remainingSeconds)}
                    </div>
                  </div>
                  {!excused && pendingQazaCount > 0 && (
                    <span className="rounded-full bg-danger px-2 py-0.5 font-mono text-[10px] font-semibold text-danger-contrast">
                      {pendingQazaCount}Q
                    </span>
                  )}
                </Link>

                <div>
                  <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-subtle">
                    {t('daily')}
                  </div>
                  <div className="space-y-0.5">
                    {DESKTOP_PRIMARY.map((item) => {
                      const active = isActivePath(pathname, item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium',
                            active ? 'border border-brass/35 bg-brass/14 text-ivory' : 'text-muted hover:bg-raised/50 hover:text-ivory'
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className={cn('h-4 w-4', active && 'text-brass')} />
                            <span>{t(item.labelKey)}</span>
                          </span>
                          {!isUr && item.ar && <span className="font-arabic text-base text-brass/65">{item.ar}</span>}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-subtle">
                    {t('knowledgeAndHeart')}
                  </div>
                  <div className="space-y-0.5">
                    {visibleLibrary.map((item) => {
                      const active = isActivePath(pathname, item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium',
                            active ? 'border border-brass/35 bg-brass/14 text-ivory' : 'text-muted hover:bg-raised/50 hover:text-ivory'
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className={cn('h-4 w-4', active && 'text-brass')} />
                            <span>{t(item.labelKey)}</span>
                          </span>
                          {!isUr && item.ar && <span className="font-arabic text-base text-brass/65">{item.ar}</span>}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pb-safe space-y-2 border-t border-hairline/45 px-3.5 pt-3">
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="flex w-full items-center justify-between rounded-xl border border-hairline/70 bg-surface/80 px-3 py-2 text-xs font-medium text-ivory"
                >
                  <span>{isUr ? 'زبان تبدیل کریں' : 'Language / زبان'}</span>
                  <span className="rounded-full bg-brass/18 px-2.5 py-0.5 font-semibold text-brass">
                    {isUr ? 'English' : 'اردو'}
                  </span>
                </button>
                <Link
                  href="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                    isActivePath(pathname, '/settings')
                      ? 'border border-brass/35 bg-brass/14 text-brass'
                      : 'text-ivory hover:bg-raised/50'
                  )}
                >
                  <Settings className="h-4 w-4 text-brass" />
                  <span>{t('settings')}</span>
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ================================================================
          MOBILE FLOATING ISLAND DOCK (Settings moved here!)
         ================================================================ */}
      <nav
        aria-label="Primary mobile navigation"
        className="pb-safe fixed inset-x-3 bottom-2 z-30 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 rounded-[26px] border border-hairline/75 bg-deep/94 px-1.5 py-1.5 shadow-dock backdrop-blur-md">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-medium transition-colors',
                  active ? 'text-brass-contrast font-semibold' : 'text-muted'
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
                <span className="relative z-10 leading-none">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
