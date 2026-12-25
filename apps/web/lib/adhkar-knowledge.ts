import rawDhikr from './data/ported/dhikr_raw.json';
import rawDuas from './data/ported/duas_raw.json';
import rawDuaCategories from './data/ported/dua_categories_raw.json';
import rawAkhlaq from './data/ported/akhlaq_raw.json';
import rawPrompts from './data/ported/reflection_prompts_raw.json';
import rawVirtues from './data/ported/qr_special_virtue_metadata.json';
import rawFirdaus from './data/ported/qr_firdaus_path_verses.json';
import rawAyat from './data/ported/th_daily_ayat_database.json';
import rawHadiths from './data/ported/th_daily_hadith_database.json';
import type { AudioRangeRequest } from './types';

export interface DhikrLens {
  title: string;
  insight: string;
  proof: string;
  gradingNote?: string;
}

export interface DhikrItem {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  targetDaily: number;
  benefitsCategory: string;
  virtue: string;
  category: string;
  hadithReference: string;
  rootLetters: string;
  rootMeaning: string;
  linguisticBreakdown: string;
  theologicalSignificance: string;
  psychologicalEffect: string;
  khushuVisualization: string;
  perspectives: DhikrLens[];
  lifeSituations: string[];
  quranAudio?: AudioRangeRequest;
  routineGroups?: ('morning' | 'evening' | 'post_salah' | 'sleep')[];
}

export interface LifeSituation {
  id: string;
  label: string;
  prompt: string;
  dhikrIds: string[];
  duaIds: string[];
}

export const LIFE_SITUATIONS: LifeSituation[] = [
  {
    id: 'rizq_anxiety',
    label: 'Rizq, Barakah & Rahmah',
    prompt: 'Sustenance, mercy, career openings, debt relief & calm trust in Allah.',
    dhikrIds: ['istighfar', 'sayyidul_istighfar', 'hasbunallah', 'huda_tuqa_ghina', 'alhamdulillah'],
    duaIds: ['rahmah_hope_affairs', 'rizq_way_out_65_2_3', 'dua_musa_faqir_rizq', 'dua_hasbiyallahu_7x'],
  },
  {
    id: 'burnout_overwhelm',
    label: 'Burned out or stuck',
    prompt: 'Zero willpower, procrastination, or feeling drained.',
    dhikrIds: ['la_hawla', 'ya_hayyu_ya_qayyum', 'subhanallah'],
    duaIds: ['dua_musa_eloquence_speech'],
  },
  {
    id: 'grief_chest',
    label: 'Heavy chest or grief',
    prompt: 'Quiet sorrow, emotional weight, or sleepless worry.',
    dhikrIds: ['yunus_dua', 'salawat', 'ibn_masud_grief', 'istighfar'],
    duaIds: ['dua_distress_yunus', 'dua_ayyub_affliction'],
  },
  {
    id: 'exams_clarity',
    label: 'Exams or hard talk',
    prompt: 'Before an exam, interview, presentation, or difficult conversation.',
    dhikrIds: ['musa_clarity', 'salawat', 'hasbunallah'],
    duaIds: ['dua_musa_eloquence_speech', 'dua_knowledge'],
  },
  {
    id: 'guilt_slip',
    label: 'Slipped into a sin',
    prompt: 'Returning with honesty instead of spiralling in shame.',
    dhikrIds: ['sayyidul_istighfar', 'istighfar', 'yunus_dua'],
    duaIds: ['dua_adam_hawwa_tawbah', 'dua_rabbighfir_warham'],
  },
  {
    id: 'fear_people',
    label: 'Fear or intimidation',
    prompt: 'Unfair pressure, conflict, or feeling outnumbered.',
    dhikrIds: ['hasbunallah', 'tahlil', 'allahu_akbar'],
    duaIds: ['dua_hasbunallah', 'dua_talut_patience_firmness'],
  },
  {
    id: 'health_afiyah',
    label: 'Health & immunity',
    prompt: 'Asking Allah for preservation, ease, and full well-being.',
    dhikrIds: ['afiyah_health', 'alhamdulillah', 'ya_hayyu_ya_qayyum'],
    duaIds: ['dua_ayyub_affliction'],
  },
  {
    id: 'gratitude_drift',
    label: 'Losing gratitude',
    prompt: 'Comparing lives, numbness, or forgetting quiet blessings.',
    dhikrIds: ['alhamdulillah', 'subhanallahi_wa_bihamdihi_azeem', 'allahu_akbar'],
    duaIds: ['dua_sulayman_shukr'],
  },
];

