'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Search, ShieldAlert } from 'lucide-react';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn } from '@/lib/utils';

interface MaslahItem {
  id: string;
  cat: string;
  q: string;
  hanafi: string;
  other: string;
  proof: string;
  grade: string;
}

const BOOKMARK_KEY = 'alisha_masail_saved_v1';

export default function MasailPage() {
  const [items, setItems] = useState<MaslahItem[]>([]);
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'hanafi' | 'compare'>('compare');

  useEffect(() => {
    try {
      setSavedIds(JSON.parse(window.localStorage.getItem(BOOKMARK_KEY) || '[]'));
    } catch {
      // ignore
    }
    fetch('/data/masail/masail.json')
      .then((r) => r.json())
      .then((d: MaslahItem[]) => setItems(d))
      .catch(() => {});
  }, []);

  const cats = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.cat)))],
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (savedOnly && !savedIds.includes(it.id)) return false;
      if (cat !== 'All' && it.cat !== cat) return false;
      if (!q) return true;
      return (
        it.q.toLowerCase().includes(q) ||
        it.hanafi.toLowerCase().includes(q) ||
        it.other.toLowerCase().includes(q) ||
        it.cat.toLowerCase().includes(q) ||
        it.proof.toLowerCase().includes(q)
      );
    });
  }, [items, cat, query, savedOnly, savedIds]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <EditorialHeader
        title="Masail of Deen"
        arabicWatermark="المسائل"
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'compare' ? 'hanafi' : 'compare')}
              className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ivory hover:border-brass/60"
            >
              {viewMode === 'compare' ? '4-Madhhab View' : 'Hanafi Summary'}
            </button>
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium',
                savedOnly
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              <Bookmark className={cn('h-3.5 w-3.5', savedOnly && 'fill-current')} />
              Saved ({savedIds.length})
            </button>
          </div>
        }
      />

      {/* Fatwa Guardrail */}
      <div className="flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-xs leading-relaxed text-ivory/90">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        <span>
          <strong>Educational Study Guide — Not a Personal Fatwa.</strong>{' '}
          Entries summarize mainstream classical Hanafi and 4-Madhhab consensus with citations. For personal divorce, inheritance, complex medical, or financial rulings, always consult a qualified local mufti.
        </span>
      </div>

      {/* Search + Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="masail-search"
            name="masail-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${items.length} verified Masail — Wudu, Isha, Witr, Zakat, Travel, Nail polish, AI…`}
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>
        <div className="no-scrollbar flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                cat === c
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      <div className="space-y-3">
        {filtered.map((m) => {
          const saved = savedIds.includes(m.id);
          return (
            <article key={m.id} className="instrument-card space-y-3 rounded-2xl p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[10.5px] font-mono uppercase tracking-wider">
                    <span className="text-brass">{m.cat}</span>
                    <span className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-sacred">
                      {m.grade}
                    </span>
                  </div>
                  <h2 className="font-serif text-xl leading-snug text-ivory sm:text-2xl">
                    {m.q}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSave(m.id)}
                  aria-label="Bookmark maslah"
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline/70 transition-colors hover:border-brass/60',
                    saved ? 'bg-brass/18 text-brass' : 'text-muted hover:text-ivory'
                  )}
                >
                  <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
                </button>
              </div>

              <div className="rounded-xl border border-brass/25 bg-brass/[0.06] p-3.5 text-sm leading-relaxed text-ivory/92">
                <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-brass">
                  Hanafi Position (Primary)
                </div>
                {m.hanafi}
              </div>

              {viewMode === 'compare' && (
                <div className="rounded-xl border border-hairline/55 bg-raised/40 p-3.5 text-xs leading-relaxed text-muted">
                  <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-subtle">
                    Shafi’i · Maliki · Hanbali / Nuance
                  </div>
                  {m.other}
                </div>
              )}

              <div className="font-mono text-[11px] text-subtle">
                Evidence: <span className="text-ivory/80">{m.proof}</span>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-hairline/60 bg-surface p-10 text-center text-sm text-muted">
            No matching Masail found. Try clearing your filter.
          </div>
        )}
      </div>
    </motion.div>
  );
}
