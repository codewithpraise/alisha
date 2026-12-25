'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Search, Trash2, X } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useI18n } from '@/lib/i18n';
import { ADHKAR_LIBRARY, CURATED_DUAS, LIFE_SITUATIONS } from '@/lib/adhkar-knowledge';
import { EXTRA_SAHIH_DUAS, RABBANA_DUAS } from '@/lib/extra-duas';
import { DEEN_TOPICS } from '@/lib/deen-topics';
import { ASMA_AL_HUSNA } from '@/lib/names-99';
import { fetchSurahMeta } from '@/lib/offline-data';
import { PRESET_LOCATIONS } from '@/lib/salah-engine';
import { cn } from '@/lib/utils';
import type { SurahMeta } from '@/lib/types';

interface SearchEntry {
  id: string;
  kind: 'Page' | 'Surah' | 'Dua' | 'Adhkar' | '99 Names' | 'Masail' | 'Misconception' | 'Topic' | 'History' | 'Situation' | 'Location';
  title: string;
  subtitle: string;
  badge?: string;
  searchText: string;
  action: () => void;
}

interface DynamicArchiveItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  searchText: string;
  kind: 'Masail' | 'Misconception' | 'Topic' | 'History';
  href: string;
}

const RECENT_KEY = 'alisha_recent_searches_v1';

function scoreMatch(entry: SearchEntry, qRaw: string): number {
  const q = qRaw.trim().toLowerCase();
  if (!q) return 0;
  const title = entry.title.toLowerCase();
  const sub = entry.subtitle.toLowerCase();
  const all = entry.searchText.toLowerCase();

  if (title === q) return 1000;
  if (title.startsWith(q)) return 850;
  if (new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) return 720;
  if (title.includes(q)) return 620;
  if (entry.badge && entry.badge.includes(qRaw.trim())) return 600;
  if (sub.startsWith(q)) return 460;
  if (sub.includes(q)) return 360;
  if (all.includes(q)) return 220;

  // Multi-word AND matching
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => all.includes(w))) {
    const titleHits = words.filter((w) => title.includes(w)).length;
    return 180 + titleHits * 90;
  }
  return 0;
}