// Enrich ported Adhkar with fact-checked root armor & multi-perspective lenses
const ENRICHMENT: Record<string, Partial<DhikrItem>> = {
  istighfar: {
    rootLetters: 'غ · ف · ر (Gh-F-R)',
    rootMeaning: 'To cover, veil, AND shield like an iron war-helmet (Al-Mighfar)',
    perspectives: [
      {
        title: 'Lens 1 · The War Helmet (Protection & Concealment)',
        insight:
          'From the exact root gh-f-r comes al-mighfar — the iron helmet worn beneath a warrior’s turban (Sahih al-Bukhari 4286). As Imam Ibn al-Qayyim explains in Madarij al-Salikin, a cap covers the head, yet only armor earns the name mighfar because it does two things at once: it conceals (satr) AND deflects lethal blows (wiqayah). Asking for maghfirah asks Allah both to veil your dignity and shield you from the spiritual and worldly fallout of your slips.',
        proof: 'Sahih al-Bukhari 4286 · Ibn al-Qayyim, Madarij al-Salikin',
      },
      {
        title: 'Lens 2 · Anxiety Over Rizq & Repaired Tawakkul',
        insight:
          'Why does seeking forgiveness also unlock provision (rizq)? Natural worry about life is human and not a sin in itself (fitrah), and planning/effort is commanded ("Tie your camel, then rely upon Allah" — Tirmidhi 2517). Yet chronic panic over rizq often masks a subtle slip: placing ultimate trust in material means (asbab) rather than Ar-Razzaq, or doubting His guarantee (Hud 11:6). Istighfar repairs that lapse in tawakkul — immediately aligning the heart with the Qur’anic promises of unexpected provision, rain, strength, and open doors.',
        proof: 'Qur’an 71:10–12 · 11:3, 52 · 65:2–3 · 11:6 · Abu Dawud 1518',
        gradingNote:
          'Scholarly nuance: The standalone chain of Abu Dawud 1518 ("whoever persists in istighfar...") includes Al-Hakam ibn Mus’ab, noted as majhul by al-Albani, while Hafiz Ibn Hajar (Al-Amali) and Ahmad Shakir graded it Hasan through supporting pathways. Regardless, its three promises are established directly in the Qur’an by combining Nuh 71:10–12 with At-Talaq 65:2–3.',
      },
    ],
    lifeSituations: ['rizq_anxiety', 'guilt_slip', 'grief_chest'],
    routineGroups: ['morning', 'evening', 'post_salah', 'sleep'],
  },
  subhanallah: {
    rootLetters: 'س · ب · ح (S-B-H)',
    rootMeaning: 'To swim or glide swiftly across deep water without sinking',
    perspectives: [
      {
        title: 'Gliding Above Bitterness',
        insight:
          'Subh shares its root with swimming and celestial orbits gliding effortlessly through space (An-Nazi’at 79:3). Saying SubhanAllah declares that Allah is infinitely above every flaw, injustice, or miscalculation — anchoring your heart above drowning when timing hurts or plans collapse.',
        proof: 'Qur’an 79:3 · Sahih Muslim 2698',
      },
      {
        title: 'Two Pillars of Speech',
        insight:
          'Tasbih clears the mind of false ideas about Allah; Tahmid then fills that clean vessel with gratitude. That is why the Prophet ﷺ joined them constantly.',
        proof: 'Sahih Muslim 223',
      },
    ],
    lifeSituations: ['burnout_overwhelm', 'grief_chest'],
    routineGroups: ['post_salah', 'morning', 'evening', 'sleep'],
  },
  alhamdulillah: {
    rootLetters: 'ح · م · د (H-M-D)',
    rootMeaning: 'Unconditional praise rooted in love — distinct from reactive thanks (shukr)',
    perspectives: [
      {
        title: 'Hamd vs. Shukr (Praise Before Understanding)',
        insight:
          'Shukr responds to a specific favor handed to you. Hamd goes deeper: praising Allah with love for who He is, even before you can see the wisdom behind a hardship or closed door.',
        proof: 'Qur’an 1:2 · Sahih al-Bukhari 6099',
      },
      {
        title: 'The Rope and the Net',
        insight:
          'Classical scholars describe gratitude as both qayd (the rope that secures blessings already in your hand) and sayd (the net that draws unseen blessings toward you), fulfilling Surah Ibrahim 14:7.',
        proof: 'Qur’an 14:7 · Sahih Muslim 223',
      },
    ],
    lifeSituations: ['gratitude_drift', 'health_afiyah'],
    routineGroups: ['post_salah', 'morning', 'evening', 'sleep'],
  },
  allahu_akbar: {
    rootLetters: 'ك · ب · ر (K-B-R)',
    rootMeaning: 'Greater than every competing weight, deadline, or fear',
    perspectives: [
      {
        title: 'The Comparative Reset',
        insight:
          'Notice it says Akbar ("Greater"), not merely Kabir ("Great"). Every time you say it, you place whatever dominates your thoughts — money, status, rejection, grief — beside Allah and restore true proportion.',
        proof: 'Sahih Muslim 400 · Sahih al-Bukhari 6406',
      },
    ],
    lifeSituations: ['fear_people', 'gratitude_drift'],
    routineGroups: ['post_salah', 'sleep'],
  },
  la_hawla: {
    rootLetters: 'ح · و · ل (H-W-L)',
    rootMeaning: 'Shift, pivot, and movement from one state into another',
    perspectives: [
      {
        title: 'Cure for Self-Reliance Burnout',
        insight:
          'Hawl is the ability to turn from laziness to focus, from sin to repentance, or from helplessness to strength; quwwah is the fuel to sustain that change. Burnout deepens when we act as though our willpower must generate itself. Hawqalah plugs finite human effort into inexhaustible Divine power.',
        proof: 'Sahih al-Bukhari 4205 · Sahih Muslim 2704',
      },
    ],
    lifeSituations: ['burnout_overwhelm', 'guilt_slip'],
    routineGroups: ['morning', 'evening'],
  },
  hasbunallah: {
    rootLetters: 'و · ك · ل (W-K-L)',
    rootMeaning: 'Al-Wakeel: the Supreme Advocate entrusted with full representation',
    perspectives: [
      {
        title: 'Power of Attorney Above Human Means',
        insight:
          'Ibrahim (AS) spoke these exact words while flung toward the fire (Bukhari 4563). The fire did not vanish — Allah altered its very effect into coolness and safety (21:69). Handing the case to Al-Wakeel changes who carries the outcome.',
        proof: 'Qur’an 3:173 · 21:69 · Sahih al-Bukhari 4563',
      },
    ],
    lifeSituations: ['rizq_anxiety', 'fear_people', 'exams_clarity'],
    quranAudio: { surah: 3, startAyah: 173, endAyah: 173, surahName: 'Ali ‘Imran' },
    routineGroups: ['morning', 'evening'],
  },
  salawat: {
    rootLetters: 'ص · ل · و (S-L-W)',
    rootMeaning: 'Asking Allah to elevate, honor, and send mercy upon the Messenger ﷺ',
    perspectives: [
      {
        title: 'When Your Own Problems Feel Too Tangled to Word',
        insight:
          'Ubayy ibn Ka’b asked: "What if I devote all of my voluntary supplication time to sending Salawat upon you?" The Prophet ﷺ answered: "Then your worries will be sufficed, and your sins will be forgiven." Stepping outside anxious self-absorption draws ten mercies directly from Allah for every single Salawat (Muslim 384).',
        proof: 'Jami’ at-Tirmidhi 2457 (Hasan Sahih) · Sahih Muslim 384',
      },
    ],
    lifeSituations: ['grief_chest', 'exams_clarity', 'rizq_anxiety'],
    routineGroups: ['morning', 'evening'],
  },
  subhanallahi_wa_bihamdihi_azeem: {
    rootLetters: 'س · ب · ح / ع · ظ · م',
    rootMeaning: 'Two phrases light on the tongue, immense on the Scale (Al-Mizan)',
    perspectives: [
      {
        title: 'Minimal Friction, Enduring Weight',
        insight:
          'The closing hadith of Sahih al-Bukhari highlights that Allah loves phrases gentle enough for an exhausted tongue to repeat anywhere — walking, commuting, resting — yet heavier than towering deeds in sincerity.',
        proof: 'Sahih al-Bukhari 6406',
      },
    ],
    lifeSituations: ['gratitude_drift', 'burnout_overwhelm'],
    routineGroups: ['morning', 'evening'],
  },
  tahlil: {
    rootLetters: 'أ · ل · ه (A-L-H)',
    rootMeaning: 'Absolute oneness of devotion — freeing the heart from lesser masters',
    perspectives: [
      {
        title: 'Psychological Liberation',
        insight:
          'Every time the heart says "La ilaha illallah", it evicts competing fears — approval of people, algorithms, income volatility — and declares only One Sovereign holds real authority.',
        proof: 'Sahih al-Bukhari 3293 · Sahih Muslim 2691',
      },
    ],
    lifeSituations: ['fear_people', 'rizq_anxiety'],
    routineGroups: ['morning', 'evening', 'post_salah'],
  },
  ya_hayyu_ya_qayyum: {
    rootLetters: 'ح · ي · ي / ق · و · م',
    rootMeaning: 'The Ever-Living who independently sustains every atom across time',
    perspectives: [
      {
        title: 'Asking for Repair, Not Just Coping',
        insight:
          'Pairing Al-Hayy (unbroken life) with Al-Qayyum (the One who keeps reality standing) precedes asking: "Set right all of my affairs, and never leave me to myself for even the blink of an eye." It is a direct safeguard against spiritual overconfidence.',
        proof: 'Sunan an-Nasa’i al-Kubra 10405 · Mustadrak al-Hakim (Hasan)',
      },
    ],
    lifeSituations: ['burnout_overwhelm', 'health_afiyah', 'grief_chest'],
    routineGroups: ['morning', 'evening'],
  },
  afiyah_health: {
    rootLetters: 'ع · ف · و (‘A-F-W)',
    rootMeaning: 'To erase harm cleanly and preserve whole well-being (immunity + peace)',
    perspectives: [
      {
        title: 'Ask for ‘Afiyah — Not Merely Endurance',
        insight:
          'The Prophet ﷺ advised asking for ‘Afiyah because "nothing better is given after certainty of faith (yaqeen) than ‘Afiyah." Asking for patience alone may brace you inside a trial; asking for ‘Afiyah requests preservation in faith, mind, hearing, sight, body, and family before damage lands.',
        proof: 'Sunan Abi Dawud 5090 · Jami’ at-Tirmidhi 3514',
      },
    ],
    lifeSituations: ['health_afiyah'],
    routineGroups: ['morning', 'evening'],
  },
  huda_tuqa_ghina: {
    rootLetters: 'ه · د · ي / غ · ن · ي',
    rootMeaning: 'Four pillars: guidance, awareness, dignity, and inner sufficiency',
    perspectives: [
      {
        title: 'Ghina Is Richness of the Soul',
        insight:
          'Wealth in the hand can still leave a heart starving. Here you ask for ghina alongside ‘afaf (self-restraint and dignity) — meaning contentment that stays unshaken even when external numbers fluctuate.',
        proof: 'Sahih Muslim 2721',
      },
    ],
    lifeSituations: ['rizq_anxiety', 'gratitude_drift'],
    routineGroups: ['morning'],
  },
};

