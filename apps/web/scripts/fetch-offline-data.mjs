import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_ROOT = path.resolve(__dirname, '..', 'public', 'data');

const CONCURRENCY = 4;

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function fetchJsonWithFallback(urls, retries = 3) {
  let lastErr;
  for (const url of urls) {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Alisha-Islamic-Sanctuary-Builder/1.0' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        return await res.json();
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 600 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

async function fetchJson(url, retries = 3) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Alisha-Islamic-Sanctuary-Builder/1.0' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

async function poolMap(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const current = idx++;
      if (current >= items.length) break;
      results[current] = await fn(items[current], current);
    }
  });
  await Promise.all(workers);
  return results;
}

function cleanText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function buildQuranAndTafsir() {
  console.log('1) Fetching 114-Surah metadata from Quran.com v4...');
  await ensureDir(path.join(OUT_ROOT, 'quran', 'surahs'));
  await ensureDir(path.join(OUT_ROOT, 'tafsir', 'mukhtasar'));
  await ensureDir(path.join(OUT_ROOT, 'tafsir', 'maarif'));

  const metaExists = await fileExists(path.join(OUT_ROOT, 'quran', 'meta.json'));
  const lastSurahExists = await fileExists(path.join(OUT_ROOT, 'quran', 'surahs', '114.json'));
  if (!metaExists || !lastSurahExists) {
    const [chaptersRes, arabicRes, taqiRes] = await Promise.all([
      fetchJson('https://api.quran.com/api/v4/chapters?language=en'),
      fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranuthmanihaf.min.json'),
      fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/eng-muftitaqiusmani.min.json'),
    ]);

    const chapters = chaptersRes.chapters.map((c) => ({
      id: c.id,
      nameSimple: c.name_simple,
      nameArabic: c.name_arabic,
      nameComplex: c.name_complex,
      englishTitle: c.translated_name?.name || c.name_simple,
      revelationPlace: c.revelation_place,
      revelationOrder: c.revelation_order,
      versesCount: c.verses_count,
      bismillahPre: Boolean(c.bismillah_pre),
      pages: c.pages || [],
    }));

    await fs.writeFile(
      path.join(OUT_ROOT, 'quran', 'meta.json'),
      JSON.stringify(chapters),
      'utf-8'
    );

    const arByChapter = new Map();
    for (const v of arabicRes.quran || []) {
      if (!arByChapter.has(v.chapter)) arByChapter.set(v.chapter, []);
      arByChapter.get(v.chapter).push({ n: v.verse, ar: v.text });
    }
    const enByChapter = new Map();
    for (const v of taqiRes.quran || []) {
      if (!enByChapter.has(v.chapter)) enByChapter.set(v.chapter, new Map());
      enByChapter.get(v.chapter).set(v.verse, v.text);
    }

    console.log('2) Writing 114 per-surah Arabic + Mufti Taqi Usmani files...');
    for (let s = 1; s <= 114; s++) {
      const arList = (arByChapter.get(s) || []).sort((a, b) => a.n - b.n);
      const enMap = enByChapter.get(s) || new Map();
      const combined = arList.map((v) => ({
        n: v.n,
        ar: v.ar,
        en: enMap.get(v.n) || '',
      }));
      await fs.writeFile(
        path.join(OUT_ROOT, 'quran', 'surahs', `${s}.json`),
        JSON.stringify(combined),
        'utf-8'
      );
    }
  } else {
    console.log('   (114 surahs + metadata already saved, skipping)');
  }

  console.log('3) Downloading Al-Mukhtasar plain-language tafsir (all 114 surahs)...');
  const surahNums = Array.from({ length: 114 }, (_, i) => i + 1);
  await poolMap(surahNums, CONCURRENCY, async (s) => {
    const outFile = path.join(OUT_ROOT, 'tafsir', 'mukhtasar', `${s}.json`);
    if (await fileExists(outFile)) {
      const existing = await fs.readFile(outFile, 'utf-8');
      if (existing.trim().length > 10) return;
    }
    const data = await fetchJsonWithFallback([
      `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/en-tafsir-al-mukhtasar/${s}.json`,
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-tafsir-al-mukhtasar/${s}.json`,
    ]);
    const list = Array.isArray(data) ? data : data.ayahs || [];
    const compact = {};
    for (const entry of list) {
      compact[String(entry.ayah)] = cleanText(entry.text);
    }
    await fs.writeFile(outFile, JSON.stringify(compact), 'utf-8');
  });

  console.log("4) Downloading Ma'ariful Qur'an Hanafi tafsir (all 114 surahs)...");
  await poolMap(surahNums, CONCURRENCY, async (s) => {
    const outFile = path.join(OUT_ROOT, 'tafsir', 'maarif', `${s}.json`);
    if (await fileExists(outFile)) {
      const existing = await fs.readFile(outFile, 'utf-8');
      if (existing.trim().length > 10) return;
    }
    const data = await fetchJsonWithFallback([
      `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/en-tafsir-maarif-ul-quran/${s}.json`,
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-tafsir-maarif-ul-quran/${s}.json`,
    ]);
    const list = Array.isArray(data) ? data : data.ayahs || [];
    const compact = {};
    for (const entry of list) {
      const txt = String(entry.text || '')
        .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'")
        .trim();
      compact[String(entry.ayah)] = txt;
    }
    await fs.writeFile(outFile, JSON.stringify(compact), 'utf-8');
  });
}

