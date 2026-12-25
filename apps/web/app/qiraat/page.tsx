'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mic, Play, Square, Volume2 } from 'lucide-react';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { Button } from '@/components/ui/button';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { cn } from '@/lib/utils';

type TabId = 'makharij' | 'tajweed' | 'qiraat' | 'mistakes' | 'sujud' | 'adab';

const MAKHARIJ = [
  { area: 'Al-Jawf (Oral/Throat Cavity)', letters: 'ا و ي (Long Madd Vowels)', tip: 'Smooth unobstructed breath flowing from chest through open throat and mouth — never nasalize madd letters!' },
  { area: 'Al-Halq — Deepest Throat', letters: 'ء هـ', tip: 'Originates deep near vocal cords. Avoid softening هـ into silence at word endings.' },
  { area: 'Al-Halq — Middle Throat', letters: 'ع ح', tip: 'Gentle constriction of mid-throat. Practice حـ with warm clear breath (like fogging glass) and عـ with resonant depth.' },
  { area: 'Al-Halq — Upper Throat', letters: 'غ خ', tip: 'Back of tongue nears soft palate. Keep خ slightly elevated without scraping excessively.' },
  { area: 'Al-Lisan — Back Tongue', letters: 'ق ك', tip: 'ق hits soft palate deep back (heavy + qalqalah); ك sits slightly forward near hard/soft junction (light + hams breath).' },
  { area: 'Al-Lisan — Mid Tongue', letters: 'ج ش ي', tip: 'Mid-tongue rises cleanly to hard palate. ج must be crisp (stop), NOT soft English “zh”.' },
  { area: 'Al-Lisan — Side Edge', letters: 'ض', tip: 'Unique Arabic letter: one or both lateral edges of tongue press gently against upper molars — never just “d” or “z”!' },
  { area: 'Al-Lisan — Blade & Alveolar', letters: 'ل ن ر', tip: 'ر flips once lightly against upper gum ridge (heavy with Fatha/Dammah, light with Kasra) — never trill wildly!' },
  { area: 'Al-Lisan — Tip & Upper Gum Bases', letters: 'ط د ت', tip: 'ط is heavy/elevated (itbaq); ت has soft puff (hams); د is crisp voiced (qalqalah when sakin).' },
  { area: 'Al-Lisan — Tip & Lower Incisors', letters: 'ص س ز', tip: 'Crisp whistling sibilants (safir). ص stays full-mouth heavy; س and ز stay crisp and light.' },
  { area: 'Al-Lisan — Tip & Upper Tooth Edge', letters: 'ظ ذ ث', tip: 'Tongue tip gently touches outer tip of upper front teeth — NEVER turn ث into س or ذ into ز!' },
  { area: 'Ash-Shafatan (Both Lips)', letters: 'ف ب م و', tip: 'ف: upper teeth lightly touch inner lower lip. ب/م: clean lip closure. و: smooth rounded lips.' },
  { area: 'Al-Khayshum (Nasal Passage)', letters: 'غُنَّة (نّ / مّ / إخفاء)', tip: 'Pure nasal resonance held for 2 natural counts — verify by pinching nose lightly: sound should mute!' },
];

