import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'data', 'quran', 'tajweed');

async function fetchWithRetry(url, retries = 3) {
  let err;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Alisha-Tajweed-Builder/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      err = e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw err;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const ids = Array.from({ length: 114 }, (_, i) => i + 1);
  let idx = 0;
  let saved = 0;

  const workers = Array.from({ length: 6 }, async () => {
    while (true) {
      const current = idx++;
      if (current >= ids.length) break;
      const s = ids[current];
      const outFile = path.join(OUT_DIR, `${s}.json`);
      const data = await fetchWithRetry(
        `https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${s}`
      );
      const map = {};
      for (const v of data.verses || []) {
        const ayahNum = v.verse_key.split(':')[1];
        // Strip Quran.com trailing verse marker <span class=end>..</span> so our styled ayah glyph handles it cleanly
        const cleaned = String(v.text_uthmani_tajweed || '')
          .replace(/<span[^>]*class=["']?end["']?[^>]*>[\s\S]*?<\/span>/gi, '')
          .trim();
        map[ayahNum] = cleaned;
      }
      await fs.writeFile(outFile, JSON.stringify(map), 'utf-8');
      saved++;
    }
  });

  await Promise.all(workers);
  console.log(`Saved Tajweed markup for ${saved}/114 surahs -> ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
