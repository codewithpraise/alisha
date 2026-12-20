import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_ROOT = path.resolve(__dirname, '..', 'public', 'data');

async function existsNonEmpty(p) {
  try {
    const st = await fs.stat(p);
    return st.size > 10;
  } catch {
    return false;
  }
}

async function fetchJsonWithFallback(urls, retries = 3) {
  let lastErr;
  for (const url of urls) {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Alisha-Sanctuary-Builder/2.0' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        return await res.json();
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 350 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

async function poolMap(items, limit, fn) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = idx++;
      if (i >= items.length) break;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

function cleanPlain(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function downloadTafsirPack(remoteDir, localDir, label) {
  console.log(`\n==> Downloading ${label} (${remoteDir})...`);
  const targetDir = path.join(OUT_ROOT, 'tafsir', localDir);
  await fs.mkdir(targetDir, { recursive: true });
  const ids = Array.from({ length: 114 }, (_, i) => i + 1);
  let ok = 0;
  let empty = 0;

  await poolMap(ids, 6, async (s) => {
    const outFile = path.join(targetDir, `${s}.json`);
    if (await existsNonEmpty(outFile)) {
      ok++;
      return;
    }
    try {
      const data = await fetchJsonWithFallback([
        `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/${remoteDir}/${s}.json`,
        `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${remoteDir}/${s}.json`,
      ]);
      const list = Array.isArray(data) ? data : data.ayahs || [];
      const compact = {};
      for (const entry of list) {
        const cleaned = cleanPlain(entry.text);
        if (cleaned) compact[String(entry.ayah)] = cleaned;
      }
      await fs.writeFile(outFile, JSON.stringify(compact), 'utf-8');
      if (Object.keys(compact).length > 0) ok++;
      else empty++;
    } catch {
      await fs.writeFile(outFile, '{}', 'utf-8');
      empty++;
    }
  });
  console.log(`    ${label}: ${ok} surahs with entries (${empty} without entries)`);
}

async function downloadHadithBooks() {
  console.log('\n==> Downloading Kutub al-Sittah + Muwatta Malik...');
  const hadithDir = path.join(OUT_ROOT, 'hadith');
  await fs.mkdir(hadithDir, { recursive: true });

  const editions = [
    { key: 'tirmidhi', label: 'Jami’ at-Tirmidhi' },
    { key: 'abudawud', label: 'Sunan Abi Dawud' },
    { key: 'nasai', label: 'Sunan an-Nasa’i' },
    { key: 'ibnmajah', label: 'Sunan Ibn Majah' },
    { key: 'malik', label: 'Muwatta Malik' },
  ];

  for (const ed of editions) {
    const outFile = path.join(hadithDir, `${ed.key}.json`);
    if (await existsNonEmpty(outFile)) {
      console.log(`    ${ed.key}.json already exists, skipping`);
      continue;
    }
    try {
      const en = await fetchJsonWithFallback([
        `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${ed.key}.min.json`,
      ]);
      const items = (en.hadiths || [])
        .filter((h) => h.text && h.text.trim().length > 0)
        .map((h) => ({
          num: h.hadithnumber,
          sec: h.reference?.book ?? 0,
          text: h.text.trim(),
          grades: Array.isArray(h.grades) && h.grades.length
            ? h.grades.map((g) => `${g.name}: ${g.grade}`)
            : undefined,
        }));
      await fs.writeFile(
        outFile,
        JSON.stringify({
          key: ed.key,
          label: ed.label,
          total: items.length,
          sections: en.metadata?.sections || {},
          sectionDetails: en.metadata?.section_details || {},
          hadiths: items,
        }),
        'utf-8'
      );
      console.log(`    saved ${ed.key}.json (${items.length.toLocaleString()} hadiths)`);
    } catch (err) {
      console.warn(`    failed ${ed.key}: ${err.message}`);
    }
  }
}

async function expandHadeethEnc() {
  console.log('\n==> Expanding HadeethEnc consensus explanations (up to 60 per category)...');
  const expDir = path.join(OUT_ROOT, 'hadith', 'explained');
  await fs.mkdir(expDir, { recursive: true });
  const roots = await fetchJsonWithFallback([
    'https://hadeethenc.com/api/v1/categories/roots/?language=en',
  ]);
  const categories = roots.map((r) => ({
    id: String(r.id),
    title: r.title,
    count: Number(r.hadeeths_count) || 0,
  }));

  const index = [];
  for (const cat of categories) {
    // Load existing cached ones first to avoid duplicate fetches
    const outFile = path.join(expDir, `cat_${cat.id}.json`);
    const existingMap = new Map();
    if (await existsNonEmpty(outFile)) {
      try {
        const old = JSON.parse(await fs.readFile(outFile, 'utf-8'));
        for (const h of old) existingMap.set(String(h.id), h);
      } catch {}
    }

    const idsToFetch = [];
    for (let page = 1; page <= 3; page++) {
      try {
        const listRes = await fetchJsonWithFallback([
          `https://hadeethenc.com/api/v1/hadeeths/list/?language=en&category_id=${cat.id}&page=${page}&per_page=20`,
        ]);
        const items = listRes.data || [];
        if (items.length === 0) break;
        for (const it of items) {
          if (!existingMap.has(String(it.id))) idsToFetch.push(String(it.id));
        }
        if (items.length < 20) break;
      } catch {
        break;
      }
    }

    await poolMap(idsToFetch, 6, async (id) => {
      try {
        const d = await fetchJsonWithFallback([
          `https://hadeethenc.com/api/v1/hadeeths/one/?language=en&id=${id}`,
        ]);
        existingMap.set(id, {
          id: String(d.id),
          catId: cat.id,
          catTitle: cat.title,
          title: cleanPlain(d.title),
          ar: d.hadeeth_ar || '',
          en: cleanPlain(d.hadeeth),
          attribution: cleanPlain(d.attribution),
          grade: cleanPlain(d.grade),
          explanation: cleanPlain(d.explanation),
          hints: Array.isArray(d.hints) ? d.hints.map(cleanPlain).filter(Boolean) : [],
          words: Array.isArray(d.words_meanings_ar)
            ? d.words_meanings_ar.map((w) => ({ word: w.word, meaning: cleanPlain(w.meaning) }))
            : [],
        });
      } catch {
        // skip transient failures
      }
    });

    const all = Array.from(existingMap.values());
    await fs.writeFile(outFile, JSON.stringify(all), 'utf-8');
    for (const v of all) {
      index.push({ id: v.id, catId: v.catId, title: v.title, grade: v.grade, attribution: v.attribution });
    }
    console.log(`    cat_${cat.id}.json: ${all.length} explained hadiths (${cat.title})`);
  }

  await fs.writeFile(
    path.join(expDir, 'index.json'),
    JSON.stringify({ categories, items: index }),
    'utf-8'
  );
  console.log(`    total HadeethEnc explained offline: ${index.length}`);
}

async function main() {
  const t0 = Date.now();
  await downloadTafsirPack('en-tafisr-ibn-kathir', 'ibnkathir', 'Tafsir Ibn Kathir');
  await downloadTafsirPack('en-al-jalalayn', 'jalalayn', 'Tafsir al-Jalalayn');
  await downloadTafsirPack('en-asbab-al-nuzul-by-al-wahidi', 'asbab', 'Asbab al-Nuzul (Al-Wahidi)');
  await downloadHadithBooks();
  await expandHadeethEnc();
  console.log(`\nDONE IN ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