async function buildHadithCollections() {
  console.log('5) Downloading Canonical Hadith collections (Bukhari, Muslim, Nawawi 40, Qudsi 40, Dehlawi 40)...');
  await ensureDir(path.join(OUT_ROOT, 'hadith'));

  const editions = [
    { key: 'nawawi', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-nawawi.min.json', arUrl: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.min.json', label: 'Forty Hadith an-Nawawi' },
    { key: 'qudsi', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-qudsi.min.json', arUrl: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-qudsi.min.json', label: 'Forty Hadith Qudsi' },
    { key: 'dehlawi', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-dehlawi.min.json', arUrl: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-dehlawi.min.json', label: 'Forty Hadith of Shah Waliullah' },
    { key: 'bukhari', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-bukhari.min.json', arUrl: null, label: 'Sahih al-Bukhari' },
    { key: 'muslim', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim.min.json', arUrl: null, label: 'Sahih Muslim' },
  ];

  for (const ed of editions) {
    try {
      const en = await fetchJson(ed.url);
      let arMap = new Map();
      if (ed.arUrl) {
        try {
          const ar = await fetchJson(ed.arUrl);
          for (const h of ar.hadiths || []) arMap.set(h.hadithnumber, h.text || '');
        } catch {
          // optional Arabic mirror failure
        }
      }
      const sections = en.metadata?.sections || {};
      const sectionDetails = en.metadata?.section_details || {};
      const items = (en.hadiths || [])
        .filter((h) => h.text && h.text.trim().length > 0)
        .map((h) => ({
          num: h.hadithnumber,
          sec: h.reference?.book ?? 0,
          text: h.text.trim(),
          ar: arMap.get(h.hadithnumber) || undefined,
          grades: Array.isArray(h.grades) && h.grades.length ? h.grades.map((g) => `${g.name}: ${g.grade}`) : undefined,
        }));

      await fs.writeFile(
        path.join(OUT_ROOT, 'hadith', `${ed.key}.json`),
        JSON.stringify({
          key: ed.key,
          label: ed.label,
          total: items.length,
          sections,
          sectionDetails,
          hadiths: items,
        }),
        'utf-8'
      );
      console.log(`   saved ${ed.key}.json (${items.length} hadiths)`);
    } catch (err) {
      console.warn(`   warning: failed ${ed.key}: ${err.message}`);
    }
  }
}

async function buildHadeethEncPack() {
  console.log('6) Downloading curated HadeethEnc graded hadiths with plain consensus explanations...');
  await ensureDir(path.join(OUT_ROOT, 'hadith', 'explained'));

  const roots = await fetchJson('https://hadeethenc.com/api/v1/categories/roots/?language=en');
  const categories = roots.map((r) => ({
    id: r.id,
    title: r.title,
    count: Number(r.hadeeths_count) || 0,
  }));

  // Snapshot top 20 high-value authentic hadiths with FULL consensus explanation per root category
  // (140 deeply explained hadiths offline immediately, plus live HadeethEnc browsing when online)
  const index = [];
  for (const cat of categories) {
    const listRes = await fetchJson(
      `https://hadeethenc.com/api/v1/hadeeths/list/?language=en&category_id=${cat.id}&page=1&per_page=20`
    );
    const items = listRes.data || [];
    const detailed = await poolMap(items, 6, async (item) => {
      try {
        const d = await fetchJson(
          `https://hadeethenc.com/api/v1/hadeeths/one/?language=en&id=${item.id}`
        );
        return {
          id: String(d.id),
          catId: String(cat.id),
          catTitle: cat.title,
          title: cleanText(d.title),
          ar: d.hadeeth_ar || '',
          en: cleanText(d.hadeeth),
          attribution: cleanText(d.attribution),
          grade: cleanText(d.grade),
          explanation: cleanText(d.explanation),
          hints: Array.isArray(d.hints) ? d.hints.map(cleanText).filter(Boolean) : [],
          words: Array.isArray(d.words_meanings_ar)
            ? d.words_meanings_ar.map((w) => ({ word: w.word, meaning: cleanText(w.meaning) }))
            : [],
        };
      } catch {
        return null;
      }
    });
    const valid = detailed.filter(Boolean);
    await fs.writeFile(
      path.join(OUT_ROOT, 'hadith', 'explained', `cat_${cat.id}.json`),
      JSON.stringify(valid),
      'utf-8'
    );
    for (const v of valid) {
      index.push({ id: v.id, catId: v.catId, title: v.title, grade: v.grade, attribution: v.attribution });
    }
    console.log(`   saved cat_${cat.id}.json (${valid.length} explained hadiths - ${cat.title})`);
  }

  await fs.writeFile(
    path.join(OUT_ROOT, 'hadith', 'explained', 'index.json'),
    JSON.stringify({ categories, items: index }),
    'utf-8'
  );
}

async function main() {
  const start = Date.now();
  await buildQuranAndTafsir();
  await buildHadithCollections();
  await buildHadeethEncPack();
  console.log(`\nALL OFFLINE DATA BUILT IN ${((Date.now() - start) / 1000).toFixed(1)}s -> ${OUT_ROOT}`);
}

main().catch((err) => {
  console.error('Build offline data failed:', err);
  process.exit(1);
});
