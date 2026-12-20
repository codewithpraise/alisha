'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { ASMA_AL_HUSNA, NAME_CATEGORIES, type AllahName, type NameCategory } from '@/lib/names-99';
import { incrementNameCount, loadNamesCounts } from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function NamesContent() {
  const params = useSearchParams();
  const [category, setCategory] = useState<NameCategory>('all');
  const [query, setQuery] = useState('');
  const [expandedNum, setExpandedNum] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCounts(loadNamesCounts());
    const q = params.get('q');
    if (q) setQuery(q);
  }, [params]);

  const featured = useMemo(() => {
    const dayIndex = Math.floor(Date.now() / 86_400_000) % ASMA_AL_HUSNA.length;
    return ASMA_AL_HUSNA[dayIndex];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ASMA_AL_HUSNA.filter((n) => {
      if (category !== 'all' && n.cat !== category) return false;
      if (!q) return true;
      return (
        String(n.num) === q ||
        n.en.toLowerCase().includes(q) ||
        n.meaning.toLowerCase().includes(q) ||
        n.ar.includes(q) ||
        n.callUpon.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const totalInvocations = useMemo(
    () => Object.values(counts).reduce((a, b) => a + b, 0),
    [counts]
  );

  const handleCount = (name: AllahName, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = incrementNameCount(name.num);
    setCounts(next);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(12);
    }
    const c = next[name.num] || 0;
    if (c === 33 || c === 99) {
      toast.success(`${name.en} — ${c}× counted`);
    }
  };

  const handleCopy = async (name: AllahName, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(`${name.ar} — ${name.en} (${name.meaning})\n${name.callUpon}`);
      toast.success(`Copied ${name.en}`);
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow="Asma al-Husna · Tap any card to contemplate & invoke"
        title="99 Names"
        arabicWatermark="الأسماء"
        rightSlot={
          <div className="rounded-full border border-brass/40 bg-brass/12 px-3.5 py-1.5 font-mono text-xs text-brass">
            {mounted ? totalInvocations.toLocaleString() : 0} total invocations
          </div>
        }
      />

      {/* Name of the Day — Illuminated Arch */}
      <CraftSurface elevated className="rounded-t-[44px] rounded-b-3xl p-6 pt-8 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
              <span>Name of the Day</span>
              <span className="text-subtle">·</span>
              <span className="font-mono">#{featured.num}</span>
              <span className="rounded-full border border-hairline bg-raised/60 px-2 py-0.5 text-[10px] capitalize text-muted">
                {featured.cat}
              </span>
            </div>
            <h2 className="mt-3 font-serif text-4xl text-ivory sm:text-5xl">{featured.en}</h2>
            <p className="mt-1 text-base text-brass/90">{featured.meaning}</p>
            <p className="mt-4 max-w-2xl border-l-2 border-brass/50 pl-4 text-sm leading-relaxed text-muted">
              {featured.callUpon}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={(e) => handleCount(featured, e)}>
                +1 Invoke ({mounted ? counts[featured.num] || 0 : 0})
              </Button>
              <Button variant="subtle" size="sm" onClick={(e) => handleCopy(featured, e)}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
            </div>
          </div>
          <div className="font-arabic text-5xl leading-relaxed text-brass sm:text-6xl">
            {featured.ar}
          </div>
        </div>
      </CraftSurface>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Name, meaning, Arabic, number, or emotional need…"
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {NAME_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                category === c.id
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {c.label}
            </button>
          ))}
          {query && (
            <button
              onClick={() => setQuery('')}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-hairline px-3 py-1.5 text-xs text-muted hover:text-ivory"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* 99 Names Grid — items-start so unfolding one card never stretches its siblings! */}
      <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((n) => {
          const isOpen = expandedNum === n.num;
          const count = mounted ? counts[n.num] || 0 : 0;
          return (
            <div
              key={n.num}
              role="button"
              tabIndex={0}
              onClick={() => setExpandedNum(isOpen ? null : n.num)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedNum(isOpen ? null : n.num);
                }
              }}
              className="cursor-pointer focus-visible:outline-none"
            >
              <CraftSurface
                className={cn(
                  'rounded-2xl p-5 transition-colors',
                  isOpen && 'border-brass/70 bg-brass/[0.06]'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-hairline/70 bg-raised/65 px-1.5 font-mono text-[10px] text-brass">
                    {n.num}
                  </span>
                  <span className="font-arabic text-3xl leading-snug text-ivory group-hover:text-brass transition-colors">
                    {n.ar}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="font-serif text-2xl leading-tight text-ivory">{n.en}</div>
                  <div className="mt-0.5 text-xs text-muted">{n.meaning}</div>
                </div>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="mt-3 border-t border-hairline/50 pt-3 text-xs leading-relaxed text-ivory/88">
                        {n.callUpon}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline/40 pt-3">
                  <button
                    onClick={(e) => handleCount(n, e)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/12 px-3 py-1 font-mono text-[11px] font-semibold text-brass transition-transform active:scale-95 hover:bg-brass hover:text-brass-contrast"
                  >
                    +1 Ya {n.en.replace(/^(Ar-|Al-|As-|Ash-|Az-|Ad-|At-|An-)/i, '')}
                    {count > 0 && <span className="opacity-80">· {count}</span>}
                  </button>
                  <button
                    onClick={(e) => handleCopy(n, e)}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                    aria-label={`Copy ${n.en}`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </CraftSurface>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="instrument-card rounded-2xl py-12 text-center text-sm text-muted">
          No Name matched “{query}”.
        </div>
      )}
    </motion.div>
  );
}

export default function NamesPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-muted">Loading 99 Names…</div>}>
      <NamesContent />
    </Suspense>
  );
}