const TAJWEED_RULES = [
  { group: 'Noon Sakinah & Tanween (نْ / ً ٍ ٌ)', items: ['Izhar (Clear): before throat letters ء ه ع ح غ خ — zero nasal hold.', 'Idgham w/ Ghunnah (2×): merge into ي ن م و with nasalization.', 'Idgham w/o Ghunnah: merge cleanly into ل ر — zero nasal hold.', 'Iqlab (2×): flip into light nasal م before ب.', 'Ikhfa (2×): conceal tongue mid-position before remaining 15 letters.'] },
  { group: 'Meem Sakinah (مْ)', items: ['Ikhfa Shafawi (2×): before ب — light soft lip contact.', 'Idgham Shafawi (2×): before م — merge with rich nasal ghunnah.', 'Izhar Shafawi: clear crisp م before all other 26 letters (watch out especially before و and ف!).'] },
  { group: 'Madd (Elongation Rules)', items: ['Madd Tabi’i (2 counts): natural lengthening with no hamzah/sukoon after.', 'Madd Muttasil (4–5 counts): hamzah inside SAME word (e.g., جَاءَ).', 'Madd Munfasil (2/4/5 counts): hamzah in NEXT word (e.g., يَا أَيُّهَا).', 'Madd Lazim (6 counts): permanent sukoon or shaddah after madd (e.g., الضَّالِّينَ).', 'Madd ‘Arid lis-Sukoon (2/4/6): pausing on a letter preceded by madd.'] },
  { group: 'Heavy vs Light (Tafkheem & Tarqeeq)', items: ['Always Heavy (خص ضغط قظ): خ ص ض ط غ ق ظ — elevate back of tongue.', 'Ra (ر) Heavy on Fatha/Dammah; Light on Kasra or after ya sakinah.', 'Lam of Allah (الله): Heavy after Fatha/Dammah; Light after Kasra (بِسْمِ اللَّهِ).'] },
  { group: 'Stop Signs (Waqf Symbols)', items: ['مـ (Lazim): Must stop — continuing changes meaning.', 'لا (La): Do NOT stop mid-thought (resume if forced by breath).', 'ج (Ja’iz): Optional stop or continue equally.', 'قلى (Stop preferred) · صلى (Continue preferred).', '∴ ∴ (Mu’anaqah): Stop at ONE of the two paired dots, never both.'] },
];

const QIRAAT_TEN = [
  { imam: 'Nafi’ (Madinah)', rawis: 'Qalun · Warsh', note: 'Warsh widely recited across North & West Africa.' },
  { imam: 'Ibn Kathir (Makkah)', rawis: 'Al-Bazzi · Qunbul', note: 'Distinguished by crisp connecting ha’ (silah).' },
  { imam: 'Abu ‘Amr (Basra)', rawis: 'Ad-Duri · As-Susi', note: 'Rich assimilation (idgham) features.' },
  { imam: 'Ibn ‘Amir (Damascus)', rawis: 'Hisham · Ibn Dhakwan', note: 'Levantine continuous oral chain.' },
  { imam: '‘Asim (Kufa)', rawis: 'Shu’bah · Hafs', note: 'Hafs ‘an ‘Asim — most widespread worldwide today (incl. this app!).' },
  { imam: 'Hamzah (Kufa)', rawis: 'Khalaf · Khallad', note: 'Known for longer madd & distinct hamzah ease.' },
  { imam: 'Al-Kisa’i (Kufa)', rawis: 'Abu al-Harith · Ad-Duri', note: 'Classical Kufan grammarian & imalah cadence.' },
  { imam: 'Abu Ja’far (Madinah)', rawis: 'Ibn Wardan · Ibn Jammaz', note: 'Teacher of Imam Nafi’ (one of the 3 completing the 10).' },
  { imam: 'Ya’qub (Basra)', rawis: 'Ruways · Rawh', note: 'Preserves classic Basran pausing vowels.' },
  { imam: 'Khalaf al-‘Ashir (Baghdad)', rawis: 'Ishaq · Idris', note: 'Tenth canonical Imam completing the Ten Qira’at.' },
];