export function CommandPalette() {
  const { searchOpen, setSearchOpen, settings, updateSettings } = useApp();
  const { t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('All');
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [archiveItems, setArchiveItems] = useState<DynamicArchiveItem[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    if (!searchOpen) return;
    try {
      setRecents(JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]'));
    } catch {
      setRecents([]);
    }
    if (surahs.length === 0) {
      fetchSurahMeta().then(setSurahs).catch(() => {});
    }
    if (archiveItems.length === 0) {
      Promise.all([
        fetch('/data/masail/index.json')
          .then((r) => r.json())
          .then(async (idx: { packs: string[]; misconceptionsPack: string }) => {
            const [packs, myths] = await Promise.all([
              Promise.all(idx.packs.map((p) => fetch(`/data/masail/${p}`).then((r) => (r.ok ? r.json() : [])).catch(() => []))),
              fetch(`/data/masail/${idx.misconceptionsPack}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
            ]);
            const mItems: DynamicArchiveItem[] = packs.flat().map((m: { id: string; cat: string; q: string; hanafi: string; proof: string }) => ({
              id: `ms-${m.id}`,
              kind: 'Masail' as const,
              title: m.q,
              subtitle: m.cat,
              searchText: `${m.q} ${m.cat} ${m.hanafi} ${m.proof}`,
              href: `/masail?tab=masail&q=${encodeURIComponent(m.q.slice(0, 28))}`,
            }));
            const mythItems: DynamicArchiveItem[] = myths.map((my: { id: string; cat: string; myth: string; ruling: string; proof: string }) => ({
              id: `my-${my.id}`,
              kind: 'Misconception' as const,
              title: my.myth,
              subtitle: `Myth vs Ruling · ${my.cat}`,
              searchText: `${my.myth} ${my.ruling} ${my.cat} ${my.proof}`,
              href: `/masail?tab=misconceptions&q=${encodeURIComponent(my.myth.slice(0, 28))}`,
            }));
            return [...mItems, ...mythItems];
          })
          .catch(() => [] as DynamicArchiveItem[]),
        fetch('/data/topics/index.json')
          .then((r) => r.json())
          .then(async (idx: { packs: string[] }) => {
            const packs = await Promise.all(idx.packs.map((p) => fetch(`/data/topics/${p}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])));
            return packs.flat().map((t: { id: string; num: string; title: string; tagline: string; category: string; arabicTitle?: string }) => ({
              id: `tp-${t.id}`,
              kind: 'Topic' as const,
              title: t.title,
              subtitle: `${t.category} · ${t.tagline}`,
              badge: t.arabicTitle,
              searchText: `${t.num} ${t.title} ${t.tagline} ${t.category} ${t.arabicTitle || ''}`,
              href: `/topics?topic=${encodeURIComponent(t.id)}`,
            }));
          })
          .catch(() => [] as DynamicArchiveItem[]),
        fetch('/data/history/index.json')
          .then((r) => r.json())
          .then(async (idx: { packs: string[] }) => {
            const packs = await Promise.all(idx.packs.map((p) => fetch(`/data/history/${p}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])));
            return packs.flat().map((c: { id: string; num: string; title: string; subtitle: string; era?: string; arabicTitle?: string }) => ({
              id: `hs-${c.id}`,
              kind: 'History' as const,
              title: c.title,
              subtitle: `${c.era || 'History'} · ${c.subtitle}`,
              badge: c.arabicTitle,
              searchText: `${c.num} ${c.title} ${c.subtitle} ${c.era || ''} ${c.arabicTitle || ''}`,
              href: `/knowledge?chapter=${encodeURIComponent(c.id)}`,
            }));
          })
          .catch(() => [] as DynamicArchiveItem[]),
      ]).then(([ms, tp, hs]) => {
        setArchiveItems([...ms, ...tp, ...hs]);
      });
    }
  }, [searchOpen, surahs.length, archiveItems.length]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const recordRecent = (qStr: string) => {
    const clean = qStr.trim();
    if (clean.length < 2) return;
    setRecents((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const entries = useMemo<SearchEntry[]>(() => {
    const go = (href: string, term?: string) => {
      if (term) recordRecent(term);
      setSearchOpen(false);
      router.push(href);
    };

    const pages: SearchEntry[] = [
      { id: 'p-home', kind: 'Page', title: 'Today', subtitle: 'Daily dashboard, Daily Ayah & Hadith', searchText: 'today home dashboard daily ayah hadith', action: () => go('/', 'Today') },
      { id: 'p-salah', kind: 'Page', title: 'Salah', subtitle: 'Prayer times, 4-Madhhab filter, Qibla & Qaza', searchText: 'salah prayer times qaza qibla hanafi shafi maliki hanbali isha witr', action: () => go('/salah', 'Salah') },
      { id: 'p-quran', kind: 'Page', title: 'Al-Qur’an', subtitle: '114 Surahs, Uthmani & Indo-Pak, Mushaf, Tajweed & Tafsirs', searchText: 'quran surah ayah mushaf tafsir tajweed indopak uthmani', action: () => go('/quran', 'Al-Qur’an') },
      { id: 'p-qiraat', kind: 'Page', title: 'Qira’at & Talaffuz', subtitle: '17 Makharij, Tajweed rules, 10 Qira’at & voice mirror', searchText: 'qiraat qirah talaffuz makharij tajweed sujud tilawah pronunciation', action: () => go('/qiraat', 'Qira’at') },
      { id: 'p-masail', kind: 'Page', title: 'Masail of Deen', subtitle: '61 verified rulings, 30 misconceptions & Zakat calculator', searchText: 'masail fiqh rulings wudu zakat calculator sujud sahw travel qasr janazah myths misconceptions', action: () => go('/masail', 'Masail') },
      { id: 'p-masail-zakat', kind: 'Page', title: 'Zakat Calculator (Offline)', subtitle: 'Hanafi 612.36 g silver & 87.48 g gold nisab calculator', searchText: 'zakat calculator nisab silver gold debts', action: () => go('/masail?tab=zakat', 'Zakat Calculator') },
      { id: 'p-masail-guides', kind: 'Page', title: 'Sujud as-Sahw & Qasr Guides', subtitle: 'Step-by-step travel prayer & forgetfulness prostration', searchText: 'sujud sahw qasr travel prayer guide', action: () => go('/masail?tab=guides', 'Sujud as-Sahw') },
      { id: 'p-qiraat-makharij', kind: 'Page', title: '17 Makharij & Pronunciation', subtitle: 'Articulation points & offline voice mirror', searchText: 'makharij pronunciation talaffuz voice mirror', action: () => go('/qiraat?tab=makharij', 'Makharij') },
      { id: 'p-qiraat-sujud', kind: 'Page', title: '15 Sujud at-Tilawah Verses', subtitle: 'Complete list of Qur’anic prostration verses', searchText: 'sujud tilawah prostration verses', action: () => go('/qiraat?tab=sujud', 'Sujud at-Tilawah') },
      { id: 'p-dhikr', kind: 'Page', title: 'Adhkar & Tasbih', subtitle: 'Soothing ripple counter, Arabic roots & perspectives', searchText: 'adhkar dhikr tasbih counter istighfar', action: () => go('/dhikr', 'Adhkar') },
      { id: 'p-duas', kind: 'Page', title: 'Duas', subtitle: 'Rizq, Beauty, Noor, 40 Rabbana & Hisn al-Muslim', searchText: 'duas supplications rizq noor beauty height rabbana hisn', action: () => go('/duas', 'Duas') },
      { id: 'p-hadith', kind: 'Page', title: 'Hadith Library', subtitle: '37,000+ offline narrations & explained collections', searchText: 'hadith bukhari muslim riyad salihin tirmidhi', action: () => go('/hadith', 'Hadith') },
      { id: 'p-names', kind: 'Page', title: '99 Names of Allah', subtitle: 'Asma al-Husna with meanings & counter', searchText: '99 names asma husna allah', action: () => go('/names', '99 Names') },
      { id: 'p-cal', kind: 'Page', title: 'Calendar & Fasts', subtitle: 'Hijri calendar, Ramadan, Sha’ban & special adhkar', searchText: 'calendar hijri fast ramadan shawwal shaban', action: () => go('/calendar', 'Calendar') },
      { id: 'p-topics', kind: 'Page', title: 'Deen & Life', subtitle: '81 deep offline chapters across life, creed & ethics', searchText: 'topics deen life marriage jinn angels jannah afterlife bioethics', action: () => go('/topics', 'Deen & Life') },
      { id: 'p-knowledge', kind: 'Page', title: 'History & Zero-to-Alim', subtitle: '58 chapters: Glossary, Viral Quotes, Seerah, 24 Fallacies & Alim track', searchText: 'history seerah caliphates fallacies zero to alim comparative religion glossary sunnah checklist', action: () => go('/knowledge', 'History & Deen') },
      ...(settings.showWomensFiqh !== false
        ? [{ id: 'p-purity', kind: 'Page' as const, title: 'Purity & Women', subtitle: 'Hayd, Nifas, pain relief & pregnancy guide', searchText: 'purity women period hayd nifas pregnancy pain relief', action: () => go('/purity', 'Purity') }]
        : []),
      { id: 'p-tasks', kind: 'Page', title: 'Daily Tasks', subtitle: 'Salah-window planner & opaque Focus Studio', searchText: 'tasks focus timer planner', action: () => go('/tasks', 'Tasks') },
      { id: 'p-muh', kind: 'Page', title: 'Muhasabah & Akhlaq', subtitle: 'Private self-reflection & character log', searchText: 'muhasabah akhlaq reflection journal', action: () => go('/muhasabah', 'Muhasabah') },
      { id: 'p-sak', kind: 'Page', title: 'Sakinah', subtitle: 'Slow breathing & calm reflection', searchText: 'sakinah breathing calm anxiety', action: () => go('/sakinah', 'Sakinah') },
      { id: 'p-prog', kind: 'Page', title: 'Progress & Analytics', subtitle: '365-day heatmap, streaks & yearly trends', searchText: 'progress analytics heatmap streak stats', action: () => go('/progress', 'Progress') },
      { id: 'p-set', kind: 'Page', title: 'Settings', subtitle: 'Themes, fonts, ink colors, updates, alerts & backups', searchText: 'settings theme baby pink font color update version gender notification vibration', action: () => go('/settings', 'Settings') },
    ];

    const surahItems: SearchEntry[] = surahs.map((s) => ({
      id: `s-${s.id}`,
      kind: 'Surah',
      title: `${s.id}. ${s.nameSimple}`,
      subtitle: `${s.englishTitle} · ${s.versesCount} ayahs`,
      badge: s.nameArabic,
      searchText: `${s.id} surah ${s.nameSimple} ${s.englishTitle} ${s.nameArabic}`,
      action: () => go(`/quran?surah=${s.id}`, s.nameSimple),
    }));

    const allDuas = [...CURATED_DUAS, ...RABBANA_DUAS, ...EXTRA_SAHIH_DUAS];
    const duaItems: SearchEntry[] = allDuas.map((d) => ({
      id: `d-${d.id}`,
      kind: 'Dua',
      title: d.title,
      subtitle: `${d.categoryName} · ${d.sourceReference}`,
      searchText: `${d.title} ${d.categoryName} ${d.transliteration} ${d.translation} ${d.sourceReference}`,
      action: () => go(`/duas?q=${encodeURIComponent(d.title.slice(0, 26))}`, d.title),
    }));

    const dhikrItems: SearchEntry[] = ADHKAR_LIBRARY.map((d) => ({
      id: `dh-${d.id}`,
      kind: 'Adhkar',
      title: d.transliteration,
      subtitle: d.benefitsCategory,
      badge: d.rootLetters,
      searchText: `${d.transliteration} ${d.translation} ${d.benefitsCategory} ${d.rootLetters}`,
      action: () => go(`/dhikr?id=${d.id}`, d.transliteration),
    }));

    const nameItems: SearchEntry[] = ASMA_AL_HUSNA.map((n) => ({
      id: `n-${n.num}`,
      kind: '99 Names',
      title: `${n.num}. ${n.en} — ${n.meaning}`,
      subtitle: n.cat,
      badge: n.ar,
      searchText: `${n.num} ${n.en} ${n.meaning} ${n.cat} ${n.callUpon} ${n.ar}`,
      action: () => go(`/names?q=${encodeURIComponent(n.en)}`, n.en),
    }));

    const dynamicTopics = archiveItems.some((a) => a.kind === 'Topic');
    const topicItems: SearchEntry[] = dynamicTopics
      ? []
      : DEEN_TOPICS.map((t) => ({
          id: `t-${t.id}`,
          kind: 'Topic',
          title: t.title,
          subtitle: t.category,
          badge: t.arabicTitle,
          searchText: `${t.title} ${t.tagline} ${t.category} ${t.arabicTitle}`,
          action: () => go('/topics', t.title),
        }));

    const dynamicEntries: SearchEntry[] = archiveItems.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      subtitle: a.subtitle,
      badge: a.badge,
      searchText: a.searchText,
      action: () => go(a.href, a.title),
    }));

    const sitItems: SearchEntry[] = LIFE_SITUATIONS.map((sit) => ({
      id: `sit-${sit.id}`,
      kind: 'Situation',
      title: sit.label,
      subtitle: sit.prompt,
      searchText: `${sit.label} ${sit.prompt}`,
      action: () => go(`/dhikr?situation=${sit.id}`, sit.label),
    }));

    const locItems: SearchEntry[] = PRESET_LOCATIONS.map((loc) => ({
      id: `loc-${loc.label}`,
      kind: 'Location',
      title: loc.label,
      subtitle: `${loc.lat.toFixed(2)}°, ${loc.lon.toFixed(2)}°`,
      searchText: `location city ${loc.label}`,
      action: () => {
        recordRecent(loc.label);
        updateSettings({ ...settings, location: { ...loc, updatedAt: new Date().toISOString() } });
        setSearchOpen(false);
      },
    }));

    return [...pages, ...surahItems, ...dynamicEntries, ...duaItems, ...dhikrItems, ...nameItems, ...topicItems, ...sitItems, ...locItems];
  }, [archiveItems, router, setSearchOpen, settings, surahs, updateSettings]);

  const ranked = useMemo(() => {
    const pool = kindFilter === 'All' ? entries : entries.filter((e) => e.kind === kindFilter);
    if (!query.trim()) {
      return pool.filter((e) => e.kind === 'Page').slice(0, 12);
    }
    return pool
      .map((e) => ({ entry: e, score: scoreMatch(e, query) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((x) => x.entry);
  }, [entries, kindFilter, query]);

  if (!searchOpen) return null;

  const kinds = ['All', 'Page', 'Surah', 'Masail', 'Misconception', 'Dua', 'Adhkar', 'Topic', 'History', '99 Names', 'Situation', 'Location'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh] backdrop-blur-md sm:px-4"
      style={{ backgroundColor: 'rgb(var(--bg-rgb) / 0.82)' }}
      onClick={() => setSearchOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search أَلِيشَا"
        data-lenis-prevent
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-hairline/85 shadow-dock"
        style={{ backgroundColor: 'rgb(var(--surface-rgb))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline/60 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-brass" />
          <input
            id="cmd-search-input"
            name="cmd-search-input"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && ranked.length > 0) {
                recordRecent(query);
                ranked[0].action();
              }
            }}
            placeholder={t('searchPlaceholder')}
            className="w-full bg-transparent text-sm text-ivory placeholder:text-subtle focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-full px-2 py-0.5 text-[11px] text-muted hover:text-ivory"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-full p-1 text-muted hover:bg-raised hover:text-ivory"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-hairline/45 px-3 py-2">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={cn(
                'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                kindFilter === k
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline/70 text-muted hover:text-ivory'
              )}
            >
              {k}
            </button>
          ))}
        </div>

        <div data-lenis-prevent className="max-h-[60vh] overflow-y-auto overscroll-contain p-2.5 text-sm">
          {/* Persistent Recent Searches */}
          {!query.trim() && recents.length > 0 && (
            <div className="mb-3 px-1">
              <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-mono uppercase tracking-wider text-subtle">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {t('recentSearches')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRecents([]);
                    try { window.localStorage.removeItem(RECENT_KEY); } catch {}
                  }}
                  className="inline-flex items-center gap-1 text-[10px] hover:text-danger"
                >
                  <Trash2 className="h-3 w-3" /> {t('clear')}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recents.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setQuery(r)}
                    className="rounded-full border border-hairline bg-raised/70 px-3 py-1 text-xs text-ivory transition-colors hover:border-brass/60 hover:text-brass"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && (
            <div className="mb-1 px-2 text-[10.5px] font-mono uppercase tracking-wider text-brass">
              {t('topMatches')} ({ranked.length})
            </div>
          )}

          {ranked.length === 0 ? (
            <div className="py-10 text-center text-muted">{t('noResults')}</div>
          ) : (
            <div className="space-y-0.5">
              {ranked.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (query.trim()) recordRecent(query);
                    item.action();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-raised"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ivory">{item.title}</span>
                      <span className="rounded-full border border-hairline/70 px-2 py-0.5 font-mono text-[9.5px] uppercase text-subtle">
                        {item.kind}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted">{item.subtitle}</div>
                  </div>
                  {item.badge && (
                    <span className="shrink-0 font-arabic text-base text-brass">{item.badge}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
