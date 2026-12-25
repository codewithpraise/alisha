'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react';
import { ISLAMIC_HISTORY_CHAPTERS, type HistoryChapter } from '@/lib/islamic-history';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface RichHistoryChapter extends HistoryChapter {
  era?: string;
}

const FALLBACK_CHAPTERS: RichHistoryChapter[] = ISLAMIC_HISTORY_CHAPTERS.map((c) => ({
  ...c,
  era: 'Core Overview',
}));

export default function KnowledgePage() {
  const [chapters, setChapters] = useState<RichHistoryChapter[]>(FALLBACK_CHAPTERS);
  const [loading, setLoading] = useState(true);
  const [era, setEra] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealedQuiz, setRevealedQuiz] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/data/history/index.json')
      .then((r) => r.json())
      .then(async (idx: { packs: string[] }) => {
        const chunks = await Promise.all(
          idx.packs.map((p) =>
            fetch(`/data/history/${p}`)
              .then((r) => (r.ok ? r.json() : []))
              .catch(() => [])
          )
        );
        const merged: RichHistoryChapter[] = chunks.flat();
        if (!cancelled && merged.length > 0) {
          merged.sort((a, b) => Number(a.num) - Number(b.num));
          setChapters(merged);
          const qChapter = new URLSearchParams(window.location.search).get('chapter');
          if (qChapter && merged.some((c) => c.id === qChapter)) setSelectedId(qChapter);
        }
        if (!cancelled) setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const eras = useMemo(
    () => ['All', ...Array.from(new Set(chapters.map((c) => c.era || 'History')))],
    [chapters]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chapters.filter((c) => {
      if (era !== 'All' && (c.era || 'History') !== era) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        (c.era || '').toLowerCase().includes(q) ||
        c.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            (s.body || '').toLowerCase().includes(q) ||
            (s.bullets || []).some((b) => b.toLowerCase().includes(q))
        ) ||
        (c.timeline || []).some(
          (t) =>
            t.year.toLowerCase().includes(q) ||
            t.title.toLowerCase().includes(q) ||
            t.detail.toLowerCase().includes(q)
        )
      );
    });
  }, [chapters, era, query]);

  const selectedIdx = useMemo(
    () => chapters.findIndex((c) => c.id === selectedId),
    [chapters, selectedId]
  );
  const chapter = selectedIdx >= 0 ? chapters[selectedIdx] : null;
  const prevChapter = selectedIdx > 0 ? chapters[selectedIdx - 1] : null;
  const nextChapter = selectedIdx >= 0 && selectedIdx < chapters.length - 1 ? chapters[selectedIdx + 1] : null;

  if (chapter) {
    return (
      <AnimatePresence mode="wait">
        <motion.article
          key={chapter.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24 }}
          className="space-y-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline/55 pb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedId(null);
                setRevealedQuiz({});
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <ArrowLeft className="h-4 w-4" /> All {chapters.length} Chapters
            </Button>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-brass">
              Chapter {chapter.num} of {String(chapters.length).padStart(2, '0')}
              {chapter.era ? ` · ${chapter.era}` : ''}
            </span>
          </div>

          <header className="border-b border-hairline/55 pb-7">
            <div className="font-arabic text-3xl text-brass/85 sm:text-4xl">
              {chapter.arabicTitle}
            </div>
            <h1 className="mt-2 font-serif text-[clamp(2.2rem,5.2vw,4rem)] leading-[1.0] tracking-tight text-ivory">
              {chapter.title}
            </h1>
            <p className="mt-2 font-serif text-xl italic text-brass/85">{chapter.subtitle}</p>
            <p className="selectable mt-5 max-w-3xl text-[15.5px] leading-[1.85] text-ivory/90">
              {chapter.summary}
            </p>
          </header>

          <div className="space-y-9">
            {chapter.sections.map((sec, idx) => (
              <section key={sec.heading} className="grid items-start gap-4 md:grid-cols-[1fr_2.4fr] md:gap-10">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-brass">0{idx + 1}</span>
                  <h2 className="mt-1 font-serif text-2xl leading-snug text-ivory">
                    {sec.heading}
                  </h2>
                  {sec.source && (
                    <p className="mt-2 font-mono text-[11px] text-subtle">{sec.source}</p>
                  )}
                </div>

                <div className="min-w-0 space-y-4">
                  {sec.body && (
                    <p className="selectable text-[15px] leading-[1.82] text-ivory/88">{sec.body}</p>
                  )}
                  {sec.bullets && (
                    <ul className="divide-y divide-hairline/40 border-y border-hairline/40">
                      {sec.bullets.map((b) => (
                        <li key={b} className="selectable py-3 text-sm leading-relaxed text-ivory/86">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          {chapter.timeline && (
            <section className="space-y-4 border-t border-hairline/55 pt-8">
              <div className="flex items-center gap-3">
                <span className="h-[1px] w-8 bg-brass/75" />
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                  Chronological Timeline
                </h2>
              </div>

              <div className="relative space-y-0 border-l border-brass/35 pl-6 sm:pl-8">
                {chapter.timeline.map((ev) => (
                  <div key={ev.year + ev.title} className="relative border-b border-hairline/35 py-5 last:border-b-0">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[29px] top-6 h-2.5 w-2.5 rotate-45 border border-brass bg-void sm:-left-[37px]"
                    />
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-brass">{ev.year}</span>
                      <h3 className="font-serif text-2xl text-ivory">{ev.title}</h3>
                    </div>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{ev.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {chapter.quiz && chapter.quiz.length > 0 && (
            <section className="space-y-3 border-t border-hairline/55 pt-8">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
                Quick Recall
              </h2>
              <div className="divide-y divide-hairline/45 border-y border-hairline/45">
                {chapter.quiz.map((item, i) => {
                  const key = `${chapter.id}-${i}`;
                  const open = Boolean(revealedQuiz[key]);
                  return (
                    <button
                      key={key}
                      onClick={() => setRevealedQuiz((p) => ({ ...p, [key]: !p[key] }))}
                      className="w-full py-4 text-left"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-medium text-ivory">{item.q}</span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-brass transition-transform',
                            open && 'rotate-180'
                          )}
                        />
                      </div>
                      {open && (
                        <p className="mt-2.5 border-l-2 border-brass/55 pl-3 text-sm text-sacred">
                          {item.a}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/55 pt-5">
            {prevChapter ? (
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  setSelectedId(prevChapter.id);
                  setRevealedQuiz({});
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <ChevronLeft className="h-4 w-4" /> {prevChapter.num}. {prevChapter.title.split('—')[0].trim()}
              </Button>
            ) : (
              <span />
            )}
            {nextChapter && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSelectedId(nextChapter.id);
                  setRevealedQuiz({});
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {nextChapter.num}. {nextChapter.title.split('—')[0].trim()} <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </nav>
        </motion.article>
      </AnimatePresence>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <EditorialHeader
        eyebrow=""
        title="History & Deen"
        arabicWatermark="التاريخ"
      />

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="history-search"
            name="history-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${chapters.length} chapters — Seerah, Abbasids, Al-Andalus, Mughals, Ottomans, scholars…`}
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex flex-wrap gap-1.5">
          {eras.map((e) => (
            <button
              key={e}
              onClick={() => setEra(e)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                era === e
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {e}
              {e !== 'All' && (
                <span className="ml-1.5 font-mono text-[10px] opacity-75">
                  {chapters.filter((c) => (c.era || 'History') === e).length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Showing <strong className="text-ivory">{filtered.length}</strong> of {chapters.length} encyclopedic chapters
          </span>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-brass">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading full archive…
            </span>
          )}
        </div>
      </div>

      <div className="divide-y divide-hairline/45 border-y border-hairline/55">
        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setSelectedId(c.id);
              setRevealedQuiz({});
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group flex w-full flex-col justify-between gap-2 px-2 py-5 text-left transition-colors hover:bg-brass/[0.04] sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="flex min-w-0 items-start gap-4 sm:items-center">
              <span className="mt-1 w-7 shrink-0 font-mono text-[11px] text-brass sm:mt-0">
                {c.num}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-serif text-2xl leading-tight text-ivory transition-transform duration-200 group-hover:translate-x-1">
                    {c.title}
                  </span>
                  {c.era && (
                    <span className="rounded-full border border-hairline/70 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-subtle">
                      {c.era}
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                  {c.subtitle}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-4 pl-11 sm:pl-0">
              <span className="font-arabic text-2xl leading-none text-brass/80 group-hover:text-brass">
                {c.arabicTitle}
              </span>
              <span className="font-mono text-sm text-subtle transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brass">
                →
              </span>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
