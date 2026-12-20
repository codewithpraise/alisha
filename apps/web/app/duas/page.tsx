'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Bookmark, Copy, Play, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CURATED_DUAS, DUA_CATEGORIES } from '@/lib/adhkar-knowledge';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { loadDuaBookmarks, toggleDuaBookmark } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function DuasContent() {
  const params = useSearchParams();
  const audio = useQuranAudio();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showTranslit, setShowTranslit] = useState(true);
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('md');

  useEffect(() => {
    setSavedIds(loadDuaBookmarks());
    const q = params.get('q');
    if (q) setQuery(q);
  }, [params]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_DUAS.filter((d) => {
      if (savedOnly && !savedIds.includes(d.id)) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.sourceReference.toLowerCase().includes(q) ||
        d.categoryName.toLowerCase().includes(q)
      );
    });
  }, [category, query, savedOnly, savedIds]);

  const copyDua = async (title: string, ar: string, translit: string, en: string, ref: string) => {
    const text = `${title}\n\n${ar}\n\n${translit}\n\n${en}\n— ${ref}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied supplication');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">
            Offline · {CURATED_DUAS.length} Prophetic & Qur’anic supplications
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
            Duas
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['md', 'lg', 'xl'] as const).map((sz) => (
            <button
              key={sz}
              onClick={() => setArabicSize(sz)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs',
                arabicSize === sz ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline text-muted'
              )}
            >
              {sz === 'md' ? 'A' : sz === 'lg' ? 'A+' : 'A++'}
            </button>
          ))}
          <Button
            variant={showTranslit ? 'subtle' : 'ghost'}
            size="xs"
            onClick={() => setShowTranslit((v) => !v)}
          >
            Translit {showTranslit ? 'On' : 'Off'}
          </Button>
          <Button
            variant={savedOnly ? 'primary' : 'subtle'}
            size="xs"
            onClick={() => setSavedOnly((v) => !v)}
          >
            Saved ({savedIds.length})
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anxiety, rizq, forgiveness, sleep, exams, parents, travel…"
          className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
        />
      </div>

      {/* Category Strip */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {DUA_CATEGORIES.map((c) => (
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
            {c.name}
          </button>
        ))}
      </div>

      <div className="text-xs text-muted">Showing {filtered.length} supplications</div>

      {filtered.length === 0 ? (
        <div className="instrument-card rounded-3xl px-6 py-12 text-center text-sm text-muted">
          No supplications matched your filter.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((d) => {
            const isSaved = savedIds.includes(d.id);
            return (
              <article key={d.id} className="instrument-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-brass">
                        {d.categoryName} · {d.authenticityGrade}
                      </span>
                      <h2 className="mt-1 font-serif text-2xl leading-snug text-ivory">
                        {d.title}
                      </h2>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => copyDua(d.title, d.arabic, d.transliteration, d.translation, d.sourceReference)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                        aria-label="Copy dua"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          const next = toggleDuaBookmark(d.id);
                          setSavedIds(next);
                        }}
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-full hover:bg-raised',
                          isSaved ? 'text-brass' : 'text-muted hover:text-ivory'
                        )}
                        aria-label="Save dua"
                      >
                        <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} />
                      </button>
                    </div>
                  </div>

                  <p
                    className={cn(
                      'font-arabic-script selectable mt-5 text-right text-ivory',
                      arabicSize === 'xl' ? 'text-4xl' : arabicSize === 'lg' ? 'text-3xl' : 'text-2xl'
                    )}
                  >
                    {d.arabic}
                  </p>

                  {showTranslit && (
                    <p className="mt-3 text-xs italic leading-relaxed text-brass/90">
                      {d.transliteration}
                    </p>
                  )}

                  <p className="selectable mt-3 text-sm leading-relaxed text-ivory/90">
                    {d.translation}
                  </p>

                  {d.notes && (
                    <p className="mt-3 border-l-2 border-hairline pl-3 text-xs leading-relaxed text-muted">
                      {d.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/45 pt-3.5">
                  <div className="text-[11px] font-mono text-subtle">
                    {d.sourceReference}
                    {d.repeatCount > 1 ? ` · Repeat ${d.repeatCount}×` : ''}
                  </div>
                  {d.quranAudio && (
                    <Button
                      variant="primary"
                      size="xs"
                      onClick={() =>
                        audio.playRange({
                          ...d.quranAudio!,
                          contextLabel: d.title,
                        })
                      }
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Recite
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

export default function DuasPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-muted">Loading Duas…</div>}>
      <DuasContent />
    </Suspense>
  );
}