const MISTAKES = [
  { mistake: 'Reading ض as plain د or ز (especially in وَلا الضَّالِّينَ)', fix: 'Keep tongue edge against upper molars gently — never English “z” or sharp “d”.' },
  { mistake: 'Adding an extra vowel sound (qalqalah/echo) on NON-qalqalah letters like مْ، لْ، عْ', fix: 'Hold true stillness briefly; only ق ط ب ج د carry bounce when sakin.' },
  { mistake: 'Mixing ث / ذ / ظ with س / ز / ص', fix: 'Step tongue tip cleanly to outer edge of upper front teeth for ث، ذ، ظ.' },
  { mistake: 'Stretching regular Fatha/Kasra/Dammah into accidental extra counts', fix: 'Short vowels = 1 brisk crisp beat; Madd Tabi’i = steady 2 beats.' },
  { mistake: 'Reciting so fast (Hadr) that shaddahs & ghunnah drop out', fix: 'Drop audio speed to 0.75× and shadow Mishary Alafasy ayah-by-ayah cleanly.' },
];

const SUJUD_VERSES = [
  { surah: 7, ayah: 206, name: 'Al-A’raf' },
  { surah: 13, ayah: 15, name: 'Ar-Ra’d' },
  { surah: 16, ayah: 50, name: 'An-Nahl' },
  { surah: 17, ayah: 109, name: 'Al-Isra’' },
  { surah: 19, ayah: 58, name: 'Maryam' },
  { surah: 22, ayah: 18, name: 'Al-Hajj' },
  { surah: 22, ayah: 77, name: 'Al-Hajj (Shafi’i / Hanbali)' },
  { surah: 25, ayah: 60, name: 'Al-Furqan' },
  { surah: 27, ayah: 26, name: 'An-Naml' },
  { surah: 32, ayah: 15, name: 'As-Sajdah' },
  { surah: 38, ayah: 24, name: 'Sad (Hanafi: Wajib)' },
  { surah: 41, ayah: 38, name: 'Fussilat' },
  { surah: 53, ayah: 62, name: 'An-Najm' },
  { surah: 84, ayah: 21, name: 'Al-Inshiqaq' },
  { surah: 96, ayah: 19, name: 'Al-‘Alaq' },
];

