import type { AyahItem, SurahMeta } from './types';

let metaCache: SurahMeta[] | null = null;
const surahCache = new Map<number, AyahItem[]>();
const indopakCache = new Map<number, string[]>();
const urduCache = new Map<number, string[]>();
const tajweedCache = new Map<number, Record<string, string>>();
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

export async function fetchIndopakSurah(surah: number): Promise<string[]> {
  if (indopakCache.has(surah)) return indopakCache.get(surah)!;
  try {
    const res = await fetch(`/data/quran/indopak/${surah}.json`);
    if (!res.ok) return [];
    const data = (await res.json()) as string[];
    indopakCache.set(surah, data);
    return data;
  } catch {
    return [];
  }
}

export async function fetchUrduSurah(surah: number): Promise<string[]> {
  if (urduCache.has(surah)) return urduCache.get(surah)!;
  try {
    const res = await fetch(`/data/quran/ur/${surah}.json`);
    if (!res.ok) return [];
    const data = (await res.json()) as string[];
    urduCache.set(surah, data);
    return data;
  } catch {
    return [];
  }
}

export async function fetchTajweedSurah(surah: number): Promise<Record<string, string>> {
  if (tajweedCache.has(surah)) return tajweedCache.get(surah)!;
  try {
    const res = await fetch(`/data/quran/tajweed/${surah}.json`);
    if (!res.ok) return {};
    const data = (await res.json()) as Record<string, string>;
    tajweedCache.set(surah, data);
    return data;
  } catch {
    return {};
  }
}

export type TafsirEdition = 'mukhtasar' | 'maarif' | 'ibnkathir' | 'jalalayn' | 'asbab';

type PackedTafsirV2 = { _v: 2; p: string[]; m: Record<string, number> };

function unpackTafsir(raw: Record<string, string> | PackedTafsirV2): Record<string, string> {
  if (raw && (raw as PackedTafsirV2)._v === 2 && Array.isArray((raw as PackedTafsirV2).p)) {
    const packed = raw as PackedTafsirV2;
    const out: Record<string, string> = {};
    for (const [k, idx] of Object.entries(packed.m || {})) {
      if (typeof packed.p[idx] === 'string') out[k] = packed.p[idx];
    }
    return out;
  }
  return raw as Record<string, string>;
}

export async function fetchTafsir(
  edition: TafsirEdition,
  surah: number
): Promise<Record<string, string>> {
  const key = `${edition}:${surah}`;
  if (tafsirCache.has(key)) return tafsirCache.get(key)!;
  try {
    const res = await fetch(`/data/tafsir/${edition}/${surah}.json`);
    if (!res.ok) return {};
    const raw = (await res.json()) as Record<string, string> | PackedTafsirV2;
    const data = unpackTafsir(raw);
    tafsirCache.set(key, data);
    return data;
  } catch {
    return {};
  }
}

export async function fetchHadeethEncOnline(
  catId: string,
  page = 1,
  perPage = 20
): Promise<{ items: ExplainedHadith[]; hasMore: boolean }> {
  const listRes = await fetch(
    `https://hadeethenc.com/api/v1/hadeeths/list/?language=en&category_id=${encodeURIComponent(catId)}&page=${page}&per_page=${perPage}`
  );
  if (!listRes.ok) throw new Error('Online Hadith library unreachable');
  const listJson = (await listRes.json()) as {
    data?: { id: string; title: string }[];
    meta?: { last_page?: string | number; current_page?: string | number };
  };
  const stubs = listJson.data || [];
  const items: ExplainedHadith[] = [];
  for (const stub of stubs) {
    try {
      const detRes = await fetch(
        `https://hadeethenc.com/api/v1/hadeeths/one/?language=en&id=${encodeURIComponent(stub.id)}`
      );
      if (!detRes.ok) continue;
      const d = (await detRes.json()) as {
        id: string;
        title?: string;
        hadeeth_ar?: string;
        hadeeth?: string;
        attribution?: string;
        grade?: string;
        explanation?: string;
        hints?: string[];
        words_meanings?: { word: string; meaning: string }[];
      };
      items.push({
        id: String(d.id || stub.id),
        catId,
        catTitle: '',
        title: d.title || stub.title,
        ar: d.hadeeth_ar || '',
        en: d.hadeeth || '',
        attribution: d.attribution || '',
        grade: d.grade || 'Authentic',
        explanation: d.explanation || '',
        hints: Array.isArray(d.hints) ? d.hints : [],
        words: Array.isArray(d.words_meanings) ? d.words_meanings : [],
      });
    } catch {
      // skip single unreachable record
    }
  }
  const curPage = Number(listJson.meta?.current_page || page);
  const lastPage = Number(listJson.meta?.last_page || page);
  return { items, hasMore: curPage < lastPage };
}