const EXTRA_ADHKAR: DhikrItem[] = [
  {
    id: 'sayyidul_istighfar',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      'Allahumma Anta Rabbi la ilaha illa Ant, khalaqtani wa ana ‘abduk, wa ana ‘ala ‘ahdika wa wa‘dika mastata‘t, a‘udhu bika min sharri ma sana‘t, abu’u laka bini‘matika ‘alayya wa abu’u bidhanbi, faghfir li fa-innahu la yaghfirudh-dhunuba illa Ant.',
    translation:
      'O Allah, You are my Lord; there is none worthy of worship besides You. You created me and I am Your servant, upholding Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I return acknowledging Your blessings upon me, and I acknowledge my sin — so forgive me, for none forgives sins except You.',
    targetDaily: 1,
    benefitsCategory: 'Master Repentance & Night Protection',
    virtue:
      'Whoever says it with firm conviction in the morning and dies before evening enters Paradise, and likewise from evening until morning.',
    category: 'istighfar',
    hadithReference: 'Sahih al-Bukhari 6306',
    rootLetters: 'ب · و · أ (B-W-’)',
    rootMeaning: 'To come home and settle with full, unhidden acknowledgment',
    linguisticBreakdown:
      'Twice you say "abu’u" ("I return acknowledging"): first acknowledging Allah’s blessings, and only second acknowledging your shortcomings.',
    theologicalSignificance:
      'Repentance is framed inside gratitude rather than self-hatred. Remember what Allah gave before confessing what you mishandled.',
    psychologicalEffect:
      'Interrupts toxic shame spirals by holding honesty and gratitude in the exact same breath.',
    khushuVisualization:
      'Picture returning home after a dusty journey: setting down excuses at the door, thanking the Host for keeping the lamps lit, and asking to be washed clean.',
    perspectives: [
      {
        title: 'Why Blessings Come Before Sins',
        insight:
          'Starting with "abu’u laka bini‘matika ‘alayya" dissolves pride AND despair simultaneously: pride dies because every strength is gifted; despair dies because the Giver clearly wants you close.',
        proof: 'Sahih al-Bukhari 6306',
      },
    ],
    lifeSituations: ['guilt_slip', 'rizq_anxiety'],
    routineGroups: ['morning', 'evening'],
  },
  {
    id: 'yunus_dua',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    transliteration: 'La ilaha illa Anta Subhanaka inni kuntu minaz-zalimin.',
    translation:
      'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    targetDaily: 33,
    benefitsCategory: 'Deliverance From Deep Distress',
    virtue:
      'No Muslim supplicates with this phrase for anything except that Allah responds to him.',
    category: 'istighfar',
    hadithReference: 'Qur’an 21:87 · Jami’ at-Tirmidhi 3505 (Sahih)',
    rootLetters: 'ظ · ل · م (Z-L-M)',
    rootMeaning: 'Placing something outside its rightful place',
    linguisticBreakdown:
      'Remarkably, Yunus (AS) uttered NO verb of request — only Tawhid, Tasbih, and honest self-ownership.',
    theologicalSignificance:
      'Trapped inside three darknesses — night, ocean depths, and the whale — Yunus cleared Allah of blame before anything changed externally.',
    psychologicalEffect:
      'Breaks victimhood and paralysis by owning what belongs to you while trusting Allah with what does not.',
    khushuVisualization:
      'Sense how vast the ocean feels, then realize the One hearing you is closer than your own breath.',
    perspectives: [
      {
        title: 'A Prayer With No Imperative Verb',
        insight:
          'Sometimes desperation tries to micromanage Allah’s solution. Yunus’s prayer teaches that radical honesty and praise carry more weight than a scripted demand.',
        proof: 'Qur’an 21:87–88 · Jami’ at-Tirmidhi 3505',
      },
    ],
    lifeSituations: ['grief_chest', 'guilt_slip', 'burnout_overwhelm'],
    quranAudio: { surah: 21, startAyah: 87, endAyah: 87, surahName: 'Al-Anbiya' },
    routineGroups: ['evening'],
  },
  {
    id: 'ibn_masud_grief',
    arabic:
      'اللَّهُمَّ إِنِّي عَبْدُكَ، ابْنُ عَبْدِكَ، ابْنُ أَمَتِكَ، نَاصِيَتِي بِيَدِكَ، مَاضٍ فِيَّ حُكْمُكَ، عَدْلٌ فِيَّ قَضَاؤُكَ، أَسْأَلُكَ بِكُلِّ اسْمٍ هُوَ لَكَ... أَنْ تَجْعَلَ الْقُرْآنَ رَبِيعَ قَلْبِي، وَنُورَ صَدْرِي، وَجَلَاءَ حُزْنِي، وَذَهَابَ هَمِّي',
    transliteration:
      'Allahumma inni ‘abduk, ibnu ‘abdik, ibnu amatik, nasiyati biyadik, madin fiyya hukmuk, ‘adlun fiyya qada’uk... an taj‘alal-Qur’ana rabi‘a qalbi, wa nura sadri, wa jala’a huzni, wa dhahaba hammi.',
    translation:
      'O Allah, I am Your servant, child of Your servants; my forelock is in Your hand, Your decree executes upon me, and Your judgment is just... make the Qur’an the spring rain of my heart, the light of my chest, the clearing of my grief, and the departure of my anxiety.',
    targetDaily: 1,
    benefitsCategory: 'Grief & Anxiety Relief',
    virtue:
      'Whoever says it when struck by anxiety or grief, Allah replaces their sorrow with relief and joy.',
    category: 'protection',
    hadithReference: 'Musnad Ahmad 3712 (Sahih)',
    rootLetters: 'ر · ب · ع / ج · ل · و',
    rootMeaning: 'Rabi’ = spring rain reviving dead soil; Jala’ = polishing rust off iron',
    linguisticBreakdown:
      'Rather than asking for a shallow distraction, it asks the Qur’an to revive dry earth (rabi’) and burnish dull grief off the mirror of the heart (jala’).',
    theologicalSignificance:
      'Begins with total surrender ("Your judgment is just") even when the heart aches.',
    psychologicalEffect:
      'Moves emotion from trapped heaviness toward nourished stillness and perspective.',
    khushuVisualization:
      'Imagine warm spring rain landing softly on dry, cracked ground — seeds you forgot were there beginning to stir.',
    perspectives: [
      {
        title: 'Why Sadness Is Treated Like Rust',
        insight:
          'In Arabic, jala’ is used for polishing oxidation off a blade or mirror. Grief clouds reflection; the Qur’an clears the lens so life becomes readable again.',
        proof: 'Musnad Ahmad 3712',
      },
    ],
    lifeSituations: ['grief_chest'],
  },
  {
    id: 'musa_clarity',
    arabic:
      'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي',
    transliteration:
      'Rabbish-rah li sadri, wa yassir li amri, wahlul ‘uqdatan min lisani, yafqahu qawli.',
    translation:
      'My Lord, expand my chest for me, make my task easy for me, and untie the knot from my tongue so they may understand my speech.',
    targetDaily: 3,
    benefitsCategory: 'Clarity, Courage & Speech',
    virtue:
      'Prophet Musa’s immediate prayer when given the most intimidating mission of his life.',
    category: 'reliance',
    hadithReference: 'Qur’an 20:25–28',
    rootLetters: 'ش · ر · ح (Sh-R-H)',
    rootMeaning: 'To widen, open out, and relieve constriction in the chest',
    linguisticBreakdown:
      'Notice the order: first internal space (sadri), then smooth logistics (amri), then clear expression (lisani), finally true comprehension in listeners.',
    theologicalSignificance:
      'Inner expansion comes before external ease; you can only speak calmly when the chest stops closing in.',
    psychologicalEffect:
      'Ideal breathing anchor immediately before exams, interviews, teaching, or difficult family conversations.',
    khushuVisualization:
      'Exhale slowly, sensing tightness across your ribs open out before a single word leaves your mouth.',
    perspectives: [
      {
        title: 'Why Musa Asked for His Chest Before His Task',
        insight:
          'An anxious chest makes even simple tasks feel knotted. When Allah grants inshirah (spaciousness), competence and calm speech follow naturally.',
        proof: 'Qur’an 20:25–28 · Surah Ash-Sharh 94:1',
      },
    ],
    lifeSituations: ['exams_clarity', 'burnout_overwhelm'],
    quranAudio: { surah: 20, startAyah: 25, endAyah: 28, surahName: 'Ta-Ha' },
  },
];

