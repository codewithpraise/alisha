# Alisha

An offline-first Islamic worship, knowledge, and daily discipline application built with Next.js 15, Tailwind CSS, TypeScript, and Capacitor for Android.

## Key Capabilities

- **Salah & Mawqit (Hanafi Default)**: Precision astronomical prayer windows via `adhan` with auto-switching between **Karachi (18°)** for Pakistan and **Moonsighting Committee** for UK / high latitudes, saved last GPS location fallback (including Islamabad & London presets), per-prayer ±minute masjid offsets, 10-minute cut-off warnings, exact Hanafi **Makruh / Haram** windows (*Tulu'*, *Istiwa'*, *Isfirar* including the current-day Asr exception), separate **Wajib Witr** tracking, automatic **Qaza Ledger**, and Qibla compass bearing.
- **Al-Qur'an (Offline)**: Full 114 surahs Uthmani script + **Mufti Taqi Usmani** English translation, **Al-Mukhtasar** plain-language consensus summaries, and **Ma'ariful Qur'an** (Hanafi) tafsir. Multi-reciter playback (default **Mishary Rashid Alafasy** + 11 reciters) with `0.5×–2.0×` speed wheel, A–B range loops, repeat counters, Hifz pause delays, sleep timer, MediaSession lock-screen controls, and per-surah offline audio caching.
- **Adhkar & Duas**: Multi-perspective root wisdom and fact-checked scholarly notes across life situations, interactive engraved brass Tasbih ring with haptics/audio, and 54+ curated prophetic & Qur'anic supplications linked directly to reciter audio.
- **Hadith Library (Offline)**: Sahih al-Bukhari, Sahih Muslim, Forty Hadith an-Nawawi, Forty Qudsi, Shah Waliullah's 40, plus HadeethEnc graded hadiths with plain consensus explanations, practical lessons, and Arabic word meanings.
- **Tasks, Muhasabah, Sakinah & Progress**: Salah-anchored daily tasks with full-screen focus veil and live lock-screen timer, private zero-shame Tawbah & 8 Akhlaq character traits, calm guided breathing & Tadabbur reflections, and 100% honest local progress tracking.
- **Android App (Capacitor)**: 3 home-screen widgets (Salah Arc 4×2, Tasks + Next Prayer 4×1, Adhkar / Ayah 4×2), ongoing live Salah countdown notification, and exact `AlarmManager` alerts.

## Development

```bash
cd apps/web
npm install
npm run dev
```

## Build Static Web & Android

```bash
cd apps/web
npm run build
npx cap sync android
```

To rebuild offline corpora:

```bash
cd apps/web
node scripts/fetch-offline-data.mjs
```
