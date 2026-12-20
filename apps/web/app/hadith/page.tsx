'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Copy,
  Loader2,
  Play,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { CURATED_DAILY_AYAT, CURATED_DAILY_HADITHS } from '@/lib/adhkar-knowledge';
import {
  fetchExplainedCategory,
  fetchExplainedIndex,
  fetchHadithCollection,
  fetchHadeethEncOnline,
  type ExplainedHadith,
  type ExplainedIndex,
  type HadithCollectionData,
} from '@/lib/offline-data';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { loadHadithBookmarks, toggleHadithBookmark } from '@/lib/storage';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TabId =
  | 'daily'
  | 'explained'
  | 'riyad'
  | 'adab'
  | 'shamail'
  | 'bulugh'
  | 'bukhari'
  | 'muslim'
  | 'tirmidhi'
  | 'abudawud'
  | 'nasai'
  | 'ibnmajah'
  | 'malik'
  | 'nawawi'
  | 'qudsi'
  | 'dehlawi'
  | 'saved';

const CANONICAL_TABS: TabId[] = [
  'riyad',
  'adab',
  'shamail',
  'bulugh',
  'bukhari',
  'muslim',
  'tirmidhi',
  'abudawud',
  'nasai',
  'ibnmajah',
  'malik',
  'nawawi',
  'qudsi',
  'dehlawi',
];

const FORTY_BOOKS: TabId[] = ['nawawi', 'qudsi', 'dehlawi'];
const PAGE_SIZE = 30;

const TABS: { id: TabId; label: string }[] = [
  { id: 'daily', label: 'Daily Selections' },
  { id: 'explained', label: 'Explained (370+)' },
  { id: 'riyad', label: 'Riyad as-Salihin' },
  { id: 'adab', label: 'Al-Adab al-Mufrad' },
  { id: 'shamail', label: 'Ash-Shama’il' },
  { id: 'bulugh', label: 'Bulugh al-Maram' },
  { id: 'bukhari', label: 'Al-Bukhari' },
  { id: 'muslim', label: 'Muslim' },
  { id: 'tirmidhi', label: 'At-Tirmidhi' },
  { id: 'abudawud', label: 'Abi Dawud' },
  { id: 'nasai', label: 'An-Nasa’i' },
  { id: 'ibnmajah', label: 'Ibn Majah' },
  { id: 'malik', label: 'Muwatta Malik' },
  { id: 'nawawi', label: 'An-Nawawi 40' },
  { id: 'qudsi', label: 'Qudsi 40' },
  { id: 'dehlawi', label: 'Shah Waliullah 40' },
  { id: 'saved', label: 'Saved' },
];