type RawDhikrRecord = (typeof rawDhikr)[number];

const mappedPorted: DhikrItem[] = rawDhikr.map((item: RawDhikrRecord) => {
  const extra = ENRICHMENT[item.id] ?? {};
  return {
    id: item.id,
    arabic: item.arabic,
    transliteration: item.transliteration,
    translation: item.translation,
    targetDaily: item.target_daily,
    benefitsCategory: item.benefits_category,
    virtue: item.virtue,
    category: item.category,
    hadithReference: item.hadith_reference,
    rootLetters: extra.rootLetters ?? '—',
    rootMeaning: extra.rootMeaning ?? item.benefits_category,
    linguisticBreakdown: Array.isArray(item.linguistic_breakdown)
      ? item.linguistic_breakdown
          .map((w) => `${w.word} — ${w.meaning} (${w.root_concept})`)
          .join(' · ')
      : String(item.linguistic_breakdown || ''),
    theologicalSignificance: item.theological_significance,
    psychologicalEffect: item.psychological_spiritual_effect,
    khushuVisualization: item.khushu_visualization,
    perspectives: extra.perspectives ?? [
      {
        title: 'Reflective Context',
        insight: item.theological_significance,
        proof: item.hadith_reference,
      },
    ],
    lifeSituations: extra.lifeSituations ?? [],
    quranAudio: extra.quranAudio,
    routineGroups: extra.routineGroups,
  };
});

