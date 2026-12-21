'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { ISLAMIC_HISTORY_CHAPTERS } from '@/lib/islamic-history';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { CraftTabs } from '@/components/ui/CraftTabs';
import { cn } from '@/lib/utils';

export default function KnowledgePage() {
  const [chapterId, setChapterId] = useState(ISLAMIC_HISTORY_CHAPTERS[0].id);
  const [revealedQuiz, setRevealedQuiz] = useState<Record<string, boolean>>({});

  const chapter =
    ISLAMIC_HISTORY_CHAPTERS.find((c) => c.id === chapterId) ||
    ISLAMIC_HISTORY_CHAPTERS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <EditorialHeader
        eyebrow="10 Encyclopedic Chapters · Foundations · Prophets · Seerah · Qur’an · Women Scholars · Golden Age · Aqeedah"
        title="History & Deen"
        arabicWatermark="التاريخ"
      />

      {/* Shared-Element Chapter Rail */}
      <CraftTabs
        layoutKey="history-chapters"
        value={chapterId}
        onChange={(id) => {
          setChapterId(id);
          setRevealedQuiz({});
        }}
        items={ISLAMIC_HISTORY_CHAPTERS.map((c) => ({
          id: c.id,
          label: `${c.num} · ${c.title.split(':')[0]}`,
        }))}
      />

      {/* Open Editorial Monograph (Zero SaaS Box Soup!) */}
      <AnimatePresence mode="wait">
        <motion.article
          key={chapter.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-10"
        >
          {/* Chapter Masthead */}
          <header className="relative border-b border-hairline/55 pb-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <span className="font-mono text-xs tracking-[0.22em] text-brass">
                CHAPTER {chapter.num} OF {String(ISLAMIC_HISTORY_CHAPTERS.length).padStart(2, '0')}
              </span>
              <span className="font-arabic text-3xl text-brass/85">{chapter.arabicTitle}</span>
            </div>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,5vw,3.9rem)] leading-[1.02] tracking-tight text-ivory">
              {chapter.title}
            </h2>
            <p className="mt-2 font-serif text-xl italic text-brass/85">{chapter.subtitle}</p>
            <p className="mt-5 max-w-3xl text-[15.5px] leading-[1.85] text-ivory/90">
              {chapter.summary}
            </p>
          </header>

          {/* Editorial Sections separated by Hairlines */}
          <div className="space-y-9">
            {chapter.sections.map((sec, idx) => (
              <section key={sec.heading} className="grid items-start gap-4 md:grid-cols-[1fr_2.4fr] md:gap-10">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-brass">0{idx + 1}</span>
                  <h3 className="mt-1 font-serif text-2xl leading-snug text-ivory">
                    {sec.heading}
                  </h3>
                  {sec.source && (
                    <p className="mt-2 font-mono text-[11px] text-subtle">{sec.source}</p>
                  )}
                </div>

                <div className="min-w-0 space-y-4">
                  <p className="selectable text-[15px] leading-[1.82] text-ivory/88">{sec.body}</p>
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

          {/* Interactive Chronological Seerah Timeline */}
          {chapter.timeline && (
            <section className="space-y-4 border-t border-hairline/55 pt-8">
              <div className="flex items-center gap-3">
                <span className="h-[1px] w-8 bg-brass/75" />
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                  Chronological Timeline
                </h3>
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
                      <h4 className="font-serif text-2xl text-ivory">{ev.title}</h4>
                    </div>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{ev.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Optional Gentle Self-Check */}
          {chapter.quiz && chapter.quiz.length > 0 && (
            <section className="space-y-3 border-t border-hairline/55 pt-8">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
                Quick Recall
              </h3>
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
        </motion.article>
      </AnimatePresence>
    </motion.div>
  );
}
