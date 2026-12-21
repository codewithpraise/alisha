'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { DEEN_TOPICS, type DeenTopic } from '@/lib/deen-topics';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const CATEGORIES: ('All' | DeenTopic['category'])[] = [
  'All',
  'Family & Life',
  'The Unseen',
  'The Afterlife',
  'Heart & Ethics',
];

export default function DeenTopicsPage() {
  const [category, setCategory] = useState<'All' | DeenTopic['category']>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedTopic = useMemo(
    () => DEEN_TOPICS.find((t) => t.id === selectedId) || null,
    [selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEEN_TOPICS.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            (s.body || '').toLowerCase().includes(q) ||
            (s.points || []).some((pt) => pt.toLowerCase().includes(q))
        )
      );
    });
  }, [category, query]);

  if (selectedTopic) {
    return (
      <motion.article
        key={selectedTopic.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline/55 pb-4">
          <Button variant="ghost" size="sm" onClick={() => { setSelectedId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <ArrowLeft className="h-4 w-4" /> All Deen &amp; Life Topics
          </Button>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-brass">
            {selectedTopic.num} · {selectedTopic.category}
          </span>
        </div>

        <header className="space-y-3">
          <div className="font-arabic text-3xl text-brass/85 sm:text-4xl">
            {selectedTopic.arabicTitle}
          </div>
          <h1 className="font-serif text-[clamp(2.5rem,6vw,4.4rem)] leading-[0.98] tracking-[-0.02em] text-ivory">
            {selectedTopic.title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted">
            {selectedTopic.summary}
          </p>
        </header>

        {/* Anchor Verse / Hadith */}
        <CraftSurface className="space-y-3 rounded-3xl p-6 sm:p-8">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-brass">
            Anchor Revelation · {selectedTopic.keyVerseOrHadith.source}
          </div>
          <p className="font-arabic-script selectable text-right text-2xl leading-[2.1] text-ivory sm:text-3xl" dir="rtl">
            {selectedTopic.keyVerseOrHadith.arabic}
          </p>
          <p className="selectable font-serif text-xl leading-snug text-ivory/95 sm:text-2xl">
            “{selectedTopic.keyVerseOrHadith.translation}”
          </p>
        </CraftSurface>

        {/* Open-Editorial Deep Dive Sections */}
        <div className="divide-y divide-hairline/45 border-y border-hairline/45">
          {selectedTopic.sections.map((sec) => (
            <section key={sec.heading} className="py-6 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl text-ivory sm:text-3xl">{sec.heading}</h2>
                {sec.source && (
                  <span className="font-mono text-[11px] text-brass/90">{sec.source}</span>
                )}
              </div>
              {sec.body && (
                <p className="selectable max-w-3xl text-[15px] leading-relaxed text-ivory/88">
                  {sec.body}
                </p>
              )}
              {sec.points && (
                <ul className="space-y-2 pt-1 max-w-3xl">
                  {sec.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-sm leading-relaxed text-ivory/88">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Reflection Prompt + Related Link */}
        <section className="space-y-4 rounded-3xl border border-brass/35 bg-brass/[0.06] p-6">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-brass">
            Quiet Muhasabah
          </div>
          <p className="font-serif text-2xl leading-snug text-ivory">
            {selectedTopic.reflection}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {selectedTopic.relatedHref && selectedTopic.relatedLabel && (
              <Link href={selectedTopic.relatedHref}>
                <Button variant="primary" size="sm">
                  <BookOpen className="h-3.5 w-3.5" /> {selectedTopic.relatedLabel}
                </Button>
              </Link>
            )}
            <Button variant="outline" size="sm" onClick={() => { setSelectedId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              Browse Other Topics
            </Button>
          </div>
        </section>
      </motion.article>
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
        eyebrow="Authentic life guidance — Marriage, Children, Jinn, Angels, Jannah, Jahannam & Character"
        title="Deen & Life"
        arabicWatermark="الدين والحياة"
      />

      {/* Search + Category Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="topics-search"
            name="topics-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search marriage, children, jinn, evil eye, angels, jannah, jahannam, rizq, grief…"
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                category === c
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Index Directory (Open anti-card-soup hairline rows on mobile/desktop!) */}
      <div className="divide-y divide-hairline/45 border-y border-hairline/55">
        {filtered.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setSelectedId(t.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group flex w-full flex-col justify-between gap-2 px-2 py-5 text-left transition-colors hover:bg-brass/[0.04] sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="flex min-w-0 items-start gap-4 sm:items-center">
              <span className="mt-1 w-6 shrink-0 font-mono text-[11px] text-brass sm:mt-0">
                {t.num}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-serif text-2xl leading-tight text-ivory transition-transform duration-200 group-hover:translate-x-1">
                    {t.title}
                  </span>
                  <span className="rounded-full border border-hairline/70 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-subtle">
                    {t.category}
                  </span>
                </div>
                <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                  {t.tagline}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-4 pl-10 sm:pl-0">
              <span className="font-arabic text-2xl leading-none text-brass/80 group-hover:text-brass">
                {t.arabicTitle}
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
