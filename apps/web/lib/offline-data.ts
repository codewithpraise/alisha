import type { AyahItem, SurahMeta } from './types';

let metaCache: SurahMeta[] | null = null;
const surahCache = new Map<number, AyahItem[]>();
const tafsirCache = new Map<string, Record<string, string>>();
const hadithCache = new Map<string, HadithCollectionData>();

export interface HadithItem {
  num: number | string;
  sec: number;
  text: string;
  ar?: string;
  grades?: string[];
}

export interface HadithCollectionData {
  key: string;
  label: string;
  total: number;
  sections: Record<string, string>;
  sectionDetails: Record<string, { hadithnumber_first: number; hadithnumber_last: number }>;
  hadiths: HadithItem[];
}

export interface ExplainedHadith {
  id: string;
  catId: string;
  catTitle: string;
  title: string;
  ar: string;
  en: string;
  attribution: string;
  grade: string;
  explanation: string;
  hints: string[];
  words: { word: string; meaning: string }[];
}

export interface ExplainedIndex {
  categories: { id: string; title: string; count: number }[];
  items: { id: string; catId: string; title: string; grade: string; attribution: string }[];
}

export async function fetchSurahMeta(): Promise<SurahMeta[]> {
  if (metaCache) return metaCache;
  const res = await fetch('/data/quran/meta.json');
  if (!res.ok) throw new Error('Failed to load surah catalog');
  metaCache = (await res.json()) as SurahMeta[];
  return metaCache;
}

export async function fetchSurahVerses(surah: number): Promise<AyahItem[]> {
  if (surahCache.has(surah)) return surahCache.get(surah)!;
  const res = await fetch(`/data/quran/surahs/${surah}.json`);
  if (!res.ok) throw new Error(`Failed to load Surah ${surah}`);
  const data = (await res.json()) as AyahItem[];
  surahCache.set(surah, data);
  return data;
}

export async function fetchTafsir(
  edition: 'mukhtasar' | 'maarif',
  surah: number
): Promise<Record<string, string>> {
  const key = `${edition}:${surah}`;
  if (tafsirCache.has(key)) return tafsirCache.get(key)!;
  const res = await fetch(`/data/tafsir/${edition}/${surah}.json`);
  if (!res.ok) return {};
  const data = (await res.json()) as Record<string, string>;
  tafsirCache.set(key, data);
  return data;
}

export async function fetchTransliteration(surah: number): Promise<Record<string, string>> {
  const key = `translit:${surah}`;
  if (tafsirCache.has(key)) return tafsirCache.get(key)!;
  try {
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${surah}/en.transliteration`
    );
    if (!res.ok) return {};
    const json = (await res.json()) as { data?: { ayahs?: { numberInSurah: number; text: string }[] } };
    const map: Record<string, string> = {};
    for (const a of json.data?.ayahs || []) {
      map[String(a.numberInSurah)] = a.text;
    }
    tafsirCache.set(key, map);
    return map;
  } catch {
    return {};
  }
}

export async function fetchHadithCollection(key: string): Promise<HadithCollectionData> {
  if (hadithCache.has(key)) return hadithCache.get(key)!;
  const res = await fetch(`/data/hadith/${key}.json`);
  if (!res.ok) throw new Error(`Failed to load ${key}`);
  const data = (await res.json()) as HadithCollectionData;
  hadithCache.set(key, data);
  return data;
}

let explainedIndexCache: ExplainedIndex | null = null;
const explainedCatCache = new Map<string, ExplainedHadith[]>();

export async function fetchExplainedIndex(): Promise<ExplainedIndex> {
  if (explainedIndexCache) return explainedIndexCache;
  const res = await fetch('/data/hadith/explained/index.json');
  if (!res.ok) throw new Error('Failed to load explained hadith index');
  explainedIndexCache = (await res.json()) as ExplainedIndex;
  return explainedIndexCache;
}

export async function fetchExplainedCategory(catId: string): Promise<ExplainedHadith[]> {
  if (explainedCatCache.has(catId)) return explainedCatCache.get(catId)!;
  const res = await fetch(`/data/hadith/explained/cat_${catId}.json`);
  if (!res.ok) return [];
  const data = (await res.json()) as ExplainedHadith[];
  explainedCatCache.set(catId, data);
  return data;
}

/** Optional word-by-word text + audio timing fetched smoothly when online */
export async function fetchWordTiming(quranComReciterId: number, surah: number): Promise<Map<number, { startMs: number; endMs: number; words: [number, number, number][] }> | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://api.quran.com/api/v4/chapter_recitations/${quranComReciterId}/${surah}?segments=true`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      audio_file?: {
        timestamps?: {
          verse_key: string;
          timestamp_from: number;
          timestamp_to: number;
          segments?: [number, number, number][];
        }[];
      };
    };
    const map = new Map<number, { startMs: number; endMs: number; words: [number, number, number][] }>();
    for (const ts of json.audio_file?.timestamps || []) {
      const ayahNum = Number(ts.verse_key.split(':')[1]);
      if (ayahNum) {
        map.set(ayahNum, {
          startMs: ts.timestamp_from,
          endMs: ts.timestamp_to,
          words: ts.segments || [],
        });
      }
    }
    return map.size > 0 ? map : null;
  } catch {
    return null;
  }
}