export default function QiraatPage() {
  const audio = useQuranAudio();
  const [tab, setTab] = useState<TabId>('makharij');

  // Simple offline Talaffuz Self-Check Recorder (cleanly releases mic tracks on stop/unmount!)
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const qTab = new URLSearchParams(window.location.search).get('tab');
    if (qTab === 'makharij' || qTab === 'tajweed' || qTab === 'qiraat' || qTab === 'mistakes' || qTab === 'sujud' || qTab === 'adab') {
      setTab(qTab);
    }
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (recUrl) URL.revokeObjectURL(recUrl);
    };
  }, [recUrl]);

  const toggleRecord = async () => {
    setMicError(null);
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecRef.current = mr;
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (recUrl) URL.revokeObjectURL(recUrl);
        setRecUrl(URL.createObjectURL(blob));
      };
      mr.start();
      setRecording(true);
    } catch {
      setMicError('Microphone permission unavailable — allow microphone access to compare your recitation.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <EditorialHeader
        title="Qira’at & Talaffuz"
        arabicWatermark="القراءات"
        rightSlot={
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              audio.playRange({
                surah: 1,
                startAyah: 1,
                endAyah: 7,
                surahName: 'Al-Fatihah',
                totalVerses: 7,
                contextLabel: 'Talaffuz Drill',
                skipBismillah: true,
              })
            }
          >
            <Volume2 className="h-3.5 w-3.5" /> Shadow Al-Fatihah
          </Button>
        }
      />

      {/* Interactive Self-Check Talaffuz Recorder */}
      <section className="instrument-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:p-5">
        <div className="min-w-0">
          <div className="font-serif text-xl text-ivory">Voice Self-Check (Talaffuz Mirror)</div>
          <p className="text-xs text-muted">
            Record one ayah on this device (never uploaded anywhere), then replay beside the reciter to sharpen makharij and madd.
          </p>
          {micError && <p className="mt-1 text-xs text-danger">{micError}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={recording ? 'danger' : 'subtle'} size="sm" onClick={toggleRecord}>
            {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-brass" />}
            {recording ? 'Stop Recording' : 'Record My Voice'}
          </Button>
          {recUrl && (
            <audio controls src={recUrl} className="h-8 max-w-[210px]" />
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="no-scrollbar flex flex-wrap gap-1.5">
        {(
          [
            { id: 'makharij', label: '17 Makharij' },
            { id: 'tajweed', label: 'Tajweed Rules' },
            { id: 'mistakes', label: 'Common Mistakes' },
            { id: 'qiraat', label: '10 Qira’at & 7 Ahruf' },
            { id: 'sujud', label: 'Sujud at-Tilawah (15)' },
            { id: 'adab', label: 'Recitation Adab' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              tab === t.id
                ? 'border-brass bg-brass text-brass-contrast font-semibold'
                : 'border-hairline bg-surface text-muted hover:text-ivory'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'makharij' && (
        <div className="space-y-4">
          {/* Clean SVG Schematic of the 5 Major Articulation Regions */}
          <div className="instrument-card flex flex-col items-center gap-3 rounded-2xl p-5 sm:flex-row sm:gap-6">
            <svg viewBox="0 0 260 150" className="h-36 w-full max-w-[260px] shrink-0" aria-label="Five major Makharij regions diagram">
              <rect x="8" y="8" width="244" height="134" rx="18" fill="rgb(var(--raised-rgb))" stroke="rgb(var(--border-rgb))" />
              <circle cx="52" cy="78" r="18" fill="rgb(var(--accent-rgb) / 0.18)" stroke="rgb(var(--accent-rgb))" />
              <text x="52" y="81" textAnchor="middle" fill="rgb(var(--text-rgb))" fontSize="8">1. Lips</text>
              <ellipse cx="114" cy="78" rx="32" ry="22" fill="rgb(var(--sacred-rgb) / 0.16)" stroke="rgb(var(--sacred-rgb))" />
              <text x="114" y="81" textAnchor="middle" fill="rgb(var(--text-rgb))" fontSize="8">2. Tongue</text>
              <ellipse cx="114" cy="36" rx="26" ry="12" fill="rgb(var(--warn-rgb) / 0.16)" stroke="rgb(var(--warn-rgb))" />
              <text x="114" y="39" textAnchor="middle" fill="rgb(var(--text-rgb))" fontSize="7.5">5. Nasal</text>
              <rect x="158" y="56" width="38" height="44" rx="10" fill="rgb(var(--accent-rgb) / 0.14)" stroke="rgb(var(--accent-rgb))" />
              <text x="177" y="81" textAnchor="middle" fill="rgb(var(--text-rgb))" fontSize="7.5">3. Throat</text>
              <ellipse cx="222" cy="78" rx="20" ry="30" fill="rgb(var(--sacred-rgb) / 0.12)" stroke="rgb(var(--sacred-rgb))" />
              <text x="222" y="81" textAnchor="middle" fill="rgb(var(--text-rgb))" fontSize="7">4. Jawf</text>
            </svg>
            <div className="space-y-1.5 text-xs leading-relaxed text-muted">
              <div className="font-serif text-xl text-ivory">Five Major Regions (17 Specific Points)</div>
              <p>
                Every Arabic consonant emerges from one exact physical zone: <strong className="text-ivory">Al-Jawf</strong> (empty cavity), <strong className="text-ivory">Al-Halq</strong> (throat), <strong className="text-ivory">Al-Lisan</strong> (tongue), <strong className="text-ivory">Ash-Shafatan</strong> (lips), and <strong className="text-ivory">Al-Khayshum</strong> (nasal passage). Test any sakin letter by placing a hamzah before it (أَبْ، أَتْ، أَحْ) — wherever the sound stops is its exact makhraj!
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {MAKHARIJ.map((m) => (
              <div key={m.area} className="instrument-card rounded-2xl p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ivory">{m.area}</span>
                  <span className="font-arabic text-xl text-brass">{m.letters}</span>
                </div>
                <p className="text-xs leading-relaxed text-muted">{m.tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tajweed' && (
        <div className="space-y-3">
          {TAJWEED_RULES.map((g) => (
            <section key={g.group} className="instrument-card rounded-2xl p-5 space-y-2.5">
              <h2 className="font-serif text-2xl text-ivory">{g.group}</h2>
              <ul className="space-y-1.5 text-sm leading-relaxed text-ivory/88">
                {g.items.map((it) => (
                  <li key={it} className="border-l-2 border-brass/50 pl-3">{it}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {tab === 'mistakes' && (
        <div className="space-y-3">
          {MISTAKES.map((m) => (
            <div key={m.mistake} className="instrument-card rounded-2xl p-5 space-y-2">
              <div className="text-sm font-semibold text-danger">Common Mistake: {m.mistake}</div>
              <div className="text-sm text-sacred"><strong>How to Fix:</strong> {m.fix}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'qiraat' && (
        <div className="space-y-4">
          <div className="instrument-card rounded-2xl p-5 text-sm leading-relaxed text-ivory/88 space-y-2">
            <h2 className="font-serif text-2xl text-ivory">Understanding the 7 Ahruf &amp; 10 Canonical Qira’at</h2>
            <p>
              The Prophet ﷺ taught that the Qur’an was revealed in <strong>seven modes (Sab’at Ahruf)</strong> to ease recitation across Arab dialects (Sahih al-Bukhari 4992). Over time, ten master reciters transmitted unbroken mass-corroborated (<em>mutawatir</em>) canonical readings (<strong>Qira’at ‘Ashr</strong>), each preserved through two celebrated narrators (Rawis). Zero contradiction exists in core Tawhid or law — every valid Qira’ah carries direct prophetic lineage!
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {QIRAAT_TEN.map((q) => (
              <div key={q.imam} className="instrument-card rounded-2xl p-4 space-y-1">
                <div className="font-serif text-xl text-ivory">{q.imam}</div>
                <div className="font-mono text-[11px] text-brass">{q.rawis}</div>
                <p className="text-xs text-muted">{q.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'sujud' && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SUJUD_VERSES.map((v) => (
            <Link
              key={`${v.surah}:${v.ayah}`}
              href={`/quran?surah=${v.surah}&ayah=${v.ayah}`}
              className="instrument-card flex items-center justify-between rounded-2xl p-4 transition-colors hover:border-brass/60"
            >
              <div>
                <div className="font-serif text-lg text-ivory">{v.name}</div>
                <div className="font-mono text-xs text-brass">Surah {v.surah}:{v.ayah}</div>
              </div>
              <Play className="h-4 w-4 text-brass" />
            </Link>
          ))}
        </div>
      )}

      {tab === 'adab' && (
        <div className="instrument-card rounded-2xl p-5 sm:p-6 space-y-3 text-sm leading-relaxed text-ivory/88">
          <h2 className="font-serif text-2xl text-ivory">Etiquette &amp; Rules of Reading Al-Qur’an</h2>
          <ul className="space-y-2 border-l-2 border-brass/50 pl-4">
            <li>Begin with sincere intention purely for Allah, away from showing off (riya’).</li>
            <li>Seek refuge (Ta’awwudh: A’udhu billahi minash-shaytanir-rajim) before starting, and Bismillah at the start of every surah except At-Tawbah (9).</li>
            <li>Read with calm measured clarity (tartil — 73:4), pausing to reflect on verses of mercy and warning.</li>
            <li>Maintain cleanliness and Wudu when holding a physical printed Mushaf (56:79); never place heavy objects atop it.</li>
            <li>Listen quietly when Qur’an is recited aloud (7:204) instead of talking over it.</li>
            <li>Keep a qualified live teacher whenever possible — Tajweed mastery ultimately passes mouth-to-ear (mushafahah).</li>
          </ul>
        </div>
      )}
    </motion.div>
  );
}
