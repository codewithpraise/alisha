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
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchIndopakSurah,
  fetchSurahMeta,
  fetchSurahVerses,
  fetchSurahWords,
  fetchTafsir,
  fetchTajweedSurah,
  fetchTransliteration,
  fetchUrduSurah,
  fetchWordTiming,
  getPassageRangeForAyah,
  type SurahWordToken,
  type TafsirEdition,
} from '@/lib/offline-data';
import {
  ARABIC_FONTS,
  splitTajweedIntoWords,
  TAJWEED_LEGEND,
  TajweedSegmentsInline,
  TajweedText,
} from '@/components/quran/TajweedText';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { useApp } from '@/lib/app-context';
import { useI18n } from '@/lib/i18n';
import { SPECIAL_VIRTUES } from '@/lib/adhkar-knowledge';
import {
  DEFAULT_QURAN_PLANNER,
  loadLastRead,
  loadQuranBookmarks,
  loadQuranPlannerItems,
  loadRoutineChecks,
  loadSettings,
  recordQuranActivity,
  saveLastRead,
  saveQuranPlannerItems,
  saveSettings,
  toggleQuranBookmark,
  toggleRoutineCheck,
} from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, getDateKey, toArabicDigits } from '@/lib/utils';
import type { ArabicFontId, AyahItem, QuranPlannerItem, SurahMeta } from '@/lib/types';

const ESSENTIAL_IDS = [67, 56, 32, 36, 18, 55, 23, 1, 2, 94, 112, 113, 114];

const FIRDAUS_LABELS: Record<number, string> = {
  1: 'Certain Success',
  2: 'Khushu’ in Salah',
  3: 'Turning Away from Vain Talk',
  4: 'Purification & Zakah',
  5: 'Guarding Chastity',
  6: 'With Spouses & Lawful Boundaries',
  7: 'Keeping Within Allah’s Limits',
  8: 'Fulfilling Trusts & Promises',
  9: 'Preserving Every Prayer',
  10: 'The Inheritors',
  11: 'Inheritors of Al-Firdaus Forever',
};

const ARABIC_SIZES = {
  sm: 'text-2xl sm:text-[28px]',
  md: 'text-[28px] sm:text-[34px]',
  lg: 'text-[34px] sm:text-[42px]',
  xl: 'text-[40px] sm:text-[48px]',
};