export const ADHKAR_LIBRARY: DhikrItem[] = [
  ...mappedPorted.slice(0, 1), // istighfar first
  EXTRA_ADHKAR[0], // sayyidul istighfar
  ...mappedPorted.slice(1),
  ...EXTRA_ADHKAR.slice(1),
];

export const DHIKR_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'morning', label: 'Morning' },
  { id: 'evening', label: 'Evening' },
  { id: 'post_salah', label: 'Post-Salah' },
  { id: 'istighfar', label: 'Istighfar' },
  { id: 'tasbih', label: 'Tasbih' },
  { id: 'tahmeed', label: 'Hamd' },
  { id: 'takbeer', label: 'Takbir' },
  { id: 'reliance', label: 'Tawakkul' },
  { id: 'protection', label: 'Protection' },
  { id: 'salawat', label: 'Salawat' },
  { id: 'health', label: '‘Afiyah' },
] as const;

export interface DuaItem {
  id: string;
  title: string;
  category: string;
  categoryName: string;
  categoryAr: string;
  arabic: string;
  transliteration: string;
  translation: string;
  sourceType: string;
  sourceReference: string;
  authenticityGrade: string;
  recommendedContext: string;
  repeatCount: number;
  notes: string;
  quranAudio?: AudioRangeRequest;
}