export default function HadithPage() {
  const audio = useQuranAudio();
  const [tab, setTab] = useState<TabId>('daily');
  const [dailyMode, setDailyMode] = useState<'ayah' | 'hadith'>('hadith');
  const [dailyIdx, setDailyIdx] = useState(0);

  const [explainedIndex, setExplainedIndex] = useState<ExplainedIndex | null>(null);
  const [selectedCat, setSelectedCat] = useState<string>('5');
  const [explainedList, setExplainedList] = useState<ExplainedHadith[]>([]);
  const [onlinePage, setOnlinePage] = useState(2);
  const [loadingOnline, setLoadingOnline] = useState(false);

  const [collection, setCollection] = useState<HadithCollectionData | null>(null);
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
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
    setOnlinePage(2);
    fetchExplainedCategory(selectedCat)
      .then((list) => {
        setExplainedList(list);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tab, selectedCat]);

  useEffect(() => {
    if (!CANONICAL_TABS.includes(tab)) return;
    let cancelled = false;
    setLoading(true);
    setSearchQuery('');
    setVisibleLimit(PAGE_SIZE);
    fetchHadithCollection(tab)
      .then((data) => {
        if (cancelled) return;
        setCollection(data);
        const firstSec = FORTY_BOOKS.includes(tab)
          ? 'all'
          : Object.keys(data.sections || {}).find((k) => Boolean(data.sections[k])) || 'all';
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

  const matchingHadiths = useMemo(() => {
    if (!collection) return [];
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return collection.hadiths.filter(
        (h) =>
          h.text.toLowerCase().includes(q) ||
          (h.ar && h.ar.includes(searchQuery.trim())) ||
          String(h.num) === q
      );
    }
    if (FORTY_BOOKS.includes(tab) || selectedSection === 'all') {
      return collection.hadiths;
    }
    return collection.hadiths.filter((h) => String(h.sec) === selectedSection);
  }, [collection, searchQuery, selectedSection, tab]);

  const displayedHadiths = matchingHadiths.slice(0, visibleLimit);

  const filteredExplained = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return explainedList;
    return explainedList.filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.en.toLowerCase().includes(q) ||
        h.explanation.toLowerCase().includes(q) ||
        h.attribution.toLowerCase().includes(q)
    );
  }, [explainedList, searchQuery]);

  const handleLoadMoreOnline = async () => {
    setLoadingOnline(true);
    try {
      const { items } = await fetchHadeethEncOnline(selectedCat, onlinePage, 20);
      if (items.length === 0) {
        toast('No more online entries for this category');
      } else {
        setExplainedList((prev) => {
          const ids = new Set(prev.map((x) => x.id));
          return [...prev, ...items.filter((x) => !ids.has(x.id))];
        });
        setOnlinePage((p) => p + 1);
        toast.success(`Loaded ${items.length} more explained hadiths`);
      }
    } catch {
      toast.error('Requires internet connection to fetch extra online entries');
    } finally {
      setLoadingOnline(false);
    }
  };

  const copyText = async (body: string, citation: string) => {
    try {
      await navigator.clipboard.writeText(`${body}\n— ${citation}`);
      toast.success('Copied with citation');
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
        eyebrow="37,000+ Offline · Six Books · Riyad as-Salihin · Adab · Shama’il · Bulugh · Malik · 370+ Explained"
        title="Hadith & Sharh"
        arabicWatermark="الحديث"
      />

      {/* Collection Tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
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
            {t.id === 'saved' ? `Saved (${bookmarks.length})` : t.label}
          </button>
        ))}
      </div>

      {/* DAILY SELECTIONS */}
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
                {(dailyIdx % (dailyMode === 'hadith' ? CURATED_DAILY_HADITHS.length : CURATED_DAILY_AYAT.length)) + 1} /{' '}
                {dailyMode === 'hadith' ? CURATED_DAILY_HADITHS.length : CURATED_DAILY_AYAT.length}
              </span>
              <Button variant="subtle" size="icon" onClick={() => setDailyIdx((i) => i + 1)} aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {dailyMode === 'hadith' ? (
            <CraftSurface elevated className="rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-brass">
                  {dailyHadith.collection} #{dailyHadith.hadithNumber} · {dailyHadith.grade}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-hairline px-3 py-0.5 text-xs text-muted">
                    {dailyHadith.theme}
                  </span>
                  <button
                    onClick={() => copyText(`${dailyHadith.arabic}\n\n${dailyHadith.translation}`, `${dailyHadith.collection} #${dailyHadith.hadithNumber} (${dailyHadith.grade})`)}
                    className="rounded-full p-1.5 text-muted hover:bg-raised hover:text-ivory"
                    aria-label="Copy hadith"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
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
            </CraftSurface>
          ) : (
            <CraftSurface elevated className="rounded-3xl p-6 sm:p-8 space-y-5">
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
            </CraftSurface>
          )}
        </div>
      )}

      {/* EXPLAINED CONSENSUS HADITH (370+ offline + Load More Online) */}
      {tab === 'explained' && (
        <div className="space-y-4">
          {explainedIndex && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {explainedIndex.categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 text-xs transition-colors',
                    selectedCat === c.id ? 'border-brass bg-brass/20 text-brass font-medium' : 'border-hairline text-muted hover:text-ivory'
                  )}
                >
                  {c.title} ({c.count})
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
              placeholder="Search explained hadiths, explanations, or sources…"
              className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-14 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" /> Loading explanations…
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-muted">
                Showing {filteredExplained.length} explained hadiths in this category.
              </div>
              {filteredExplained.map((h) => {
                const key = `enc:${h.id}`;
                const saved = bookmarks.includes(key);
                return (
                  <CraftSurface key={h.id} className="rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-brass">
                          {h.grade} · {h.attribution}
                        </span>
                        <h3 className="mt-1 font-serif text-2xl text-ivory">{h.title}</h3>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => copyText(`${h.ar}\n\n${h.en}`, `${h.attribution} (${h.grade})`)}
                          className="rounded-full p-2 text-muted hover:bg-raised hover:text-ivory"
                          aria-label="Copy hadith"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            const next = toggleHadithBookmark(key);
                            setBookmarks(next);
                            toast(next.includes(key) ? 'Saved hadith' : 'Removed saved hadith');
                          }}
                          className={cn('rounded-full p-2 hover:bg-raised', saved ? 'text-brass' : 'text-muted')}
                          aria-label="Save hadith"
                        >
                          <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} />
                        </button>
                      </div>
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
                        {h.hints.slice(0, 8).map((hint, idx) => (
                          <li key={idx}>{hint}</li>
                        ))}
                      </ul>
                    )}
                    {h.words && h.words.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {h.words.slice(0, 6).map((w, idx) => (
                          <span key={idx} className="rounded-xl border border-hairline/55 bg-deep/60 px-2.5 py-1 text-[11px] text-muted">
                            <span className="font-semibold text-brass">{w.word}:</span> {w.meaning}
                          </span>
                        ))}
                      </div>
                    )}
                  </CraftSurface>
                );
              })}

              <div className="flex justify-center pt-2">
                <Button variant="subtle" size="sm" disabled={loadingOnline} onClick={handleLoadMoreOnline}>
                  {loadingOnline ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudDownload className="h-3.5 w-3.5 text-brass" />
                  )}
                  {loadingOnline ? 'Fetching online…' : 'Load More Online (HadeethEnc)'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CANONICAL BOOKS (All 6 + Malik + Three Forty Collections) */}
      {CANONICAL_TABS.includes(tab) && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                placeholder={`Search all ${collection?.total.toLocaleString() || ''} records in ${collection?.label || tab}…`}
                className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </div>

            {collection && !FORTY_BOOKS.includes(tab) && (
              <select
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                aria-label="Select book chapter"
                className="h-11 w-full min-w-0 max-w-full truncate rounded-2xl border border-hairline bg-raised px-4 text-xs text-ivory focus:border-brass focus:outline-none sm:max-w-[260px]"
              >
                <option value="all">All Books ({collection.total.toLocaleString()})</option>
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  {collection?.label} · {collection?.total.toLocaleString()} records offline
                </span>
                <span className="font-mono">
                  Showing {displayedHadiths.length} of {matchingHadiths.length.toLocaleString()}
                </span>
              </div>

              {displayedHadiths.map((h) => {
                const key = `${tab}:${h.num}`;
                const saved = bookmarks.includes(key);
                const citation = `${collection?.label || tab} #${h.num}${h.grades?.length ? ` (${h.grades.join(', ')})` : ''}`;
                return (
                  <CraftSurface key={key} className="rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-brass">
                          {collection?.label} #{h.num}
                        </span>
                        {h.grades && h.grades.length > 0 && h.grades.slice(0, 2).map((g, i) => (
                          <span
                            key={i}
                            className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-[10px] font-medium text-sacred"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyText(`${h.ar ? h.ar + '\n\n' : ''}${h.text}`, citation)}
                          className="rounded-full p-1.5 text-muted hover:bg-raised hover:text-ivory"
                          aria-label="Copy hadith"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const next = toggleHadithBookmark(key);
                            setBookmarks(next);
                            toast(next.includes(key) ? 'Saved hadith' : 'Removed saved hadith');
                          }}
                          className={cn('rounded-full p-1.5 hover:bg-raised', saved ? 'text-brass' : 'text-muted')}
                          aria-label="Save hadith"
                        >
                          <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
                        </button>
                      </div>
                    </div>
                    {h.ar && (
                      <p className="font-arabic-script selectable text-right text-xl text-ivory">{h.ar}</p>
                    )}
                    <p className="selectable text-sm leading-relaxed text-ivory/90">{h.text}</p>
                  </CraftSurface>
                );
              })}

              {matchingHadiths.length > visibleLimit && (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                  >
                    Load {Math.min(PAGE_SIZE, matchingHadiths.length - visibleLimit)} More (
                    {(matchingHadiths.length - visibleLimit).toLocaleString()} left)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SAVED BOOKMARKS TAB */}
      {tab === 'saved' && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div className="instrument-card rounded-2xl py-12 text-center text-sm text-muted">
              No saved hadiths yet. Tap the bookmark icon on any hadith across the collections.
            </div>
          ) : (
            bookmarks.map((key) => {
              const [col, id] = key.split(':');
              return (
                <CraftSurface key={key} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                  <div>
                    <div className="font-mono text-xs uppercase text-brass">{col}</div>
                    <div className="mt-0.5 text-sm font-medium text-ivory">Record #{id}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="subtle"
                      size="xs"
                      onClick={() => {
                        if (col === 'enc') {
                          setTab('explained');
                        } else if (CANONICAL_TABS.includes(col as TabId)) {
                          setTab(col as TabId);
                          setTimeout(() => setSearchQuery(id), 200);
                        }
                      }}
                    >
                      Open in book
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        const next = toggleHadithBookmark(key);
                        setBookmarks(next);
                        toast('Removed saved hadith');
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </CraftSurface>
              );
            })
          )}
        </div>
      )}
    </motion.div>
  );
}