function QuranContent() {
  const params = useSearchParams();
  const audio = useQuranAudio();
  const { settings } = useApp();
  const { isUr, t } = useI18n();

  const [tab, setTab] = useState<'reader' | 'surahs' | 'virtues' | 'firdaus' | 'planner'>('reader');
  const [readMode, setReadMode] = useState<'ayah' | 'mushaf'>('ayah');
  const [mushafSelectedAyah, setMushafSelectedAyah] = useState<number | null>(null);
  const [meta, setMeta] = useState<SurahMeta[]>([]);
  const [selectedSurah, setSelectedSurah] = useState(67);
  const [verses, setVerses] = useState<AyahItem[]>([]);
  const [indopakVerses, setIndopakVerses] = useState<string[]>([]);
  const [urduVerses, setUrduVerses] = useState<string[]>([]);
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
  const [plannerItems, setPlannerItems] = useState<QuranPlannerItem[]>(DEFAULT_QURAN_PLANNER);
  const [addingPlanner, setAddingPlanner] = useState(false);
  const [planSurah, setPlanSurah] = useState(56);
  const [planAyah, setPlanAyah] = useState(1);
  const [planTitle, setPlanTitle] = useState('');
  const [planWindow, setPlanWindow] = useState('After Maghrib');
  const [planNote, setPlanNote] = useState('');
  const [firdausFull, setFirdausFull] = useState<AyahItem[]>([]);
  const [lastRead, setLastRead] = useState<{ surah: number; ayah: number; name: string } | null>(null);

  const [showTranslit, setShowTranslit] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showTafsirInline, setShowTafsirInline] = useState(true);
  const [arabicScale, setArabicScale] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [arabicFont, setArabicFont] = useState<ArabicFontId>('scheherazade');
  const [scriptStyle, setScriptStyle] = useState<'uthmani' | 'indopak'>('uthmani');
  const [tajweedColors, setTajweedColors] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Word-by-word active recitation highlight
  const [surahWords, setSurahWords] = useState<Record<number, SurahWordToken[]> | null>(null);
  const [wordTimings, setWordTimings] = useState<Map<number, { startMs: number; endMs: number; words: [number, number, number][] }> | null>(null);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);

  // Tafsir drawer state (5 offline editions)
  const [tafsirAyah, setTafsirAyah] = useState<AyahItem | null>(null);
  const [tafsirEdition, setTafsirEdition] = useState<TafsirEdition>('mukhtasar');

  const verseRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  useEffect(() => {
    const s = loadSettings();
    setShowTranslit(s.audio.showTransliteration);
    setShowTranslation(s.audio.showTranslation ?? true);
    setShowTafsirInline(s.audio.showTafsirInline ?? true);
    setArabicScale(s.audio.arabicScale);
    setArabicFont(s.audio.arabicFont || 'scheherazade');
    setScriptStyle(s.audio.scriptStyle || 'uthmani');
    setTajweedColors(s.audio.tajweedColors ?? true);
    setAutoScroll(s.audio.autoScroll ?? true);
    setBookmarks(loadQuranBookmarks());
    setRoutineChecks(loadRoutineChecks());
    setPlannerItems(loadQuranPlannerItems());
    setLastRead(loadLastRead());

    fetchSurahMeta().then(setMeta).catch(() => toast.error('Could not load surah index'));
    fetchSurahVerses(23).then((all23) => setFirdausFull(all23.slice(0, 11))).catch(() => {});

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
      fetchIndopakSurah(selectedSurah),
      fetchUrduSurah(selectedSurah),
      fetchTajweedSurah(selectedSurah),
      fetchTafsir('mukhtasar', selectedSurah),
      fetchTafsir('maarif', selectedSurah),
      fetchTafsir('ibnkathir', selectedSurah),
      fetchTafsir('jalalayn', selectedSurah),
      fetchTafsir('asbab', selectedSurah),
    ])
      .then(([v, ip, ur, tj, mk, mf, ik, jl, ab]) => {
        if (cancelled) return;
        setVerses(v);
        setIndopakVerses(ip);
        setUrduVerses(ur);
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

  // Fetch exact word tokens + Quran.com segment timestamps when reciting this surah
  useEffect(() => {
    let cancelled = false;
    setSurahWords(null);
    setWordTimings(null);
    if (audio.isOpen && audio.surah === selectedSurah) {
      fetchSurahWords(selectedSurah).then((w) => {
        if (!cancelled) setSurahWords(w);
      });
      if (audio.reciter.quranComId) {
        fetchWordTiming(audio.reciter.quranComId, selectedSurah).then((t) => {
          if (!cancelled) setWordTimings(t);
        });
      }
    }
    return () => {
      cancelled = true;
    };
  }, [audio.isOpen, audio.surah, audio.reciter.quranComId, selectedSurah]);

  // Smooth 65ms word-by-word background highlight tracker (exact segments OR proportional fallback!)
  // Wait cleanly until any Bismillah intro finishes before highlighting Ayah 1 words!
  useEffect(() => {
    if (!audio.isOpen || !audio.isPlaying || audio.isPlayingBismillah || audio.surah !== selectedSurah) {
      setActiveWordIdx(-1);
      return;
    }
    const tick = () => {
      const curMs = audio.getCurrentTimeMs();
      const seg = wordTimings?.get(audio.currentAyah);
      if (seg && seg.words && seg.words.length > 0) {
        const absMs = seg.startMs + curMs;
        let matched = -1;
        for (const w of seg.words) {
          const [wordPos, wStart, wEnd] = w;
          if (absMs >= wStart && absMs <= wEnd + 40) {
            matched = wordPos - 1;
            break;
          }
          if (absMs > wEnd) matched = wordPos - 1;
        }
        setActiveWordIdx(matched);
      } else {
        const activeVerse = verses.find((v) => v.n === audio.currentAyah);
        const tokenCount =
          surahWords?.[audio.currentAyah]?.length ||
          (activeVerse ? activeVerse.ar.trim().split(/\s+/).length : 0);
        if (tokenCount > 0 && audio.duration > 0) {
          const ratio = Math.min(0.999, Math.max(0, curMs / (audio.duration * 1000)));
          setActiveWordIdx(Math.floor(ratio * tokenCount));
        } else {
          setActiveWordIdx(-1);
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 110);
    return () => window.clearInterval(id);
  }, [audio, selectedSurah, surahWords, verses, wordTimings]);

  // Smooth auto-scroll when audio tracks through this surah (respects user toggle; skips jumping during Bismillah)
  useEffect(() => {
    if (autoScroll && audio.isPlaying && !audio.isPlayingBismillah && audio.surah === selectedSurah) {
      verseRefs.current.get(audio.currentAyah)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [autoScroll, audio.isPlaying, audio.isPlayingBismillah, audio.surah, audio.currentAyah, selectedSurah]);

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

  const getTranslationText = (ayah: AyahItem) => {
    const mode = settings.audio.translationMode || 'auto';
    if (mode === 'ur' && urduVerses[ayah.n - 1]) return urduVerses[ayah.n - 1];
    if (mode === 'en') return ayah.en;
    return isUr && urduVerses[ayah.n - 1] ? urduVerses[ayah.n - 1] : ayah.en;
  };
  const showBothLangs = (settings.audio.translationMode || 'auto') === 'both';
  const primaryIsUr =
    (settings.audio.translationMode || 'auto') === 'ur' ||
    ((settings.audio.translationMode || 'auto') === 'auto' && isUr);

  const handleCopy = async (ayah: AyahItem) => {
    const tr = showBothLangs && urduVerses[ayah.n - 1]
      ? `${urduVerses[ayah.n - 1]}\n\n${ayah.en}`
      : getTranslationText(ayah);
    const credit = primaryIsUr && urduVerses[ayah.n - 1] ? 'Bayan-ul-Quran (Dr. Israr Ahmad)' : 'Mufti Taqi Usmani';
    const text = `${ayah.ar}\n\n${tr}\n— Qur’an ${activeMeta?.nameSimple || selectedSurah} (${selectedSurah}:${ayah.n}), translation by ${credit}`;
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
      showTranslation: boolean;
      showTafsirInline: boolean;
      arabicScale: 'sm' | 'md' | 'lg' | 'xl';
      arabicFont: ArabicFontId;
      scriptStyle: 'uthmani' | 'indopak';
      tajweedColors: boolean;
      autoScroll: boolean;
      keepScreenOn: boolean;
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
        title={t('alQuran')}
        arabicWatermark="القرآن"
        rightSlot={
          <>
            <Button
              variant={showTranslation ? 'subtle' : 'primary'}
              size="sm"
              onClick={() => {
                const next = !showTranslation;
                setShowTranslation(next);
                updateAudioPrefs({ showTranslation: next });
              }}
            >
              {showTranslation ? t('hideTranslation') : t('showTranslation')}
            </Button>
            <Button
              variant={showTafsirInline ? 'subtle' : 'primary'}
              size="sm"
              onClick={() => {
                const next = !showTafsirInline;
                setShowTafsirInline(next);
                updateAudioPrefs({ showTafsirInline: next });
              }}
            >
              {showTafsirInline ? t('hideTafsir') : t('showTafsir')}
            </Button>
            <Button
              variant={tajweedColors ? 'primary' : 'subtle'}
              size="sm"
              aria-pressed={tajweedColors}
              onClick={() => {
                const next = !tajweedColors;
                setTajweedColors(next);
                updateAudioPrefs({ tajweedColors: next });
                toast.success(next ? t('tajweedOn') : t('tajweedOff'));
              }}
            >
              {tajweedColors ? t('tajweedOn') : t('tajweedOff')}
            </Button>
            <Button variant="subtle" size="sm" onClick={() => setSettingsOpen(true)}>
              <SlidersHorizontal className="h-3.5 w-3.5 text-brass" />
              {t('scriptAndFont')}
            </Button>
            {lastRead && tab !== 'reader' && (
              <Button variant="primary" size="sm" onClick={() => openSurah(lastRead.surah, lastRead.ayah)}>
                Resume {lastRead.name} {lastRead.surah}:{lastRead.ayah}
              </Button>
            )}
          </>
        }
      />

      {/* Tabs — Mushaf promoted straight to the top bar for instant printed-page reading! */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'mushaf', label: t('mushaf') },
            { id: 'reader', label: t('ayahByAyah') },
            { id: 'surahs', label: t('all114Surahs') },
            { id: 'virtues', label: t('virtues') },
            { id: 'firdaus', label: isUr ? 'جنت الفردوس (23:1–11)' : 'Firdaus (23:1–11)' },
            { id: 'planner', label: t('dailyPlanner') },
          ] as const
        ).map((t) => {
          const active =
            t.id === 'mushaf'
              ? tab === 'reader' && readMode === 'mushaf'
              : t.id === 'reader'
              ? tab === 'reader' && readMode === 'ayah'
              : tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                if (t.id === 'mushaf') {
                  setTab('reader');
                  setReadMode('mushaf');
                } else if (t.id === 'reader') {
                  setTab('reader');
                  setReadMode('ayah');
                } else {
                  setTab(t.id);
                }
              }}
              className={cn(
                'shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {t.label}
            </button>
          );
        })}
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
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const tz = loadSettings().location.timeZone;
                    const vCount = activeMeta?.versesCount || verses.length;
                    recordQuranActivity(getDateKey(new Date(), tz), selectedSurah, vCount, 0);
                    toast.success(`Logged ${activeMeta?.nameSimple || `Surah ${selectedSurah}`} (${vCount} ayahs) to Progress`);
                  }}
                >
                  <Check className="h-3.5 w-3.5" /> Mark Read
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

          {/* Bismillah — highlighted gently while the reciter reads the opening Bismillah! */}
          {readMode !== 'mushaf' && activeMeta?.bismillahPre && (
            <div
              className={cn(
                'mx-auto max-w-xl rounded-2xl border px-5 py-3 text-center font-arabic-script text-3xl transition-all duration-300',
                audio.isPlayingBismillah && audio.surah === selectedSurah
                  ? 'border-brass/75 bg-brass/18 text-ivory ring-1 ring-brass/45 shadow-[0_0_24px_rgb(var(--accent-rgb)/0.22)]'
                  : 'border-transparent bg-transparent text-brass/90'
              )}
            >
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </div>
          )}

          {/* Color-Coded Tajweed Interactive Legend + Mushaf Reading Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center rounded-full border border-hairline/75 bg-surface/80 p-0.5 text-xs">
              <button
                onClick={() => setReadMode('ayah')}
                className={cn(
                  'rounded-full px-3.5 py-1.5 font-medium transition-colors',
                  readMode === 'ayah' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
                )}
              >
                Ayah by Ayah
              </button>
              <button
                onClick={() => {
                  setReadMode('mushaf');
                  setMushafSelectedAyah(null);
                }}
                className={cn(
                  'rounded-full px-3.5 py-1.5 font-medium transition-colors',
                  readMode === 'mushaf' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
                )}
              >
                Mushaf View
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = scriptStyle === 'uthmani' ? 'indopak' : 'uthmani';
                  setScriptStyle(next);
                  updateAudioPrefs({ scriptStyle: next });
                  toast.success(
                    next === 'indopak'
                      ? 'Indo-Pak Script (zer clearly beneath letters)'
                      : 'Uthmani Script (King Fahd verified)'
                  );
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
                  scriptStyle === 'indopak'
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                {scriptStyle === 'indopak' ? 'Indo-Pak' : 'Uthmani'}
              </button>
              <button
                onClick={() => {
                  const next = !showTranslation;
                  setShowTranslation(next);
                  updateAudioPrefs({ showTranslation: next });
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
                  showTranslation ? 'border-brass/45 bg-brass/12 text-brass' : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                Translation {showTranslation ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                aria-pressed={tajweedColors}
                onClick={() => {
                  const next = !tajweedColors;
                  setTajweedColors(next);
                  updateAudioPrefs({ tajweedColors: next });
                  toast.success(next ? 'Tajweed colors On' : 'Tajweed colors Off');
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
                  tajweedColors ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline text-muted hover:text-ivory'
                )}
              >
                Tajweed {tajweedColors ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {tajweedColors && (
            <div className="rounded-2xl border border-hairline/60 bg-surface/75 px-4 py-3">
              <button
                onClick={() => setShowLegend((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-ivory"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span>
                    {scriptStyle === 'indopak'
                      ? 'Tajweed colors apply to Uthmani script'
                      : 'Color-Coded Tajweed Active'}
                  </span>
                  {scriptStyle === 'indopak' ? (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setScriptStyle('uthmani');
                        updateAudioPrefs({ scriptStyle: 'uthmani' });
                        toast.success('Switched to Uthmani for Tajweed colors');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          setScriptStyle('uthmani');
                          updateAudioPrefs({ scriptStyle: 'uthmani' });
                        }
                      }}
                      className="rounded-full border border-brass/50 bg-brass/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-brass hover:bg-brass/25"
                    >
                      Switch to Uthmani
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      {['var(--tj-ghunnah)', 'var(--tj-ikhfa)', 'var(--tj-qalqalah)', 'var(--tj-idgham)', 'var(--tj-madd-long)', 'var(--tj-madd-normal)'].map((sw) => (
                        <span key={sw} className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sw }} />
                      ))}
                    </span>
                  )}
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

          {/* Verses — Either Continuous Classical Mushaf Page OR Ayah-by-Ayah Editorial Cards */}
          {loading ? (
            <div className="flex items-center justify-center py-20 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" />
              Loading Surah…
            </div>
          ) : readMode === 'mushaf' ? (
            <div className="space-y-4">
              {/* Edge-to-Edge Classical Printed Mushaf Page (minimal side margin) */}
              <article
                className="instrument-card brass-frame -mx-3 w-[calc(100%+1.5rem)] rounded-none border-x-0 p-1.5 sm:mx-0 sm:w-full sm:rounded-2xl sm:border-x sm:p-2"
              >
                <div className="rounded-xl border border-brass/35 px-2.5 py-5 sm:px-5 sm:py-7">
                  {/* Mushaf Header Banner */}
                  <div className="mb-5 flex items-center justify-between gap-2 border-b border-brass/30 pb-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-brass">
                    <span>{activeMeta?.pages?.[0] ? `Page ${activeMeta.pages[0]}` : `Surah ${selectedSurah}`}</span>
                    <span className="font-arabic text-2xl normal-case tracking-normal text-ivory">
                      سُورَةُ {activeMeta?.nameArabic}
                    </span>
                    <span>{activeMeta?.versesCount || verses.length} Ayahs</span>
                  </div>

                  {activeMeta?.bismillahPre && (
                    <div
                      className={cn(
                        'mx-auto mb-5 max-w-lg rounded-2xl border px-4 py-2 text-center font-arabic-script text-2xl transition-all sm:text-3xl',
                        audio.isPlayingBismillah && audio.surah === selectedSurah
                          ? 'border-brass/75 bg-brass/18 text-ivory ring-1 ring-brass/45'
                          : 'border-transparent text-brass'
                      )}
                    >
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                    </div>
                  )}

                  {/* Flowing Continuous RTL Mushaf Lines */}
                  <div
                    dir="rtl"
                    className={cn(
                      'font-arabic-script selectable text-justify leading-[2.45] text-ivory',
                      ARABIC_SIZES[arabicScale]
                    )}
                    style={{ textAlignLast: 'center' }}
                  >
                {verses.map((ayah) => {
                  const key = `${selectedSurah}:${ayah.n}`;
                  const isActive = audio.isOpen && !audio.isPlayingBismillah && audio.surah === selectedSurah && audio.currentAyah === ayah.n;
                  const isSel = mushafSelectedAyah === ayah.n;
                  const tjMarkup = scriptStyle === 'uthmani' ? tajweedMap[String(ayah.n)] : undefined;
                  const useText = (scriptStyle === 'indopak' && indopakVerses[ayah.n - 1]) ? indopakVerses[ayah.n - 1] : ayah.ar;
                  const tjWords = tajweedColors && tjMarkup ? splitTajweedIntoWords(tjMarkup) : null;
                  const plainWords = (scriptStyle === 'indopak' && indopakVerses[ayah.n - 1])
                    ? useText.trim().split(/\s+/)
                    : surahWords?.[ayah.n]?.map((w) => w.text) || useText.trim().split(/\s+/);

                  return (
                    <span
                      key={ayah.n}
                      ref={(el) => {
                        if (el) verseRefs.current.set(ayah.n, el as unknown as HTMLDivElement);
                      }}
                      onClick={() => setMushafSelectedAyah(isSel ? null : ayah.n)}
                      className={cn(
                        'inline cursor-pointer rounded-xl px-1 py-0.5 transition-colors',
                        isActive && 'bg-brass/14',
                        isSel && !isActive && 'bg-raised/85 ring-1 ring-brass/45'
                      )}
                      title={`Ayah ${selectedSurah}:${ayah.n} — tap for actions`}
                    >
                      {isActive && audio.isPlaying ? (
                        (tjWords && tjWords.length > 0 ? tjWords : plainWords).map((wordOrSegs, wi) => (
                          <span
                            key={wi}
                            className={cn(
                              'mx-[1px] inline rounded-lg px-0.5 transition-colors duration-100',
                              wi === activeWordIdx
                                ? 'bg-brass/32 ring-1 ring-brass/70'
                                : ''
                            )}
                          >
                            {Array.isArray(wordOrSegs) ? (
                              <TajweedSegmentsInline segments={wordOrSegs} />
                            ) : (
                              wordOrSegs
                            )}{' '}
                          </span>
                        ))
                      ) : tajweedColors && tjMarkup ? (
                        <TajweedText markup={tjMarkup} enabled={tajweedColors} />
                      ) : (
                        useText
                      )}{' '}
                      <span
                        className={cn(
                          'inline-block px-1 text-[0.68em] text-brass',
                          bookmarks.includes(key) && 'text-sacred'
                        )}
                      >
                        ۝{toArabicDigits(ayah.n)}
                      </span>{' '}
                    </span>
                  );
                })}
                  </div>

                  {/* Mushaf Footer Navigation (Prev / Next Surah) */}
                  <div className="mt-7 flex items-center justify-between border-t border-brass/30 pt-4 text-xs">
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={selectedSurah <= 1}
                      onClick={() => openSurah(Math.max(1, selectedSurah - 1))}
                    >
                      ← Prev Surah
                    </Button>
                    <span className="font-mono text-[10.5px] text-subtle">
                      Tap any ayah for audio &amp; tafsir
                    </span>
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={selectedSurah >= 114}
                      onClick={() => openSurah(Math.min(114, selectedSurah + 1))}
                    >
                      Next Surah →
                    </Button>
                  </div>
                </div>
              </article>

              {/* Selected Ayah Action Bar inside Mushaf Mode */}
              {mushafSelectedAyah && (() => {
                const ayah = verses.find((v) => v.n === mushafSelectedAyah);
                if (!ayah) return null;
                const key = `${selectedSurah}:${ayah.n}`;
                const isSaved = bookmarks.includes(key);
                return (
                  <div className="instrument-card mx-auto max-w-4xl space-y-3 rounded-2xl p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-brass">
                        {activeMeta?.nameSimple || `Surah ${selectedSurah}`} · Ayah {ayah.n}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            saveLastRead(selectedSurah, ayah.n, activeMeta?.nameSimple || `Surah ${selectedSurah}`);
                            audio.playRange({
                              surah: selectedSurah,
                              startAyah: ayah.n,
                              endAyah: activeMeta?.versesCount || verses.length,
                              totalVerses: activeMeta?.versesCount || verses.length,
                              surahName: activeMeta?.nameSimple || `Surah ${selectedSurah}`,
                              skipBismillah: ayah.n > 1,
                            });
                          }}
                        >
                          <Play className="h-3 w-3 fill-current" /> Listen From Here
                        </Button>
                        <Button
                          variant="subtle"
                          size="xs"
                          onClick={() => {
                            setTafsirAyah(ayah);
                            setTafsirEdition('maarif');
                          }}
                        >
                          <BookOpen className="h-3 w-3 text-brass" /> 5 Tafsirs
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            const next = toggleQuranBookmark(key);
                            setBookmarks(next);
                            toast(next.includes(key) ? `Bookmarked ${key}` : `Removed bookmark ${key}`);
                          }}
                        >
                          <Bookmark className={cn('h-3 w-3', isSaved && 'fill-current text-brass')} />
                          {isSaved ? 'Saved' : 'Save'}
                        </Button>
                        <button
                          onClick={() => setMushafSelectedAyah(null)}
                          className="rounded-full p-1 text-muted hover:text-ivory"
                          aria-label="Close ayah actions"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {showTranslation && (
                      <div className="space-y-2">
                        {showBothLangs && urduVerses[ayah.n - 1] ? (
                          <>
                            <p className="font-urdu selectable text-right text-base text-ivory/92">{urduVerses[ayah.n - 1]}</p>
                            <p className="selectable text-sm leading-relaxed text-muted">{ayah.en}</p>
                          </>
                        ) : (
                          <p className={cn('selectable text-sm leading-relaxed text-ivory/90', primaryIsUr && 'font-urdu text-right text-base')}>
                            {getTranslationText(ayah)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Continuous translation companion below Mushaf when enabled */}
              {showTranslation && (
                <section className="mx-auto max-w-4xl space-y-2 border-t border-hairline/45 pt-5">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-brass">
                    {showBothLangs
                      ? `${t('urduTranslationLabel')} · ${t('translationLabel')}`
                      : primaryIsUr
                      ? t('urduTranslationLabel')
                      : t('translationLabel')}
                  </div>
                  <div className={cn('space-y-3 text-sm leading-relaxed text-ivory/85', primaryIsUr && !showBothLangs && 'font-urdu text-right text-[15.5px]')}>
                    {verses.map((ayah) => (
                      <div key={ayah.n} className="selectable">
                        {showBothLangs && urduVerses[ayah.n - 1] ? (
                          <>
                            <p className="font-urdu text-right text-[15.5px] text-ivory/92">
                              <span className="ml-2 font-mono text-[11px] text-brass">{ayah.n}.</span>
                              {urduVerses[ayah.n - 1]}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">{ayah.en}</p>
                          </>
                        ) : (
                          <p>
                            <span className={cn('font-mono text-[11px] text-brass', primaryIsUr ? 'ml-2' : 'mr-2')}>{ayah.n}.</span>
                            {getTranslationText(ayah)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {verses.map((ayah) => {
                const key = `${selectedSurah}:${ayah.n}`;
                const isActive = audio.isOpen && !audio.isPlayingBismillah && audio.surah === selectedSurah && audio.currentAyah === ayah.n;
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
                                skipBismillah: true,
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
                        {isActive && audio.isPlaying ? (
                          <span className="inline">
                            {(() => {
                              const tjMarkup = scriptStyle === 'uthmani' && tajweedColors ? tajweedMap[String(ayah.n)] : undefined;
                              const useText = (scriptStyle === 'indopak' && indopakVerses[ayah.n - 1]) ? indopakVerses[ayah.n - 1] : ayah.ar;
                              const tjWords = tjMarkup ? splitTajweedIntoWords(tjMarkup) : null;
                              const plainWords = (scriptStyle === 'indopak' && indopakVerses[ayah.n - 1])
                                ? useText.trim().split(/\s+/)
                                : surahWords?.[ayah.n]?.map((w) => w.text) || useText.trim().split(/\s+/);
                              const list = tjWords && tjWords.length > 0 ? tjWords : plainWords;
                              return list.map((wordOrSegs, wi) => (
                                <span
                                  key={wi}
                                  className={cn(
                                    'mx-[2px] inline-block rounded-lg px-1 transition-all duration-100',
                                    wi === activeWordIdx
                                      ? 'bg-brass/28 ring-1 ring-brass/70 shadow-[0_0_14px_rgb(var(--accent-rgb)/0.25)]'
                                      : ''
                                  )}
                                >
                                  {Array.isArray(wordOrSegs) ? (
                                    <TajweedSegmentsInline segments={wordOrSegs} />
                                  ) : (
                                    wordOrSegs
                                  )}
                                </span>
                              ));
                            })()}
                          </span>
                        ) : scriptStyle === 'uthmani' && tajweedColors && tajweedMap[String(ayah.n)] ? (
                          <TajweedText markup={tajweedMap[String(ayah.n)]} enabled={tajweedColors} />
                        ) : (
                          (scriptStyle === 'indopak' && indopakVerses[ayah.n - 1]) ? indopakVerses[ayah.n - 1] : ayah.ar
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

                      {showTranslation && (
                        showBothLangs && urduVerses[ayah.n - 1] ? (
                          <div className="mt-4 space-y-2">
                            <p className="font-urdu selectable text-right text-[16.5px] text-ivory/92">{urduVerses[ayah.n - 1]}</p>
                            <p className="selectable text-sm leading-relaxed text-muted">{ayah.en}</p>
                          </div>
                        ) : (
                          <p className={cn('selectable mt-4 text-[15px] leading-relaxed text-ivory/92', primaryIsUr && 'font-urdu text-right text-[16.5px]')}>
                            {getTranslationText(ayah)}
                          </p>
                        )
                      )}

                      {showTafsirInline && shortTafsir && (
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
                    <div className="break-words text-sm font-semibold leading-snug text-ivory">{s.nameSimple}</div>
                    <div className="break-words text-xs leading-snug text-muted">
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
            {firdausFull.map((fv) => (
              <CraftSurface key={fv.n} className="rounded-2xl p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-brass">
                  23:{fv.n} · {FIRDAUS_LABELS[fv.n] || 'Quality'}
                </div>
                <p className="font-arabic-script selectable mt-3 text-right text-2xl text-ivory">
                  {fv.ar}
                </p>
                {showTranslation && (
                  <p className="selectable mt-3 text-sm leading-relaxed text-muted">{fv.en}</p>
                )}
              </CraftSurface>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMIZABLE DAILY PLANNER TAB */}
      {tab === 'planner' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-ivory">Surah Daily Planner</h2>
              <p className="text-xs text-muted">
                Includes Surah Al-Waqi’ah, Al-Mulk, As-Sajdah, Al-Mu’minun (23:1–11), Al-Furqan (25:63–77) & add any of the 114 surahs.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={() => setAddingPlanner((v) => !v)}>
                <Plus className="h-4 w-4" /> Add Surah
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPlannerItems(DEFAULT_QURAN_PLANNER);
                  saveQuranPlannerItems(DEFAULT_QURAN_PLANNER);
                  toast.success('Restored curated Surah planner');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
            </div>
          </div>

          {addingPlanner && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const m = meta.find((x) => x.id === planSurah);
                const item: QuranPlannerItem = {
                  id: `plan-${Date.now()}`,
                  title: planTitle.trim() || `Surah ${m?.nameSimple || planSurah}`,
                  surah: planSurah,
                  ayah: Math.max(1, Math.min(m?.versesCount || 286, planAyah)),
                  windowLabel: planWindow,
                  note: planNote.trim() || `${m?.englishTitle || ''} · Custom daily recitation.`,
                  isCustom: true,
                };
                const next = [item, ...plannerItems];
                setPlannerItems(next);
                saveQuranPlannerItems(next);
                setPlanTitle('');
                setPlanNote('');
                setPlanAyah(1);
                setAddingPlanner(false);
                toast.success(`Added ${item.title} to Daily Planner`);
              }}
              className="instrument-card rounded-3xl p-5 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-muted">
                  Surah (1–114)
                  <select
                    value={planSurah}
                    onChange={(e) => setPlanSurah(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                  >
                    {meta.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}. {s.nameSimple} ({s.englishTitle})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-muted">
                  Time Window
                  <select
                    value={planWindow}
                    onChange={(e) => setPlanWindow(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 text-sm text-ivory"
                  >
                    {['After Fajr', 'Morning', 'After Dhuhr', 'After Asr', 'After Maghrib', 'Post-Salah', 'Before Sleep', 'Jumu’ah', 'Anytime'].map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
                <input
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Optional custom label (e.g. Surah Al-Waqi’ah for Rizq)"
                  className="h-10 rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory placeholder:text-subtle"
                />
                <input
                  type="number"
                  min={1}
                  max={286}
                  value={planAyah}
                  onChange={(e) => setPlanAyah(Number(e.target.value) || 1)}
                  aria-label="Starting ayah"
                  placeholder="Ayah"
                  className="h-10 rounded-xl border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
                />
              </div>
              <input
                value={planNote}
                onChange={(e) => setPlanNote(e.target.value)}
                placeholder="Optional note or intention…"
                className="h-10 w-full rounded-xl border border-hairline bg-raised/60 px-3 text-xs text-ivory placeholder:text-subtle"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setAddingPlanner(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Add to Planner</Button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {plannerItems.map((r) => {
              const done = Boolean(routineChecks[r.id]);
              return (
                <CraftSurface
                  key={r.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between',
                    done && 'border-sacred/45 bg-sacred/10'
                  )}
                >
                  <button
                    onClick={() => setRoutineChecks(toggleRoutineCheck(r.id))}
                    className="flex w-full min-w-0 items-start gap-3 text-left sm:flex-1"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                        done ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                      )}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn('text-sm font-semibold', done ? 'line-through text-muted' : 'text-ivory')}>
                          {r.title}
                        </span>
                        <span className="rounded-full border border-brass/35 bg-brass/10 px-2 py-0.5 font-mono text-[10px] text-brass">
                          {r.windowLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted">{r.note}</div>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button variant="subtle" size="sm" onClick={() => openSurah(r.surah, r.ayah)}>
                      Open {r.surah}:{r.ayah}
                    </Button>
                    <button
                      onClick={() => {
                        const next = plannerItems.filter((x) => x.id !== r.id);
                        setPlannerItems(next);
                        saveQuranPlannerItems(next);
                        toast('Removed from planner');
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-danger"
                      aria-label="Remove from planner"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CraftSurface>
              );
            })}
          </div>
        </div>
      )}

      {/* Display Settings Drawer — Fixed internal scroll (ZERO background scroll bleed!) */}
      <Drawer.Root open={settingsOpen} onOpenChange={setSettingsOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-void/70 backdrop-blur-sm" />
          <Drawer.Content
            data-lenis-prevent
            className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[86dvh] max-w-lg flex-col overflow-hidden rounded-t-3xl border-t border-hairline bg-deep text-ivory focus:outline-none"
          >
            <div className="flex shrink-0 items-center justify-center border-b border-hairline/40 bg-deep py-3">
              <div className="h-1.5 w-12 rounded-full bg-hairline" />
            </div>
            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-10 pt-4">
              <div className="flex items-center justify-between">
                <Drawer.Title className="font-serif text-2xl">Arabic Script & Display</Drawer.Title>
                <button
                  onClick={() => setSettingsOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-muted hover:text-ivory"
                  aria-label="Close display settings"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-brass/30 bg-brass/[0.06] p-3.5 text-[11.5px] leading-relaxed text-ivory/85">
                  <div className="font-semibold text-brass">
                    Why Uthmani shows a zabar next to khari zabar
                  </div>
                  <p className="mt-1">
                    Verified official orthography — <strong>not</strong> an error:
                    King Fahd <strong>Uthmani</strong> writes <span className="font-arabic text-base text-ivory" dir="rtl">مَـٰلِكِ</span> (fatha + dagger alif).
                    If you grew up reading South Asian print, switch to <strong>Indo-Pak</strong> for pure <span className="font-arabic text-base text-ivory" dir="rtl">مٰلِكِ</span> (khari zabar only).
                  </p>
                </div>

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
                    <div className="text-sm font-medium">English Translation</div>
                    <div className="text-xs text-muted">Hide for pure Mushaf reading mode</div>
                  </div>
                  <Button
                    variant={showTranslation ? 'primary' : 'subtle'}
                    size="sm"
                    onClick={() => {
                      const next = !showTranslation;
                      setShowTranslation(next);
                      updateAudioPrefs({ showTranslation: next });
                    }}
                  >
                    {showTranslation ? 'Shown' : 'Hidden'}
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">Inline Tafsir Notes</div>
                    <div className="text-xs text-muted">Toggle Al-Mukhtasar note beneath each ayah</div>
                  </div>
                  <Button
                    variant={showTafsirInline ? 'primary' : 'subtle'}
                    size="sm"
                    onClick={() => {
                      const next = !showTafsirInline;
                      setShowTafsirInline(next);
                      updateAudioPrefs({ showTafsirInline: next });
                    }}
                  >
                    {showTafsirInline ? 'Shown' : 'Hidden'}
                  </Button>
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
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Tafsir Margin Drawer — Fixed internal scroll (ZERO background scroll bleed!) */}
      <Drawer.Root open={Boolean(tafsirAyah)} onOpenChange={(o) => !o && setTafsirAyah(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-void/75 backdrop-blur-sm" />
          <Drawer.Content
            data-lenis-prevent
            className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[86dvh] max-w-2xl flex-col overflow-hidden rounded-t-3xl border-t border-hairline bg-deep text-ivory focus:outline-none"
          >
            <div className="flex shrink-0 items-center justify-center border-b border-hairline/40 bg-deep py-3">
              <div className="h-1.5 w-12 rounded-full bg-hairline" />
            </div>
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
                <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-10 pt-4 sm:px-7">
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

                  <div className="mt-5 flex flex-wrap gap-1.5">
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
