'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Drawer } from 'vaul';
import { motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchSurahMeta,
  fetchSurahVerses,
  fetchTafsir,
  fetchTajweedSurah,
  fetchTransliteration,
  getPassageRangeForAyah,
  type TafsirEdition,
} from '@/lib/offline-data';
import {
  ARABIC_FONTS,
  TAJWEED_LEGEND,
  TajweedText,
} from '@/components/quran/TajweedText';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { FIRDAUS_VERSES, SPECIAL_VIRTUES } from '@/lib/adhkar-knowledge';
import {
  loadLastRead,
  loadQuranBookmarks,
  loadRoutineChecks,
  loadSettings,
  saveLastRead,
  saveSettings,
  toggleQuranBookmark,
  toggleRoutineCheck,
} from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, toArabicDigits } from '@/lib/utils';
import type { ArabicFontId, AyahItem, SurahMeta } from '@/lib/types';

const ESSENTIAL_IDS = [67, 36, 18, 55, 56, 1, 2, 94, 112, 113, 114];

const ROUTINE_PLANNER = [
  { id: 'mulk_night', title: 'Nightly Protection — Surah Al-Mulk', surah: 67, ayah: 1, note: '30 verses before sleep (Tirmidhi 2891).' },
  { id: 'kursi_salah', title: 'Post-Salah Shield — Ayat al-Kursi (2:255)', surah: 2, ayah: 255, note: 'After every obligatory prayer & before sleep (Nasa’i al-Kubra 9928).' },
  { id: 'baqarah_last', title: 'Night Sufficiency — Al-Baqarah 2:285–286', surah: 2, ayah: 285, note: 'Closing two verses suffice the believer through the night (Bukhari 5009).' },
  { id: 'kahf_friday', title: 'Friday Light — Surah Al-Kahf', surah: 18, ayah: 1, note: 'Every Jumu’ah (Hakim / Bayhaqi).' },
  { id: 'tri_protect', title: 'Morning & Evening — Al-Mu’awwidhat (112–114)', surah: 112, ayah: 1, note: 'Three times morning and evening (Abu Dawud 5082).' },
];

const ARABIC_SIZES = {
  sm: 'text-2xl sm:text-[28px]',
  md: 'text-[28px] sm:text-[34px]',
  lg: 'text-[34px] sm:text-[42px]',
  xl: 'text-[40px] sm:text-[48px]',
};

