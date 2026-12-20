'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, ChevronLeft, ChevronRight, Loader2, Play, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CURATED_DAILY_AYAT, CURATED_DAILY_HADITHS } from '@/lib/adhkar-knowledge';
import {
  fetchExplainedCategory,
  fetchExplainedIndex,
  fetchHadithCollection,
  type ExplainedHadith,
  type ExplainedIndex,
  type HadithCollectionData,
} from '@/lib/offline-data';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { loadHadithBookmarks, toggleHadithBookmark } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TabId = 'daily' | 'explained' | 'bukhari' | 'muslim' | 'nawawi' | 'qudsi' | 'dehlawi';

export default function HadithPage() {
  const audio = useQuranAudio();
  const [tab, setTab] = useState<TabId>('daily');
  const [dailyMode, setDailyMode] = useState<'ayah' | 'hadith'>('hadith');
  const [dailyIdx, setDailyIdx] = useState(0);

  const [explainedIndex, setExplainedIndex] = useState<ExplainedIndex | null>(null);
  const [selectedCat, setSelectedCat] = useState<string>('5'); // Virtues & Manners default
  const [explainedList, setExplainedList] = useState<ExplainedHadith[]>([]);

  const [collection, setCollection] = useState<HadithCollectionData | null>(null);
  const [selectedSection, setSelectedSection] = useState<string>('1');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  useEffect(() => {
    setBookmarks(loadHadithBookmarks());
    fetchExplainedIndex().then(setExplainedIndex).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab !== 'explained') return;
    setLoading(true);
    fetchExplainedCategory(selectedCat)
      .then((list) => {
        setExplainedList(list);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tab, selectedCat]);

  useEffect(() => {
    if (!['bukhari', 'muslim', 'nawawi', 'qudsi', 'dehlawi'].includes(tab)) return;
    let cancelled = false;
    setLoading(true);
    setSearchQuery('');
    fetchHadithCollection(tab)
      .then((data) => {
        if (cancelled) return;
        setCollection(data);
        const firstSec = Object.keys(data.sections || {})[0] || '0';
        setSelectedSection(firstSec);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const dailyAyah = CURATED_DAILY_AYAT[dailyIdx % CURATED_DAILY_AYAT.length];
  const dailyHadith = CURATED_DAILY_HADITHS[dailyIdx % CURATED_DAILY_HADITHS.length];

  const displayedHadiths = useMemo(() => {
    if (!collection) return [];
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return collection.hadiths
        .filter((h) => h.text.toLowerCase().includes(q) || String(h.num) === q)
        .slice(0, 60);
    }
    if (tab === 'nawawi' || tab === 'qudsi' || tab === 'dehlawi') {
      return collection.hadiths;
    }
    return collection.hadiths.filter((h) => String(h.sec) === selectedSection).slice(0, 80);
  }, [collection, searchQuery, selectedSection, tab]);

  const filteredExplained = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return explainedList;
    return explainedList.filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.en.toLowerCase().includes(q) ||
        h.explanation.toLowerCase().includes(q)
    );
  }, [explainedList, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          Offline · Hanafi Sharh · Bukhari · Muslim · HadeethEnc
        </p>
        <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
          Hadith & Tafsir
        </h1>
      </div>

      {/* Collection Tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'daily', label: 'Daily Selections' },
            { id: 'explained', label: 'Explained (Consensus)' },
            { id: 'nawawi', label: 'An-Nawawi 40' },
            { id: 'qudsi', label: 'Qudsi 40' },
            { id: 'dehlawi', label: 'Shah Waliullah 40' },
            { id: 'bukhari', label: 'Sahih al-Bukhari' },
            { id: 'muslim', label: 'Sahih Muslim' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              tab === t.id
                ? 'border-brass bg-brass text-brass-contrast font-semibold'
                : 'border-hairline bg-surface text-muted hover:text-ivory'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* DAILY SELECTIONS (Ayah Tafsir + Sahih Hadith Sharh) */}
      {tab === 'daily' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1.5">
              <Button variant={dailyMode === 'hadith' ? 'primary' : 'subtle'} size="sm" onClick={() => setDailyMode('hadith')}>
                Hadith & Sharh ({CURATED_DAILY_HADITHS.length})
              </Button>
              <Button variant={dailyMode === 'ayah' ? 'primary' : 'subtle'} size="sm" onClick={() => setDailyMode('ayah')}>
                Ayah & Hanafi Tafsir ({CURATED_DAILY_AYAT.length})
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="subtle" size="icon" onClick={() => setDailyIdx((i) => Math.max(0, i - 1))} aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-mono text-xs text-muted">
                {dailyIdx + 1} / {dailyMode === 'hadith' ? CURATED_DAILY_HADITHS.length : CURATED_DAILY_AYAT.length}
              </span>
              <Button variant="subtle" size="icon" onClick={() => setDailyIdx((i) => i + 1)} aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {dailyMode === 'hadith' ? (
            <article className="instrument-card brass-frame rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-brass">
                  {dailyHadith.collection} #{dailyHadith.hadithNumber} · {dailyHadith.grade}
                </span>
                <span className="rounded-full border border-hairline px-3 py-0.5 text-xs text-muted">
                  {dailyHadith.theme}
                </span>
              </div>
              <p className="font-arabic-script selectable text-right text-2xl text-ivory sm:text-3xl">
                {dailyHadith.arabic}
              </p>
              <p className="selectable text-base leading-relaxed text-ivory/92">{dailyHadith.translation}</p>
              <div className="text-xs text-subtle">Narrated by {dailyHadith.narrator}</div>
              <div className="rounded-2xl border border-hairline/70 bg-raised/45 p-5 space-y-3">
                <h2 className="font-serif text-xl text-brass">Scholarly Explanation ({dailyHadith.sharhSource})</h2>
                <p className="selectable text-sm leading-relaxed text-ivory/90">{dailyHadith.commentary}</p>
                <p className="border-l-2 border-brass/50 pl-3 text-xs leading-relaxed text-muted">
                  <strong className="text-ivory">Why it matters: </strong>
                  {dailyHadith.whyItMatters}
                </p>
                <p className="text-xs leading-relaxed text-sacred">
                  <strong>Practice today: </strong>
                  {dailyHadith.practicalStep}
                </p>
              </div>
            </article>
          ) : (
            <article className="instrument-card brass-frame rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-brass">
                  {dailyAyah.surahName} ({dailyAyah.surahNumber}:{dailyAyah.ayahRange})
                </span>
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() =>
                    audio.playRange({
                      ...dailyAyah.audio,
                      contextLabel: `${dailyAyah.surahName} ${dailyAyah.ayahRange}`,
                    })
                  }
                >
                  <Play className="h-3 w-3 fill-current" /> Recite
                </Button>
              </div>
              <p className="font-arabic-script selectable text-right text-2xl text-ivory sm:text-3xl">
                {dailyAyah.arabic}
              </p>
              <p className="selectable text-base leading-relaxed text-ivory/92">{dailyAyah.translation}</p>
              <div className="rounded-2xl border border-hairline/70 bg-raised/45 p-5 space-y-3">
                <h2 className="font-serif text-xl text-brass">Classical Tafsir ({dailyAyah.source})</h2>
                <p className="selectable text-sm leading-relaxed text-ivory/90">{dailyAyah.commentary}</p>
                <p className="border-l-2 border-brass/50 pl-3 text-xs leading-relaxed text-muted">
                  <strong className="text-ivory">Why it matters: </strong>
                  {dailyAyah.whyItMatters}
                </p>
                <p className="text-xs leading-relaxed text-sacred">
                  <strong>Practice today: </strong>
                  {dailyAyah.practicalStep}
                </p>
              </div>
            </article>
          )}
        </div>
      )}

      {/* EXPLAINED CONSENSUS HADITH (HadeethEnc offline snapshot) */}
      {tab === 'explained' && (
        <div className="space-y-4">
          {explainedIndex && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {explainedIndex.categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 text-xs',
                    selectedCat === c.id ? 'border-brass bg-brass/20 text-brass' : 'border-hairline text-muted hover:text-ivory'
                  )}
                >
                  {c.title}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search explained hadiths…"
              className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-14 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" /> Loading explanations…
            </div>
          ) : (
            <div className="space-y-4">
              {filteredExplained.map((h) => {
                const key = `enc:${h.id}`;
                const saved = bookmarks.includes(key);
                return (
                  <article key={h.id} className="instrument-card rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-brass">
                          {h.grade} · {h.attribution}
                        </span>
                        <h3 className="mt-1 font-serif text-2xl text-ivory">{h.title}</h3>
                      </div>
                      <button
                        onClick={() => {
                          const next = toggleHadithBookmark(key);
                          setBookmarks(next);
                          toast(next.includes(key) ? 'Saved hadith' : 'Removed saved hadith');
                        }}
                        className={cn('p-2 rounded-full hover:bg-raised', saved ? 'text-brass' : 'text-muted')}
                        aria-label="Save hadith"
                      >
                        <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} />
                      </button>
                    </div>
                    {h.ar && (
                      <p className="font-arabic-script selectable text-right text-2xl text-ivory">{h.ar}</p>
                    )}
                    <p className="selectable text-sm leading-relaxed text-ivory/90">{h.en}</p>
                    <div className="rounded-2xl border border-hairline/60 bg-raised/40 p-4 space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-brass">
                        Simple Scholarly Explanation
                      </div>
                      <p className="selectable text-sm leading-relaxed text-muted">{h.explanation}</p>
                    </div>
                    {h.hints.length > 0 && (
                      <ul className="space-y-1.5 border-l-2 border-sacred/45 pl-4 text-xs text-ivory/85">
                        {h.hints.slice(0, 6).map((hint, idx) => (
                          <li key={idx}>{hint}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CANONICAL BOOKS (Bukhari, Muslim, Nawawi, Qudsi, Dehlawi) */}
      {['bukhari', 'muslim', 'nawawi', 'qudsi', 'dehlawi'].includes(tab) && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${collection?.label || tab} by keyword or number…`}
                className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </div>

            {collection && (tab === 'bukhari' || tab === 'muslim') && (
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                aria-label="Select book chapter"
                className="h-11 rounded-2xl border border-hairline bg-raised px-4 text-xs text-ivory focus:border-brass focus:outline-none"
              >
                {Object.entries(collection.sections || {})
                  .filter(([, title]) => title)
                  .map(([num, title]) => (
                    <option key={num} value={num}>
                      Book {num}: {title}
                    </option>
                  ))}
              </select>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center py-14 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" /> Loading collection…
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-muted">
                {collection?.label} · {collection?.total.toLocaleString()} authentic records offline
                {searchQuery ? ` · showing ${displayedHadiths.length} matches` : ''}
              </div>
              {displayedHadiths.map((h) => {
                const key = `${tab}:${h.num}`;
                const saved = bookmarks.includes(key);
                return (
                  <article key={key} className="instrument-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-brass">
                        {collection?.label} #{h.num}
                      </span>
                      <button
                        onClick={() => {
                          const next = toggleHadithBookmark(key);
                          setBookmarks(next);
                        }}
                        className={cn('p-1.5 rounded-full hover:bg-raised', saved ? 'text-brass' : 'text-muted')}
                        aria-label="Save hadith"
                      >
                        <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
                      </button>
                    </div>
                    {h.ar && (
                      <p className="font-arabic-script selectable text-right text-xl text-ivory">{h.ar}</p>
                    )}
                    <p className="selectable text-sm leading-relaxed text-ivory/90">{h.text}</p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
