'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Bookmark, Copy, Loader2, Play, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CURATED_DUAS, DUA_CATEGORIES } from '@/lib/adhkar-knowledge';
import { EXTRA_SAHIH_DUAS, RABBANA_DUAS } from '@/lib/extra-duas';
import { fetchHisnDuas, type HisnData } from '@/lib/offline-data';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { loadDuaBookmarks, toggleDuaBookmark } from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ALL_CURATED = [...CURATED_DUAS, ...RABBANA_DUAS, ...EXTRA_SAHIH_DUAS].sort((a, b) => {
  const rank = (cat: string) => (cat === 'rizq_debt' ? 0 : cat === 'forgiveness_repentance' ? 1 : cat === 'rabbana_quranic' ? 2 : 3);
  return rank(a.category) - rank(b.category);
});
const RIZQ_CAT = DUA_CATEGORIES.find((c) => c.id === 'rizq_debt');
const OTHER_CATS = DUA_CATEGORIES.filter((c) => c.id !== 'rizq_debt');
const ALL_CATEGORIES = [
  { id: 'all', name: 'All (Rizq & Rahmah First)', nameAr: 'الكل' },
  ...(RIZQ_CAT ? [{ ...RIZQ_CAT, name: 'Rizq, Barakah & Rahmah' }] : []),
  { id: 'beauty_noor', name: 'Beauty, Noor & Growth', nameAr: 'النور والجمال' },
  { id: 'rabbana_quranic', name: '40 Rabbana (Qur’an)', nameAr: 'ربنا' },
  ...OTHER_CATS.filter((c) => c.id !== 'all'),
];