/**
 * Detects when a classical tafsir (e.g. Ma'ariful Qur'an or Ibn Kathir) stores
 * the same passage commentary across consecutive ayahs, so we can transparently
 * label "Passage commentary covering verses X–Y" rather than repeating blindly.
 */
export function getPassageRangeForAyah(
  map: Record<string, string>,
  ayahNum: number,
  totalVerses: number
): { start: number; end: number; text: string } | null {
  const text = map[String(ayahNum)];
  if (!text) return null;
  let start = ayahNum;
  let end = ayahNum;
  while (start > 1 && map[String(start - 1)] === text) start--;
  while (end < totalVerses && map[String(end + 1)] === text) end++;
  return { start, end, text };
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

export interface HisnDuaItem {
  id: string;
  chapterId: number;
  chapter: string;
  chapterAr: string;
  ar: string;
  en: string;
  translit: string;
  count: number;
}

export interface HisnData {
  chapters: { id: number; name: string; nameAr: string }[];
  total: number;
  items: HisnDuaItem[];
}

let hisnCache: HisnData | null = null;
export async function fetchHisnDuas(): Promise<HisnData> {
  if (hisnCache) return hisnCache;
  const res = await fetch('/data/duas/hisn.json');
  if (!res.ok) throw new Error('Failed to load Hisn al-Muslim');
  hisnCache = (await res.json()) as HisnData;
  return hisnCache;
}

export interface SurahWordToken {
  pos: number;
  text: string;
  tr?: string;
}

const wordTimingCache = new Map<string, Map<number, { startMs: number; endMs: number; words: [number, number, number][] }>>();
const surahWordsCache = new Map<number, Record<number, SurahWordToken[]>>();

/** Fetches Uthmani word-by-word tokens from Quran.com (cached in memory per session) */
export async function fetchSurahWords(surah: number): Promise<Record<number, SurahWordToken[]> | null> {
  if (surahWordsCache.has(surah)) return surahWordsCache.get(surah)!;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&word_fields=text_uthmani&per_page=300`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      verses?: {
        verse_number: number;
        words?: { position: number; text_uthmani?: string; char_type_name?: string; translation?: { text?: string } }[];
      }[];
    };
    const out: Record<number, SurahWordToken[]> = {};
    for (const v of json.verses || []) {
      const tokens = (v.words || [])
        .filter((w) => w.char_type_name !== 'end' && Boolean(w.text_uthmani))
        .map((w) => ({ pos: w.position, text: w.text_uthmani!, tr: w.translation?.text }));
      if (tokens.length > 0) out[v.verse_number] = tokens;
    }
    if (Object.keys(out).length === 0) return null;
    surahWordsCache.set(surah, out);
    return out;
  } catch {
    return null;
  }
}

/** Optional word-by-word audio timing fetched smoothly when online (cached per reciter:surah) */
export async function fetchWordTiming(
  quranComReciterId: number,
  surah: number
): Promise<Map<number, { startMs: number; endMs: number; words: [number, number, number][] }> | null> {
  const key = `${quranComReciterId}:${surah}`;
  if (wordTimingCache.has(key)) return wordTimingCache.get(key)!;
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
    if (map.size === 0) return null;
    wordTimingCache.set(key, map);
    return map;
  } catch {
    return null;
  }
}
