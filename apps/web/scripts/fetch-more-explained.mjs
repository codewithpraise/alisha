import fs from 'node:fs/promises';
import path from 'node:path';

const DIR = path.resolve('apps/web/public/data/hadith/explained');

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const TARGET_PER_CAT = {
  '1': 81,  // Qur'an (all)
  '2': 10,  // Hadith sciences (all)
  '3': 120, // Creed
  '4': 140, // Fiqh
  '5': 200, // Virtues & Manners
  '6': 100, // Da'wah (all)
  '7': 100, // Seerah
};

const idxPath = path.join(DIR, 'index.json');
const index = JSON.parse(await fs.readFile(idxPath, 'utf8'));

for (const cat of index.categories) {
  const file = path.join(DIR, `cat_${cat.id}.json`);
  let existing = [];
  try { existing = JSON.parse(await fs.readFile(file, 'utf8')); } catch {}
  const seen = new Set(existing.map((x) => String(x.id)));
  const goal = TARGET_PER_CAT[cat.id] || 80;
  if (existing.length >= goal) {
    console.log(`Cat ${cat.id} already at ${existing.length}/${goal}`);
    continue;
  }

  console.log(`Expanding cat ${cat.id} (${cat.title}): ${existing.length} -> ${goal}`);
  let page = 1;
  while (existing.length < goal && page <= 10) {
    const list = await getJson(
      `https://hadeethenc.com/api/v1/hadeeths/list/?language=en&category_id=${cat.id}&page=${page}&per_page=30`
    );
    const stubs = (list.data || []).filter((s) => !seen.has(String(s.id)));
    if ((list.data || []).length === 0) break;

    // Fetch details in polite batches of 6
    for (let i = 0; i < stubs.length && existing.length < goal; i += 6) {
      const batch = stubs.slice(i, i + 6);
      const details = await Promise.all(
        batch.map(async (st) => {
          try {
            return await getJson(
              `https://hadeethenc.com/api/v1/hadeeths/one/?language=en&id=${st.id}`
            );
          } catch {
            return null;
          }
        })
      );
      for (const d of details) {
        if (!d || seen.has(String(d.id))) continue;
        seen.add(String(d.id));
        existing.push({
          id: String(d.id),
          catId: String(cat.id),
          catTitle: cat.title,
          title: d.title || '',
          ar: d.hadeeth_ar || '',
          en: d.hadeeth || '',
          attribution: d.attribution || '',
          grade: d.grade || 'Authentic',
          explanation: d.explanation || '',
          hints: Array.isArray(d.hints) ? d.hints : [],
          words: Array.isArray(d.words_meanings) ? d.words_meanings : [],
        });
      }
    }
    page++;
    const lastPage = Number(list.meta?.last_page || 1);
    if (page > lastPage) break;
  }

  await fs.writeFile(file, JSON.stringify(existing));
  cat.count = existing.length;
  console.log(`  Saved cat_${cat.id}.json: ${existing.length} hadiths`);
}

// Rebuild flat summary index
const items = [];
for (const cat of index.categories) {
  const arr = JSON.parse(await fs.readFile(path.join(DIR, `cat_${cat.id}.json`), 'utf8'));
  for (const h of arr) {
    items.push({ id: h.id, catId: h.catId, title: h.title, grade: h.grade, attribution: h.attribution });
  }
}
index.items = items;
await fs.writeFile(idxPath, JSON.stringify(index));
console.log(`TOTAL explained hadiths offline: ${items.length}`);