function DuasContent() {
  const params = useSearchParams();
  const audio = useQuranAudio();

  const [mode, setMode] = useState<'curated' | 'hisn'>('curated');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showTranslit, setShowTranslit] = useState(true);
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('md');

  // Hisn al-Muslim (132 chapters, 267 authentic supplications offline!)
  const [hisn, setHisn] = useState<HisnData | null>(null);
  const [hisnChapter, setHisnChapter] = useState<string>('all');
  const [hisnLimit, setHisnLimit] = useState(30);
  const [loadingHisn, setLoadingHisn] = useState(false);

  useEffect(() => {
    setSavedIds(loadDuaBookmarks());
    const q = params.get('q');
    if (q) setQuery(q);
  }, [params]);

  useEffect(() => {
    if (mode !== 'hisn' || hisn) return;
    setLoadingHisn(true);
    fetchHisnDuas()
      .then((d) => {
        setHisn(d);
        setLoadingHisn(false);
      })
      .catch(() => setLoadingHisn(false));
  }, [mode, hisn]);

  const filteredCurated = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_CURATED.filter((d) => {
      if (savedOnly && !savedIds.includes(d.id)) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.arabic.includes(query.trim()) ||
        d.sourceReference.toLowerCase().includes(q) ||
        d.categoryName.toLowerCase().includes(q)
      );
    });
  }, [category, query, savedOnly, savedIds]);

  const filteredHisn = useMemo(() => {
    if (!hisn) return [];
    const q = query.trim().toLowerCase();
    return hisn.items.filter((item) => {
      if (savedOnly && !savedIds.includes(item.id)) return false;
      if (hisnChapter !== 'all' && String(item.chapterId) !== hisnChapter) return false;
      if (!q) return true;
      return (
        item.chapter.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.ar.includes(query.trim()) ||
        (item.translit && item.translit.toLowerCase().includes(q))
      );
    });
  }, [hisn, hisnChapter, query, savedOnly, savedIds]);

  const copyDua = async (title: string, ar: string, translit: string, en: string, ref: string) => {
    const text = `${title}\n\n${ar}${translit ? `\n\n${translit}` : ''}\n\n${en}\n— ${ref}`;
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
      <EditorialHeader
        eyebrow={`${ALL_CURATED.length} Core, Sahih & 40 Rabbana · 267 Hisn al-Muslim (${ALL_CURATED.length + 267} total)`}
        title="Duas"
        arabicWatermark="الأدعية"
        rightSlot={
          <>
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
            <Button variant={showTranslit ? 'subtle' : 'ghost'} size="xs" onClick={() => setShowTranslit((v) => !v)}>
              Translit {showTranslit ? 'On' : 'Off'}
            </Button>
            <Button variant={savedOnly ? 'primary' : 'subtle'} size="xs" onClick={() => setSavedOnly((v) => !v)}>
              Saved ({savedIds.length})
            </Button>
          </>
        }
      />

      {/* Library Mode Switch */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setMode('curated')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
            mode === 'curated'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Sahih, Core & 40 Rabbana ({ALL_CURATED.length})
        </button>
        <button
          onClick={() => setMode('hisn')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
            mode === 'hisn'
              ? 'border-brass bg-brass text-brass-contrast font-semibold'
              : 'border-hairline bg-surface text-muted hover:text-ivory'
          )}
        >
          Hisn al-Muslim · 132 Chapters (267)
        </button>
      </div>

      {/* Search + Optional Chapter Selector */}
      <div className={cn('grid gap-3', mode === 'hisn' && 'sm:grid-cols-[1fr_auto]')}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHisnLimit(30);
            }}
            placeholder={
              mode === 'hisn'
                ? 'Search all 132 chapters of Hisn al-Muslim (rain, travel, anger, home, sleep, masjid…)'
                : 'Search anxiety, rizq, forgiveness, sleep, exams, parents, rabbana…'
            }
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>
        {mode === 'hisn' && hisn && (
          <select
            aria-label="Hisn al-Muslim chapter"
            value={hisnChapter}
            onChange={(e) => {
              setHisnChapter(e.target.value);
              setHisnLimit(30);
            }}
            className="h-11 w-full min-w-0 max-w-full rounded-2xl border border-hairline bg-raised px-4 text-xs text-ivory focus:border-brass focus:outline-none sm:max-w-[340px]"
          >
            <option value="all">All 132 Chapters ({hisn.total})</option>
            {hisn.chapters.map((ch) => (
              <option key={ch.id} value={String(ch.id)}>
                {ch.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* CURATED + 40 RABBANA */}
      {mode === 'curated' && (
        <>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {ALL_CATEGORIES.map((c) => (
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

          <div className="text-xs text-muted">Showing {filteredCurated.length} supplications</div>

          {filteredCurated.length === 0 ? (
            <div className="instrument-card rounded-3xl px-6 py-12 text-center text-sm text-muted">
              No supplications matched your filter.
            </div>
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {filteredCurated.map((d) => {
                const isSaved = savedIds.includes(d.id);
                return (
                  <CraftSurface key={d.id} className="flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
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

                      {showTranslit && d.transliteration && (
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
                  </CraftSurface>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* HISN AL-MUSLIM (267 supplications across 132 authentic chapters) */}
      {mode === 'hisn' && (
        loadingHisn ? (
          <div className="flex justify-center py-14 text-sm text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" /> Loading Hisn al-Muslim…
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-xs text-muted">
              Showing {Math.min(hisnLimit, filteredHisn.length)} of {filteredHisn.length} supplications across 132 chapters
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-2">
              {filteredHisn.slice(0, hisnLimit).map((item) => {
                const isSaved = savedIds.includes(item.id);
                return (
                  <CraftSurface key={item.id} className="rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-brass">
                          Hisn al-Muslim · Ch. {item.chapterId}
                        </span>
                        <h3 className="mt-1 font-serif text-xl leading-snug text-ivory">
                          {item.chapter}
                        </h3>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.count > 1 && (
                          <span className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 font-mono text-[10px] text-sacred">
                            {item.count}×
                          </span>
                        )}
                        <button
                          onClick={() => copyDua(item.chapter, item.ar, item.translit, item.en, `Hisn al-Muslim (Ch. ${item.chapterId})`)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                          aria-label="Copy dua"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setSavedIds(toggleDuaBookmark(item.id))}
                          className={cn('flex h-8 w-8 items-center justify-center rounded-full hover:bg-raised', isSaved ? 'text-brass' : 'text-muted hover:text-ivory')}
                          aria-label="Save dua"
                        >
                          <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} />
                        </button>
                      </div>
                    </div>

                    {item.ar && (
                      <p
                        className={cn(
                          'font-arabic-script selectable text-right text-ivory',
                          arabicSize === 'xl' ? 'text-4xl' : arabicSize === 'lg' ? 'text-3xl' : 'text-2xl'
                        )}
                      >
                        {item.ar}
                      </p>
                    )}

                    {showTranslit && item.translit && (
                      <p className="text-xs italic leading-relaxed text-brass/90">{item.translit}</p>
                    )}

                    <p className="selectable text-sm leading-relaxed text-ivory/90">{item.en}</p>
                  </CraftSurface>
                );
              })}
            </div>

            {filteredHisn.length > hisnLimit && (
              <div className="flex justify-center pt-2">
                <Button variant="subtle" size="sm" onClick={() => setHisnLimit((n) => n + 30)}>
                  Load 30 More ({filteredHisn.length - hisnLimit} remaining)
                </Button>
              </div>
            )}
          </div>
        )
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