const DUA_QURAN_AUDIO: Record<string, AudioRangeRequest> = {
  dua_ayat_al_kursi: { surah: 2, startAyah: 255, endAyah: 255, surahName: 'Al-Baqarah' },
  dua_hasbiyallahu_7x: { surah: 9, startAyah: 129, endAyah: 129, surahName: 'At-Tawbah' },
  dua_distress_yunus: { surah: 21, startAyah: 87, endAyah: 87, surahName: 'Al-Anbiya' },
  dua_ayyub_affliction: { surah: 21, startAyah: 83, endAyah: 83, surahName: 'Al-Anbiya' },
  dua_hasbunallah: { surah: 3, startAyah: 173, endAyah: 173, surahName: 'Ali ‘Imran' },
  dua_adam_hawwa_tawbah: { surah: 7, startAyah: 23, endAyah: 23, surahName: 'Al-A‘raf' },
  dua_rabbighfir_warham: { surah: 23, startAyah: 118, endAyah: 118, surahName: 'Al-Mu’minun' },
  dua_rabbana_la_tuzigh: { surah: 3, startAyah: 8, endAyah: 8, surahName: 'Ali ‘Imran' },
  dua_musa_faqir_rizq: { surah: 28, startAyah: 24, endAyah: 24, surahName: 'Al-Qasas' },
  dua_knowledge: { surah: 20, startAyah: 114, endAyah: 114, surahName: 'Ta-Ha' },
  dua_musa_eloquence_speech: { surah: 20, startAyah: 25, endAyah: 28, surahName: 'Ta-Ha' },
  dua_parents_mercy_isra: { surah: 17, startAyah: 24, endAyah: 24, surahName: 'Al-Isra' },
  dua_parents_believers_hisab: { surah: 14, startAyah: 41, endAyah: 41, surahName: 'Ibrahim' },
  dua_family_qurrata_ayun: { surah: 25, startAyah: 74, endAyah: 74, surahName: 'Al-Furqan' },
  dua_ibrahim_muqimas_salah: { surah: 14, startAyah: 40, endAyah: 40, surahName: 'Ibrahim' },
  dua_talut_patience_firmness: { surah: 2, startAyah: 250, endAyah: 250, surahName: 'Al-Baqarah' },
  dua_sulayman_shukr: { surah: 27, startAyah: 19, endAyah: 19, surahName: 'An-Naml' },
};