function QuranContent() {
  const params = useSearchParams();
  const audio = useQuranAudio();

  const [tab, setTab] = useState<'reader' | 'surahs' | 'virtues' | 'firdaus' | 'planner'>('reader');
  const [meta, setMeta] = useState<SurahMeta[]>([]);
  const [selectedSurah, setSelectedSurah] = useState(67);
  const [verses, setVerses] = useState<AyahItem[]>([]);
  const [tajweedMap, setTajweedMap] = useState<Record<string, string>>({});
  const [mukhtasar, setMukhtasar] = useState<Record<string, string>>({});
  const [maarif, setMaarif] = useState<Record<string, string>>({});
  const [ibnkathir, setIbnkathir] = useState<Record<string, string>>({});
  const [jalalayn, setJalalayn] = useState<Record<string, string>>({});
  const [asbab, setAsbab] = useState<Record<string, string>>({});
  const [expandedContext, setExpandedContext] = useState<Record<number, boolean>>({});
  const [translit, setTranslit] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [routineChecks, setRoutineChecks] = useState<Record<string, boolean>>({});
  const [lastRead, setLastRead] = useState<{ surah: number; ayah: number; name: string } | null>(null);

  const [showTranslit, setShowTranslit] = useState(false);
  const [arabicScale, setArabicScale] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [arabicFont, setArabicFont] = useState<ArabicFontId>('scheherazade');
  const [tajweedColors, setTajweedColors] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Tafsir drawer state (5 offline editions)
  const [tafsirAyah, setTafsirAyah] = useState<AyahItem | null>(null);
  const [tafsirEdition, setTafsirEdition] = useState<TafsirEdition>('mukhtasar');

  const verseRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  useEffect(() => {
    const s = loadSettings();
    setShowTranslit(s.audio.showTransliteration);
    setArabicScale(s.audio.arabicScale);
    setArabicFont(s.audio.arabicFont || 'scheherazade');
    setTajweedColors(s.audio.tajweedColors ?? true);
    setAutoScroll(s.audio.autoScroll ?? true);
    setBookmarks(loadQuranBookmarks());
    setRoutineChecks(loadRoutineChecks());
    setLastRead(loadLastRead());

    fetchSurahMeta().then(setMeta).catch(() => toast.error('Could not load surah index'));

    const qSurah = Number(params.get('surah'));
    if (qSurah >= 1 && qSurah <= 114) {
      setSelectedSurah(qSurah);
      setTab('reader');
    }
  }, [params]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setExpandedContext({});
    Promise.all([
      fetchSurahVerses(selectedSurah),
      fetchTajweedSurah(selectedSurah),
      fetchTafsir('mukhtasar', selectedSurah),
      fetchTafsir('maarif', selectedSurah),
      fetchTafsir('ibnkathir', selectedSurah),
      fetchTafsir('jalalayn', selectedSurah),
      fetchTafsir('asbab', selectedSurah),
    ])
      .then(([v, tj, mk, mf, ik, jl, ab]) => {
        if (cancelled) return;
        setVerses(v);
        setTajweedMap(tj);
        setMukhtasar(mk);
        setMaarif(mf);
        setIbnkathir(ik);
        setJalalayn(jl);
        setAsbab(ab);
        setLoading(false);
        const targetAyah = Number(params.get('ayah'));
        if (targetAyah > 0) {
          setTimeout(() => {
            verseRefs.current.get(targetAyah)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 180);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSurah, params]);

  useEffect(() => {
    if (!showTranslit) return;
    fetchTransliteration(selectedSurah).then(setTranslit).catch(() => {});
  }, [selectedSurah, showTranslit]);

  // Smooth auto-scroll when audio tracks through this surah (respects user toggle)
  useEffect(() => {
    if (autoScroll && audio.isPlaying && audio.surah === selectedSurah) {
      verseRefs.current.get(audio.currentAyah)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [autoScroll, audio.isPlaying, audio.surah, audio.currentAyah, selectedSurah]);

  const activeMeta = useMemo(
    () => meta.find((m) => m.id === selectedSurah),
    [meta, selectedSurah]
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return meta;
    return meta.filter(
      (s) =>
        String(s.id) === q ||
        s.nameSimple.toLowerCase().includes(q) ||
        s.englishTitle.toLowerCase().includes(q) ||
        s.nameArabic.includes(q)
    );
  }, [meta, searchQuery]);

  const openSurah = (id: number, ayah = 1) => {
    setSelectedSurah(id);
    setTab('reader');
    const m = meta.find((x) => x.id === id);
    if (m) {
      saveLastRead(id, ayah, m.nameSimple);
      setLastRead({ surah: id, ayah, name: m.nameSimple });
    }
    if (ayah > 1) {
      setTimeout(() => {
        verseRefs.current.get(ayah)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 280);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCopy = async (ayah: AyahItem) => {
    const text = `${ayah.ar}\n\n${ayah.en}\n— Qur’an ${activeMeta?.nameSimple || selectedSurah} (${selectedSurah}:${ayah.n}), translation by Mufti Taqi Usmani`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${selectedSurah}:${ayah.n}`);
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  const updateAudioPrefs = (
    patch: Partial<{
      showTransliteration: boolean;
      arabicScale: 'sm' | 'md' | 'lg' | 'xl';
      arabicFont: ArabicFontId;
      tajweedColors: boolean;
      autoScroll: boolean;
    }>
  ) => {
    const cur = loadSettings();
    const next = { ...cur, audio: { ...cur.audio, ...patch } };
    saveSettings(next);
    window.dispatchEvent(new CustomEvent('alisha:settings-changed', { detail: next }));
  };

  const offlineKey = `${audio.reciter.id}:${selectedSurah}`;
  const isOfflineSaved = Boolean(audio.offlineMap[offlineKey]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <EditorialHeader
        eyebrow="Offline · 5 Classical Tafsirs · Mufti Taqi Usmani · Tajweed"
        title="Al-Qur’an"
        arabicWatermark="القرآن"
        rightSlot={
          <>
            <Button
              variant={tajweedColors ? 'primary' : 'subtle'}
              size="sm"
              onClick={() => {
                const next = !tajweedColors;
                setTajweedColors(next);
                updateAudioPrefs({ tajweedColors: next });
              }}
            >
              Tajweed {tajweedColors ? 'On' : 'Off'}
            </Button>
            <Button variant="subtle" size="sm" onClick={() => setSettingsOpen(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5 text-brass" />
              Script & Font
            </Button>
            {lastRead && tab !== 'reader' && (
              <Button variant="primary" size="sm" onClick={() => openSurah(lastRead.surah, lastRead.ayah)}>
                Resume {lastRead.name} {lastRead.surah}:{lastRead.ayah}
              </Button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'reader', label: 'Reader' },
            { id: 'surahs', label: 'All 114 Surahs' },
            { id: 'virtues', label: 'Virtues' },
            { id: 'firdaus', label: 'Firdaus (23:1–11)' },
            { id: 'planner', label: 'Daily Planner' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
              tab === t.id
                ? 'border-brass bg-brass text-brass-contrast font-semibold'
                : 'border-hairline bg-surface text-muted hover:text-ivory'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* READER TAB */}
      {tab === 'reader' && (
        <div className="space-y-4">
          {/* Quick Essential Surahs strip */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {ESSENTIAL_IDS.map((id) => {
              const s = meta.find((m) => m.id === id);
              if (!s) return null;
              return (
                <button
                  key={id}
                  onClick={() => openSurah(id)}
                  className={cn(
                    'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors',
                    selectedSurah === id
                      ? 'border-brass bg-brass/18 text-ivory'
                      : 'border-hairline/70 bg-surface text-muted hover:text-ivory'
                  )}
                >
                  <span className="font-mono text-[10px] text-brass">{id}</span>
                  <span>{s.nameSimple}</span>
                </button>
              );
            })}
            <button
              onClick={() => setTab('surahs')}
              className="shrink-0 rounded-full border border-dashed border-hairline px-3 py-1.5 text-xs text-brass hover:border-brass"
            >
              Browse all 114 →
            </button>
          </div>

          {/* Surah Header Card — Illuminated Manuscript Arch */}
          <div className="instrument-card brass-frame relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-t-[40px] rounded-b-3xl p-5 pt-7 sm:p-8">
            <span aria-hidden="true" className="absolute left-1/2 top-2.5 -translate-x-1/2 h-1.5 w-1.5 rotate-45 bg-brass/80" />
            <div>
              <div className="flex items-center gap-3">
                <span className="rounded-lg border border-brass/35 bg-brass/10 px-2 py-0.5 font-mono text-xs text-brass">
                  Surah {selectedSurah}
                </span>
                <span className="text-xs capitalize text-muted">
                  {activeMeta?.revelationPlace} · {activeMeta?.versesCount || verses.length} verses
                </span>
              </div>
              <h2 className="mt-2 font-serif text-3xl text-ivory sm:text-4xl">
                {activeMeta?.nameSimple || `Surah ${selectedSurah}`}
              </h2>
              <p className="text-sm text-muted">{activeMeta?.englishTitle}</p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="font-arabic text-3xl text-brass sm:text-4xl">
                {activeMeta?.nameArabic}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    audio.playRange({
                      surah: selectedSurah,
                      startAyah: 1,
                      endAyah: activeMeta?.versesCount || verses.length,
                      totalVerses: activeMeta?.versesCount || verses.length,
                      surahName: activeMeta?.nameSimple || `Surah ${selectedSurah}`,
                    })
                  }
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Recite Surah
                </Button>
                <Button
                  variant={isOfflineSaved ? 'sacred' : 'subtle'}
                  size="sm"
                  disabled={audio.downloadingSurah === selectedSurah}
                  onClick={async () => {
                    if (isOfflineSaved) {
                      audio.setExpanded(true);
                      return;
                    }
                    const ok = await audio.downloadSurahOffline(
                      selectedSurah,
                      activeMeta?.versesCount || verses.length
                    );
                    if (ok) toast.success(`Saved ${activeMeta?.nameSimple} offline for ${audio.reciter.name}`);
                    else toast.error('Offline download failed');
                  }}
                >
                  {audio.downloadingSurah === selectedSurah ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {Math.round(audio.downloadProgress * 100)}%
                    </>
                  ) : isOfflineSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Offline Ready
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" /> Save Audio
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Bismillah */}
          {activeMeta?.bismillahPre && (
            <div className="py-3 text-center font-arabic-script text-3xl text-brass/90">
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </div>
          )}

          {/* Color-Coded Tajweed Interactive Legend */}
          {tajweedColors && (
            <div className="rounded-2xl border border-hairline/60 bg-surface/75 px-4 py-3">
              <button
                onClick={() => setShowLegend((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-ivory"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span>Color-Coded Tajweed Active</span>
                  <span className="flex items-center gap-1">
                    {['var(--tj-ghunnah)', 'var(--tj-ikhfa)', 'var(--tj-qalqalah)', 'var(--tj-idgham)', 'var(--tj-madd-long)', 'var(--tj-madd-normal)'].map((sw) => (
                      <span key={sw} className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sw }} />
                    ))}
                  </span>
                </span>
                <span className="shrink-0 text-brass">{showLegend ? 'Hide Guide' : 'Rule Guide'}</span>
              </button>
              {showLegend && (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-hairline/45 pt-3 text-[11px] sm:grid-cols-4">
                  {TAJWEED_LEGEND.map((item) => (
                    <div key={item.label} className="flex items-start gap-2">
                      <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.swatch }} />
                      <div className="min-w-0">
                        <div className="font-semibold text-ivory">{item.label}</div>
                        <div className="text-subtle">{item.hint}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Verses */}
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" />
              Loading Surah…
            </div>
          ) : (
            <div className="space-y-3">
              {verses.map((ayah) => {
                const key = `${selectedSurah}:${ayah.n}`;
                const isActive = audio.isOpen && audio.surah === selectedSurah && audio.currentAyah === ayah.n;
                const isSaved = bookmarks.includes(key);
                const shortTafsir = mukhtasar[String(ayah.n)] || jalalayn[String(ayah.n)];
                const hasAsbab = Boolean(asbab[String(ayah.n)]);
                const isCtxOpen = Boolean(expandedContext[ayah.n]);
                const totalV = activeMeta?.versesCount || verses.length;
                const activeRange =
                  mukhtasar[String(ayah.n)]
                    ? getPassageRangeForAyah(mukhtasar, ayah.n, totalV)
                    : getPassageRangeForAyah(jalalayn, ayah.n, totalV);
                const contextSource = mukhtasar[String(ayah.n)] ? 'Al-Mukhtasar' : 'Al-Jalalayn';

                return (
                  <div
                    key={ayah.n}
                    ref={(el) => {
                      if (el) verseRefs.current.set(ayah.n, el as HTMLDivElement);
                    }}
                  >
                    <CraftSurface
                      className={cn(
                        'rounded-2xl p-5 transition-colors sm:p-6',
                        isActive && 'border-brass/75 bg-brass/10'
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline/40">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-brass/35 bg-brass/10 px-2.5 font-mono text-xs font-medium text-brass">
                            {selectedSurah}:{ayah.n}
                          </span>
                          {hasAsbab && (
                            <button
                              onClick={() => {
                                setTafsirAyah(ayah);
                                setTafsirEdition('asbab');
                              }}
                              className="rounded-full border border-sacred/40 bg-sacred/12 px-2.5 py-0.5 text-[10px] font-medium text-sacred transition-colors hover:bg-sacred/22"
                            >
                              Revelation Context
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <Button
                            variant={isActive && audio.isPlaying ? 'primary' : 'ghost'}
                            size="xs"
                            onClick={() => {
                              saveLastRead(selectedSurah, ayah.n, activeMeta?.nameSimple || `Surah ${selectedSurah}`);
                              audio.playRange({
                                surah: selectedSurah,
                                startAyah: ayah.n,
                                endAyah: activeMeta?.versesCount || verses.length,
                                totalVerses: activeMeta?.versesCount || verses.length,
                                surahName: activeMeta?.nameSimple || `Surah ${selectedSurah}`,
                              });
                            }}
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Listen
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setTafsirAyah(ayah);
                              setTafsirEdition('maarif');
                            }}
                          >
                            <BookOpen className="h-3.5 w-3.5 text-brass" />
                            5 Tafsirs
                          </Button>
                          <button
                            onClick={() => handleCopy(ayah)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                            aria-label="Copy ayah"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const next = toggleQuranBookmark(key);
                              setBookmarks(next);
                              toast(next.includes(key) ? `Bookmarked ${key}` : `Removed bookmark ${key}`);
                            }}
                            className={cn(
                              'flex h-7 w-7 items-center justify-center rounded-full hover:bg-raised',
                              isSaved ? 'text-brass' : 'text-muted hover:text-ivory'
                            )}
                            aria-label="Bookmark ayah"
                          >
                            <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} />
                          </button>
                        </div>
                      </div>

                      <p className={cn('font-arabic-script selectable mt-5 break-words text-right text-ivory', ARABIC_SIZES[arabicScale])}>
                        {tajweedColors && tajweedMap[String(ayah.n)] ? (
                          <TajweedText markup={tajweedMap[String(ayah.n)]} enabled={tajweedColors} />
                        ) : (
                          ayah.ar
                        )}{' '}
                        <span className="inline-block px-1 text-[0.7em] text-brass">
                          ۝{toArabicDigits(ayah.n)}
                        </span>
                      </p>

                      {showTranslit && translit[String(ayah.n)] && (
                        <p className="mt-3 text-xs italic leading-relaxed text-brass/90">
                          {translit[String(ayah.n)]}
                        </p>
                      )}

                      <p className="selectable mt-4 text-[15px] leading-relaxed text-ivory/92">
                        {ayah.en}
                      </p>

                      {shortTafsir && (
                        <div className="mt-4 rounded-xl border border-hairline/45 bg-raised/35 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-brass">
                              {contextSource}
                              {activeRange && activeRange.start !== activeRange.end
                                ? ` · verses ${activeRange.start}–${activeRange.end}`
                                : ''}
                            </span>
                            <div className="flex items-center gap-3">
                              {shortTafsir.length > 260 && (
                                <button
                                  onClick={() => setExpandedContext((p) => ({ ...p, [ayah.n]: !p[ayah.n] }))}
                                  className="text-[11px] font-medium text-brass hover:underline"
                                >
                                  {isCtxOpen ? 'Collapse' : 'Show full note'}
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setTafsirAyah(ayah);
                                  setTafsirEdition('ibnkathir');
                                }}
                                className="text-[11px] font-medium text-ivory/80 hover:text-brass"
                              >
                                Compare 5 tafsirs →
                              </button>
                            </div>
                          </div>
                          <p className="selectable mt-1.5 whitespace-pre-line text-ivory/80">
                            {isCtxOpen || shortTafsir.length <= 260
                              ? shortTafsir
                              : `${shortTafsir.slice(0, 260)}…`}
                          </p>
                        </div>
                      )}
                    </CraftSurface>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ALL 114 SURAHS TAB */}
      {tab === 'surahs' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by surah name, English title, Arabic, or number (1–114)…"
              className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSurahs.map((s) => (
              <button
                key={s.id}
                onClick={() => openSurah(s.id)}
                className="instrument-card flex items-center justify-between gap-3 rounded-2xl p-4 text-left transition-colors hover:border-brass/55"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-raised font-mono text-xs text-brass">
                    {s.id}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-ivory">{s.nameSimple}</div>
                    <div className="truncate text-xs text-muted">
                      {s.englishTitle} · {s.versesCount}v
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-arabic text-xl text-brass">{s.nameArabic}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* VIRTUES TAB */}
      {tab === 'virtues' && (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {Object.entries(SPECIAL_VIRTUES).map(([key, v]) => {
            const val = v as {
              title: string;
              surah_number: number;
              ayah?: number;
              ayahs?: string;
              classification: string;
              source: string;
              ruling: string;
              recommended_time: string;
            };
            const targetSurah = val.surah_number || 1;
            const targetAyah =
              typeof val.ayah === 'number'
                ? val.ayah
                : val.ayahs
                ? parseInt(val.ayahs.split(/[-–]/)[0], 10) || 1
                : 1;
            return (
              <div key={key} className="instrument-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-sacred/40 bg-sacred/12 px-2.5 py-0.5 text-[10px] font-medium text-sacred">
                      {val.classification}
                    </span>
                    <span className="text-[11px] text-subtle">{val.recommended_time}</span>
                  </div>
                  <h3 className="mt-3 font-serif text-2xl text-ivory">{val.title}</h3>
                  <p className="mt-1 font-mono text-[11px] text-brass">{val.source}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{val.ruling}</p>
                </div>
                <div className="mt-4">
                  <Button variant="subtle" size="sm" onClick={() => openSurah(targetSurah, targetAyah)}>
                    Open Surah {targetSurah}:{targetAyah}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FIRDAUS (23:1–11) TAB */}
      {tab === 'firdaus' && (
        <div className="space-y-3">
          <div className="instrument-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
            <div>
              <h2 className="font-serif text-2xl text-ivory">Qualities of Inheritors of Al-Firdaus</h2>
              <p className="text-xs text-muted">Surah Al-Mu’minun (23:1–11)</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                audio.playRange({
                  surah: 23,
                  startAyah: 1,
                  endAyah: 11,
                  totalVerses: 118,
                  surahName: 'Al-Mu’minun',
                  contextLabel: 'Firdaus 23:1–11',
                })
              }
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Recite 23:1–11
            </Button>
          </div>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            {(FIRDAUS_VERSES as { num: number; ar: string; en: string; quality: string }[]).map((fv) => (
              <div key={fv.num} className="instrument-card rounded-2xl p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-brass">
                  23:{fv.num} · {fv.quality}
                </div>
                <p className="font-arabic-script selectable mt-3 text-right text-2xl text-ivory">
                  {fv.ar}
                </p>
                <p className="selectable mt-3 text-sm leading-relaxed text-muted">{fv.en}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DAILY PLANNER TAB */}
      {tab === 'planner' && (
        <div className="space-y-3">
          {ROUTINE_PLANNER.map((r) => {
            const done = Boolean(routineChecks[r.id]);
            return (
              <div
                key={r.id}
                className={cn(
                  'instrument-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5',
                  done && 'border-sacred/45 bg-sacred/10'
                )}
              >
                <button
                  onClick={() => setRoutineChecks(toggleRoutineCheck(r.id))}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                      done ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                    )}
                  >
                    {done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div>
                    <div className={cn('text-sm font-semibold', done ? 'line-through text-muted' : 'text-ivory')}>
                      {r.title}
                    </div>
                    <div className="mt-1 text-xs text-muted">{r.note}</div>
                  </div>
                </button>
                <Button variant="subtle" size="sm" onClick={() => openSurah(r.surah, r.ayah)}>
                  Open {r.surah}:{r.ayah}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* Display Settings Drawer */}
      <Drawer.Root open={settingsOpen} onOpenChange={setSettingsOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-void/70 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[86dvh] max-w-lg overflow-y-auto rounded-t-3xl border-t border-hairline bg-deep p-6 text-ivory">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-hairline" />
            <Drawer.Title className="font-serif text-2xl">Arabic Script & Tajweed</Drawer.Title>
            <div className="mt-5 space-y-5">
              <div>
                <div className="mb-2 text-xs uppercase tracking-wider text-muted">Arabic Font</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ARABIC_FONTS.map((f) => {
                    const active = arabicFont === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          setArabicFont(f.id);
                          updateAudioPrefs({ arabicFont: f.id });
                        }}
                        className={cn(
                          'flex flex-col items-start rounded-2xl border p-3 text-left transition-colors',
                          active ? 'border-brass bg-brass/15' : 'border-hairline bg-surface hover:border-brass/45'
                        )}
                      >
                        <span className="text-xs font-semibold text-ivory">{f.label}</span>
                        <span className="text-[10px] text-subtle">{f.region}</span>
                        <span
                          className="mt-2 w-full text-right text-xl leading-relaxed text-brass"
                          style={{ fontFamily: `${f.cssVar}, serif`, direction: 'rtl' }}
                        >
                          {f.sample}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-hairline/55 pt-4">
                <div>
                  <div className="text-sm font-medium">Color-Coded Tajweed</div>
                  <div className="text-xs text-muted">Highlights Ghunnah, Ikhfa, Qalqalah, Idgham, Madd & Silent letters</div>
                </div>
                <Button
                  variant={tajweedColors ? 'primary' : 'subtle'}
                  size="sm"
                  onClick={() => {
                    const next = !tajweedColors;
                    setTajweedColors(next);
                    updateAudioPrefs({ tajweedColors: next });
                  }}
                >
                  {tajweedColors ? 'On' : 'Off'}
                </Button>
              </div>

              <div>
                <div className="mb-2 text-xs uppercase tracking-wider text-muted">Arabic Size</div>
                <div className="grid grid-cols-4 gap-2">
                  {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => {
                        setArabicScale(sz);
                        updateAudioPrefs({ arabicScale: sz });
                      }}
                      className={cn(
                        'rounded-xl border py-2 font-mono text-xs uppercase',
                        arabicScale === sz ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline text-muted'
                      )}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Roman Transliteration</div>
                  <div className="text-xs text-muted">Loads online when toggled on</div>
                </div>
                <Button
                  variant={showTranslit ? 'primary' : 'subtle'}
                  size="sm"
                  onClick={() => {
                    const next = !showTranslit;
                    setShowTranslit(next);
                    updateAudioPrefs({ showTransliteration: next });
                  }}
                >
                  {showTranslit ? 'On' : 'Off'}
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Auto-Scroll with Recitation</div>
                  <div className="text-xs text-muted">Follows the active ayah while listening</div>
                </div>
                <Button
                  variant={autoScroll ? 'primary' : 'subtle'}
                  size="sm"
                  onClick={() => {
                    const next = !autoScroll;
                    setAutoScroll(next);
                    updateAudioPrefs({ autoScroll: next });
                  }}
                >
                  {autoScroll ? 'On' : 'Off'}
                </Button>
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Tafsir Margin Drawer (Al-Mukhtasar & Ma'ariful Qur'an) */}
      <Drawer.Root open={Boolean(tafsirAyah)} onOpenChange={(o) => !o && setTafsirAyah(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-void/75 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[86dvh] max-w-2xl flex-col rounded-t-3xl border-t border-hairline bg-deep text-ivory">
            <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-hairline" />
            {tafsirAyah && (() => {
              const maps: Record<TafsirEdition, Record<string, string>> = {
                mukhtasar,
                maarif,
                ibnkathir,
                jalalayn,
                asbab,
              };
              const activeMap = maps[tafsirEdition];
              const totalV = activeMeta?.versesCount || verses.length;
              const passage = getPassageRangeForAyah(activeMap, tafsirAyah.n, totalV);
              const tabs: { id: TafsirEdition; label: string; badge?: string }[] = [
                { id: 'mukhtasar', label: 'Plain (Al-Mukhtasar)' },
                { id: 'maarif', label: 'Hanafi (Ma’ariful Qur’an)' },
                { id: 'ibnkathir', label: 'Classical (Ibn Kathir)' },
                { id: 'jalalayn', label: 'Concise (Al-Jalalayn)' },
                { id: 'asbab', label: 'Revelation (Asbab)', badge: asbab[String(tafsirAyah.n)] ? '•' : undefined },
              ];
              return (
                <div className="overflow-y-auto px-5 pb-10 pt-4 sm:px-7">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Drawer.Title className="font-serif text-3xl">
                        {activeMeta?.nameSimple} · {selectedSurah}:{tafsirAyah.n}
                      </Drawer.Title>
                      <Drawer.Description className="text-xs text-muted">
                        5 offline scholarly sources · Mufti Taqi Usmani translation
                      </Drawer.Description>
                    </div>
                    <button
                      onClick={() => setTafsirAyah(null)}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-muted hover:text-ivory"
                      aria-label="Close tafsir"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="font-arabic-script selectable mt-5 text-right text-2xl text-ivory">
                    {tajweedColors && tajweedMap[String(tafsirAyah.n)] ? (
                      <TajweedText markup={tajweedMap[String(tafsirAyah.n)]} enabled={tajweedColors} />
                    ) : (
                      tafsirAyah.ar
                    )}
                  </p>
                  <p className="selectable mt-3 text-sm leading-relaxed text-ivory/90">
                    {tafsirAyah.en}
                  </p>

                  <div className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto pb-1">
                    {tabs.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTafsirEdition(t.id)}
                        className={cn(
                          'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                          tafsirEdition === t.id
                            ? 'border-brass bg-brass text-brass-contrast font-semibold'
                            : 'border-hairline text-muted hover:text-ivory'
                        )}
                      >
                        {t.label}
                        {t.badge && tafsirEdition !== t.id && (
                          <span className="ml-1 text-sacred">●</span>
                        )}
                      </button>
                    ))}
                  </div>

                  {passage && passage.start !== passage.end && (
                    <div className="mt-4 rounded-xl border border-brass/35 bg-brass/10 px-3.5 py-2 text-xs text-brass">
                      Passage commentary covering verses {passage.start}–{passage.end} of {activeMeta?.nameSimple}.
                    </div>
                  )}

                  <div className="selectable mt-4 whitespace-pre-line rounded-2xl border border-hairline/70 bg-surface p-5 text-sm leading-7 text-ivory/90">
                    {passage?.text
                      ? passage.text
                      : tafsirEdition === 'asbab'
                      ? 'No specific occasion of revelation (sabab al-nuzul) is recorded by Imam Al-Wahidi for this verse — most Qur’anic verses were revealed for general timeless guidance without a single isolated incident.'
                      : 'This edition does not include an entry for this ayah. Try switching to Ma’ariful Qur’an, Ibn Kathir, or Al-Jalalayn above.'}
                  </div>
                </div>
              );
            })()}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </motion.div>
  );
}

export default function QuranPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-muted">Loading Al-Qur’an…</div>}>
      <QuranContent />
    </Suspense>
  );
}
