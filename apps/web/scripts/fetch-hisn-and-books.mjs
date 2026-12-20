import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DUAS = path.resolve('apps/web/public/data/duas');
const OUT_HADITH = path.resolve('apps/web/public/data/hadith');

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function fetchHisn() {
  console.log('Fetching Hisn al-Muslim (132 chapters, Arabic + English)...');
  const [enList, arList] = await Promise.all([
    getJson('https://raw.githubusercontent.com/YousefAsalya/Islamic-Pro-azkar-API/main/data/en.json'),
    getJson('https://raw.githubusercontent.com/YousefAsalya/Islamic-Pro-azkar-API/main/data/ar.json'),
  ]);
  const arById = new Map(arList.map((c) => [c.id, c]));
  const items = [];
  const chapters = [];

  for (const ch of enList) {
    const arCh = arById.get(ch.id);
    chapters.push({ id: ch.id, name: ch.category, nameAr: arCh?.category || '' });
    const arItems = new Map((arCh?.array || []).map((a) => [a.id, a]));
    for (let i = 0; i < (ch.array || []).length; i++) {
      const e = ch.array[i];
      const a = arItems.get(e.id) || arCh?.array?.[i];
      const enText = String(e.text || '').trim();
      const arText = String(a?.text || '').trim();
      if (!enText && !arText) continue;
      items.push({
        id: `hisn_${ch.id}_${e.id}`,
        chapterId: ch.id,
        chapter: ch.category,
        chapterAr: arCh?.category || '',
        ar: arText,
        en: enText,
        translit: e.transliteration || '',
        count: Number(e.count || 1),
      });
    }
  }

  await fs.mkdir(OUT_DUAS, { recursive: true });
  await fs.writeFile(
    path.join(OUT_DUAS, 'hisn.json'),
    JSON.stringify({ chapters, total: items.length, items })
  );
  console.log(`Saved hisn.json: ${chapters.length} chapters, ${items.length} supplications`);
}

async function fetchExtraHadithBooks() {
  const books = [
    { key: 'riyad', label: 'Riyad as-Salihin', url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/other_books/riyad_assalihin.json' },
    { key: 'adab', label: 'Al-Adab al-Mufrad', url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/other_books/aladab_almufrad.json' },
    { key: 'shamail', label: 'Ash-Shama’il al-Muhammadiyah', url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/other_books/shamail_muhammadiyah.json' },
    { key: 'bulugh', label: 'Bulugh al-Maram', url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/other_books/bulugh_almaram.json' },
  ];

  await fs.mkdir(OUT_HADITH, { recursive: true });
  for (const b of books) {
    console.log(`Fetching ${b.label}...`);
    const raw = await getJson(b.url);
    const sections = {};
    for (const ch of raw.chapters || []) {
      sections[String(ch.id)] = String(ch.english || ch.arabic || `Chapter ${ch.id}`).trim();
    }
    const hadiths = (raw.hadiths || []).map((h, i) => {
      const narr = h.english?.narrator ? `${String(h.english.narrator).trim()} ` : '';
      const txt = `${narr}${String(h.english?.text || '').trim()}`.replace(/\n\s*\.\s*$/, '').trim();
      return {
        num: h.idInBook ?? h.id ?? i + 1,
        sec: Number(h.chapterId || 0),
        text: txt,
        ar: String(h.arabic || '').trim(),
      };
    });
    const out = { key: b.key, label: b.label, total: hadiths.length, sections, sectionDetails: {}, hadiths };
    await fs.writeFile(path.join(OUT_HADITH, `${b.key}.json`), JSON.stringify(out));
    console.log(`Saved ${b.key}.json: ${hadiths.length} hadiths, ${Object.keys(sections).length} chapters`);
  }
}

await fetchHisn();
await fetchExtraHadithBooks();