export const DUA_CATEGORIES = rawDuaCategories.map((c) => ({
  id: c.id,
  name: c.name,
  nameAr: c.name_ar,
}));

export const CURATED_DUAS: DuaItem[] = rawDuas.map((d) => ({
  id: d.id,
  title: d.title,
  category: d.category,
  categoryName: d.category_name,
  categoryAr: d.category_ar,
  arabic: d.arabic,
  transliteration: d.transliteration,
  translation: d.translation,
  sourceType: d.source_type,
  sourceReference: d.source_reference,
  authenticityGrade: d.authenticity_grade,
  recommendedContext: d.recommended_context,
  repeatCount: d.repeat_count,
  notes: d.notes,
  quranAudio: DUA_QURAN_AUDIO[d.id],
}));

export const AKHLAQ_TRAITS = rawAkhlaq;
export const REFLECTION_PROMPTS: string[] = rawPrompts;
export const SPECIAL_VIRTUES = rawVirtues;
export const FIRDAUS_VERSES = rawFirdaus;

export interface CuratedAyah {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahRange: string;
  theme: string;
  category: string;
  arabic: string;
  translation: string;
  commentary: string;
  whyItMatters: string;
  practicalStep: string;
  source: string;
  audio: AudioRangeRequest;
}

function parseAyahRange(rangeStr: string): { start: number; end: number } {
  const parts = String(rangeStr).split(/[-–]/).map((s) => parseInt(s.trim(), 10));
  const start = Number.isFinite(parts[0]) && parts[0] > 0 ? parts[0] : 1;
  const end = Number.isFinite(parts[1]) && parts[1] >= start ? parts[1] : start;
  return { start, end };
}

