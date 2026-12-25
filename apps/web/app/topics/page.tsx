'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Bookmark, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, Loader2, Search, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { DEEN_TOPICS } from '@/lib/deen-topics';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TopicSection {
  heading: string;
  body?: string;
  points?: string[];
  source?: string;
}

interface RichTopic {
  id: string;
  num: string;
  category: string;
  title: string;
  arabicTitle: string;
  tagline: string;
  readMinutes?: number;
  summary: string;
  keyQuote?: { arabic: string; translation: string; source: string };
  keyVerseOrHadith?: { arabic: string; translation: string; source: string };
  sections: TopicSection[];
  mythsVsFacts?: { myth: string; fact: string }[];
  faqs?: { q: string; a: string }[];
  reflection?: string;
  relatedHref?: string;
  relatedLabel?: string;
}

const BOOKMARK_KEY = 'alisha_saved_topics_v1';

const FALLBACK_TOPICS: RichTopic[] = DEEN_TOPICS.map((t) => ({
  ...t,
  keyQuote: t.keyVerseOrHadith,
  readMinutes: 5,
}));

export default function DeenTopicsPage() {
  const [topics, setTopics] = useState<RichTopic[]>(FALLBACK_TOPICS);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BOOKMARK_KEY);
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {
      // ignore
    }

    let cancelled = false;
    fetch('/data/topics/index.json')
      .then((r) => r.json())
      .then(async (idx: { packs: string[] }) => {
        const chunks = await Promise.all(
          idx.packs.map((p) =>
            fetch(`/data/topics/${p}`)
              .then((r) => (r.ok ? r.json() : []))
              .catch(() => [])
          )
        );
        const merged: RichTopic[] = chunks.flat();
        if (!cancelled && merged.length > 0) {
          merged.sort((a, b) => Number(a.num) - Number(b.num));
          setTopics(merged);
          const qTopic = new URLSearchParams(window.location.search).get('topic');
          if (qTopic && merged.some((t) => t.id === qTopic)) setSelectedId(qTopic);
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

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      toast(next.includes(id) ? 'Saved topic' : 'Removed from saved');
      return next;
    });
  };

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(topics.map((t) => t.category)));
    return ['All', ...uniq];
  }, [topics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter((t) => {
      if (savedOnly && !savedIds.includes(t.id)) return false;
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
        ) ||
        (t.mythsVsFacts || []).some((m) => m.myth.toLowerCase().includes(q) || m.fact.toLowerCase().includes(q)) ||
        (t.faqs || []).some((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
      );
    });
  }, [category, query, savedIds, savedOnly, topics]);

  const selectedIdx = useMemo(
    () => topics.findIndex((t) => t.id === selectedId),
    [selectedId, topics]
  );
  const selectedTopic = selectedIdx >= 0 ? topics[selectedIdx] : null;
  const prevTopic = selectedIdx > 0 ? topics[selectedIdx - 1] : null;
  const nextTopic = selectedIdx >= 0 && selectedIdx < topics.length - 1 ? topics[selectedIdx + 1] : null;

  if (selectedTopic) {
    const quote = selectedTopic.keyQuote || selectedTopic.keyVerseOrHadith;
    const isSaved = savedIds.includes(selectedTopic.id);
    return (
      <motion.article
        key={selectedTopic.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className="space-y-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline/55 pb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <ArrowLeft className="h-4 w-4" /> All {topics.length} Topics
          </Button>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-brass">
              {selectedTopic.num} / {topics.length} · {selectedTopic.category}
            </span>
            <button
              onClick={() => toggleSave(selectedTopic.id)}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full border border-hairline/70 transition-colors hover:border-brass/60',
                isSaved ? 'bg-brass/18 text-brass' : 'text-muted hover:text-ivory'
              )}
              aria-label="Save topic"
            >
              <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} />
            </button>
          </div>
        </div>

        <header className="space-y-3">
          <div className="font-arabic text-3xl text-brass/85 sm:text-4xl">
            {selectedTopic.arabicTitle}
          </div>
          <h1 className="font-serif text-[clamp(2.3rem,5.8vw,4.2rem)] leading-[0.98] tracking-[-0.02em] text-ivory">
            {selectedTopic.title}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-muted">
            {selectedTopic.summary}
          </p>
          {selectedTopic.readMinutes && (
            <div className="font-mono text-[11px] text-subtle">
              ~{selectedTopic.readMinutes} min read · Verified Qur’an &amp; Sahih Hadith references
            </div>
          )}
        </header>

        {quote && (
          <CraftSurface className="space-y-3 rounded-3xl p-6 sm:p-8">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-brass">
              Anchor Revelation · {quote.source}
            </div>
            <p className="font-arabic-script selectable text-right text-2xl leading-[2.15] text-ivory sm:text-3xl" dir="rtl">
              {quote.arabic}
            </p>
            <p className="selectable font-serif text-xl leading-snug text-ivory/95 sm:text-2xl">
              “{quote.translation}”
            </p>
          </CraftSurface>
        )}

        <div className="divide-y divide-hairline/45 border-y border-hairline/45">
          {selectedTopic.sections.map((sec) => (
            <section key={sec.heading} className="space-y-3 py-6">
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
                <ul className="max-w-3xl space-y-2.5 pt-1">
                  {sec.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-sm leading-relaxed text-ivory/88">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Myths vs Authentic Facts */}
        {selectedTopic.mythsVsFacts && selectedTopic.mythsVsFacts.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-brass">
              <ShieldAlert className="h-3.5 w-3.5" /> Common Myths vs Authentic Facts
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {selectedTopic.mythsVsFacts.map((item) => (
                <div key={item.myth} className="instrument-card space-y-2 rounded-2xl p-5 text-sm">
                  <div className="text-xs text-danger">
                    <strong>Myth:</strong> {item.myth}
                  </div>
                  <div className="border-t border-hairline/40 pt-2 text-ivory/90">
                    <strong className="text-sacred">Fact:</strong> {item.fact}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FAQs */}
        {selectedTopic.faqs && selectedTopic.faqs.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-brass">
              <HelpCircle className="h-3.5 w-3.5" /> Common Questions
            </div>
            <div className="divide-y divide-hairline/45 border-y border-hairline/45">
              {selectedTopic.faqs.map((faq) => (
                <div key={faq.q} className="space-y-1.5 py-4">
                  <div className="font-semibold text-ivory">{faq.q}</div>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Reflection + Related Link */}
        {selectedTopic.reflection && (
          <section className="space-y-4 rounded-3xl border border-brass/35 bg-brass/[0.06] p-6">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-brass">
              Quiet Reflection
            </div>
            <p className="font-serif text-2xl leading-snug text-ivory">
              {selectedTopic.reflection}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {selectedTopic.relatedHref && selectedTopic.relatedLabel && (
                <Link href={selectedTopic.relatedHref}>
                  <Button variant="primary" size="sm">
                    <BookOpen className="h-3.5 w-3.5" /> {selectedTopic.relatedLabel}
                  </Button>
                </Link>
              )}
              <Button variant="outline" size="sm" onClick={() => toggleSave(selectedTopic.id)}>
                <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current text-brass')} />
                {isSaved ? 'Saved' : 'Bookmark Topic'}
              </Button>
            </div>
          </section>
        )}

        {/* Prev / Next Chapter Navigation */}
        <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/55 pt-5">
          {prevTopic ? (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setSelectedId(prevTopic.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <ChevronLeft className="h-4 w-4" /> {prevTopic.num}. {prevTopic.title.split('—')[0].trim()}
            </Button>
          ) : (
            <span />
          )}
          {nextTopic && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedId(nextTopic.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              {nextTopic.num}. {nextTopic.title.split('—')[0].trim()} <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </nav>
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
        eyebrow=""
        title="Deen & Life"
        arabicWatermark="الدين والحياة"
        rightSlot={
          <Button
            variant={savedOnly ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setSavedOnly((v) => !v)}
          >
            <Bookmark className={cn('h-3.5 w-3.5', savedOnly && 'fill-current')} />
            Saved ({savedIds.length})
          </Button>
        }
      />

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="topics-search"
            name="topics-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${topics.length} chapters — marriage, jinn, jannah, prophets, fiqh, career, healing…`}
            className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex flex-wrap gap-1.5">
          {categories.map((c) => (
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
              {c !== 'All' && (
                <span className="ml-1.5 font-mono text-[10px] opacity-75">
                  {topics.filter((t) => t.category === c).length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Showing <strong className="text-ivory">{filtered.length}</strong> of {topics.length} offline chapters
          </span>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-brass">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading full library…
            </span>
          )}
        </div>
      </div>

      {/* Editorial Index Directory */}
      <div className="divide-y divide-hairline/45 border-y border-hairline/55">
        {filtered.map((t) => {
          const isSaved = savedIds.includes(t.id);
          return (
            <button
              key={t.id}
              onClick={() => {
                setSelectedId(t.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex w-full flex-col justify-between gap-2 px-2 py-5 text-left transition-colors hover:bg-brass/[0.04] sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="flex min-w-0 items-start gap-4 sm:items-center">
                <span className="mt-1 w-7 shrink-0 font-mono text-[11px] text-brass sm:mt-0">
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
                    {isSaved && (
                      <Bookmark className="h-3.5 w-3.5 fill-current text-brass" />
                    )}
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                    {t.tagline}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-4 pl-11 sm:pl-0">
                <span className="font-arabic text-2xl leading-none text-brass/80 group-hover:text-brass">
                  {t.arabicTitle}
                </span>
                <span className="font-mono text-sm text-subtle transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brass">
                  →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