export const CURATED_DAILY_AYAT: CuratedAyah[] = rawAyat.map((a) => {
  const { start, end } = parseAyahRange(String(a.ayah_number));
  return {
    id: a.id,
    surahNumber: a.surah_number,
    surahName: a.surah_name,
    ayahRange: String(a.ayah_number),
    theme: a.theme,
    category: a.category,
    arabic: a.arabic,
    translation: a.translation,
    commentary: a.scholar_commentary,
    whyItMatters: a.why_it_matters_today,
    practicalStep: Array.isArray(a.practical_implementation)
      ? a.practical_implementation.join(' ')
      : String(a.practical_implementation || ''),
    source: a.tafsir_source,
    audio: { surah: a.surah_number, startAyah: start, endAyah: end, surahName: a.surah_name },
  };
});

export interface CuratedHadith {
  id: string;
  collection: string;
  hadithNumber: string;
  grade: string;
  narrator: string;
  theme: string;
  category: string;
  arabic: string;
  translation: string;
  commentary: string;
  whyItMatters: string;
  practicalStep: string;
  sharhSource: string;
}

export const CURATED_DAILY_HADITHS: CuratedHadith[] = rawHadiths.map((h) => ({
  id: h.id,
  collection: h.collection,
  hadithNumber: String(h.hadith_number),
  grade: h.grade,
  narrator: h.narrator,
  theme: h.theme,
  category: h.category,
  arabic: h.arabic,
  translation: h.translation,
  commentary: h.scholar_commentary,
  whyItMatters: h.why_it_matters_today,
  practicalStep: Array.isArray(h.practical_implementation)
    ? h.practical_implementation.join(' ')
    : String(h.practical_implementation || ''),
  sharhSource: h.sharh_source,
}));
