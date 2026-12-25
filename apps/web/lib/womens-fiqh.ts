export interface WomensDuaItem {
  id: string;
  title: string;
  situation: 'pain' | 'bleeding_distress' | 'emotional' | 'pregnancy_birth' | 'recovery';
  arabic: string;
  transliteration: string;
  translation: string;
  howTo: string;
  reference: string;
  audioSurah?: number;
  audioStart?: number;
  audioEnd?: number;
}

export const WOMENS_DUAS: WomensDuaItem[] = [
  {
    id: 'pain_right_hand',
    title: 'Prophetic Cure for Period Cramps & Body Pain',
    situation: 'pain',
    arabic: 'بِسْمِ اللَّهِ (٣×) — أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (٧×)',
    transliteration: 'Bismillah (3×) — A‘udhu billahi wa qudratihi min sharri ma ajidu wa uhadhir (7×).',
    translation: 'In the name of Allah (3×). I seek refuge in Allah and His power from the evil of what I feel and fear (7×).',
    howTo: 'Place your right hand directly over the area that aches (lower abdomen or lower back), recite Bismillah 3 times, then the second phrase 7 times with calm slow breathing.',
    reference: 'Sahih Muslim 2202',
  },
  {
    id: 'rabban_nas_shifa',
    title: 'Complete Shifa & Relief from Pain',
    situation: 'pain',
    arabic: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
    transliteration: 'Allahumma Rabban-nas, adh-hibil-ba’s, ishfi wa Antash-Shafi, la shifa’a illa shifa’uka, shifa’an la yughadiru saqama.',
    translation: 'O Allah, Lord of mankind, remove the pain. Heal, for You are the Healer; there is no healing except Your healing — a healing that leaves no trace of illness.',
    reference: 'Sahih al-Bukhari 5675 · Sahih Muslim 2191',
    howTo: 'The Prophet ﷺ would pass his right hand gently over the one in pain while reciting this.',
  },
  {
    id: 'ease_hard_day',
    title: 'Making Heavy Cramps & Hard Days Easy',
    situation: 'pain',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    transliteration: 'Allahumma la sahla illa ma ja‘altahu sahla, wa Anta taj‘alul-hazna idha shi’ta sahla.',
    translation: 'O Allah, nothing is easy except what You make easy, and You make what is difficult easy whenever You will.',
    reference: 'Sahih Ibn Hibban 974 (Sahih)',
    howTo: 'Repeat quietly whenever nausea, backache, or sharp waves feel overwhelming.',
  },
  {
    id: 'ayyub_pain',
    title: 'Prophet Ayyub’s Gentle Plea in Physical Trial',
    situation: 'pain',
    arabic: 'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ',
    transliteration: 'Anni massaniyad-durru wa Anta arhamur-rahimin.',
    translation: 'Indeed, adversity has touched me — and You are the Most Merciful of the merciful.',
    reference: 'Qur’an 21:83',
    howTo: 'Notice the dignity: simply placing physical discomfort before Arhamur-Rahimin without complaining bitterly.',
    audioSurah: 21,
    audioStart: 83,
    audioEnd: 83,
  },
  {
    id: 'ruqyah_jibril',
    title: 'Ruqyah of Jibril for Comfort & Healing',
    situation: 'bleeding_distress',
    arabic: 'بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ، اللَّهُ يَشْفِيكَ، بِسْمِ اللَّهِ أَرْقِيكَ',
    transliteration: 'Bismillahi arqik, min kulli shay’in yu’dhik, min sharri kulli nafsin aw ‘ayni hasid, Allahu yashfik, bismillahi arqik.',
    translation: 'In the name of Allah I perform ruqyah for you from everything that harms you, from the harm of every soul or envious eye — may Allah heal you.',
    reference: 'Sahih Muslim 2186',
    howTo: 'You can recite this over yourself (or a sister/daughter/mother). For prolonged or unusually heavy bleeding, always pair du’a with medical evaluation.',
  },
  {
    id: 'fatihah_shifa',
    title: 'Surah Al-Fatihah as Ruqyah & Comfort',
    situation: 'bleeding_distress',
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ...',
    transliteration: 'Al-Fatihah (1:1–7) recited with intention of du’a and healing.',
    translation: 'Recited softly for healing and peace (note Hanafi fiqh allows reciting short verses strictly with the intention of du’a/thana during Hayd — listen anytime freely).',
    reference: 'Sahih al-Bukhari 2276',
    howTo: 'Or simply play the recitation audio calmly while resting with a warm compress.',
    audioSurah: 1,
    audioStart: 1,
    audioEnd: 7,
  },
  {
    id: 'anxiety_pms',
    title: 'For Emotional Heaviness, PMS & Tearfulness',
    situation: 'emotional',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    transliteration: 'Allahumma inni a‘udhu bika minal-hammi wal-hazan, wal-‘ajzi wal-kasal, wal-bukhli wal-jubn, wa dala‘id-dayni wa ghalabatir-rijal.',
    translation: 'O Allah, I seek refuge in You from worry and grief, helplessness and exhaustion, stinginess and cowardice, crushing debt, and being overwhelmed.',
    reference: 'Sahih al-Bukhari 2893',
    howTo: 'Beautiful during hormonally low or exhausted days when everything feels heavier than usual.',
  },
  {
    id: 'ya_hayyu_exhaustion',
    title: 'When Drained, Irritable or Overwhelmed',
    situation: 'emotional',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ',
    transliteration: 'Ya Hayyu Ya Qayyumu birahmatika astaghith, aslih li sha’ni kullahu wa la takilni ila nafsi tarfata ‘ayn.',
    translation: 'O Ever-Living, O Sustainer, in Your mercy I seek relief. Set right all my affairs and do not leave me to myself even for the blink of an eye.',
    reference: 'Sunan an-Nasa’i al-Kubra 10405 (Hasan)',
    howTo: 'Permissible completely during Hayd & Nifas; takes 10 seconds to calm a racing chest.',
  },
  {
    id: 'yunus_heavy_heart',
    title: 'Yunus’s Du’a When You Feel Spiritually Distant',
    situation: 'emotional',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    transliteration: 'La ilaha illa Anta Subhanaka inni kuntu minaz-zalimin.',
    translation: 'There is no deity except You; exalted are You. Indeed I have been of the wrongdoers.',
    reference: 'Qur’an 21:87 · Jami’ at-Tirmidhi 3505',
    howTo: 'Skipping prayer on your period is obedience to Allah, NOT distance from Him — this du’a restores closeness instantly.',
    audioSurah: 21,
    audioStart: 87,
    audioEnd: 87,
  },
  {
    id: 'zakariyya_righteous_family',
    title: 'For Righteous Offspring & Ease in Fertility',
    situation: 'pregnancy_birth',
    arabic: 'رَبِّ هَبْ لِي مِنْ لَدُنْكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ',
    transliteration: 'Rabbi hab li min ladunka dhurriyyatan tayyibah, innaka Sami‘ud-du‘a.',
    translation: 'My Lord, grant me from Yourself a good offspring. Indeed, You are the Hearer of supplication.',
    reference: 'Qur’an 3:38',
    howTo: 'Recited by Prophet Zakariyya (AS) alongside quiet hope and persistence.',
    audioSurah: 3,
    audioStart: 38,
    audioEnd: 38,
  },
  {
    id: 'qurrata_ayun_pregnancy',
    title: 'Comfort of the Eyes During Pregnancy & Family Life',
    situation: 'pregnancy_birth',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    transliteration: 'Rabbana hab lana min azwajina wa dhurriyyatina qurrata a‘yunin waj‘alna lil-muttaqina imama.',
    translation: 'Our Lord, grant us from our spouses and offspring comfort to our eyes, and make us leaders for the righteous.',
    reference: 'Qur’an 25:74',
    howTo: 'Pair with reading Surah Maryam (Ch. 19) and Surah Al-Inshiqaq (Ch. 84) for ease and reflection.',
    audioSurah: 25,
    audioStart: 74,
    audioEnd: 74,
  },
  {
    id: 'newborn_protection',
    title: 'Protection Over Your Baby & Children',
    situation: 'pregnancy_birth',
    arabic: 'أُعِيذُكَ بِكَلِمَاتِ اللَّهِ التَّامَّةِ مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ',
    transliteration: 'U‘idhuka bikalimatillahit-tammati min kulli shaytanin wa hammah, wa min kulli ‘aynin lammah.',
    translation: 'I seek refuge for you in the perfect words of Allah from every devil, harmful thing, and every envious eye.',
    reference: 'Sahih al-Bukhari 3371',
    howTo: 'The exact words Prophet Ibrahim (AS) made for Isma’il & Ishaq, and Muhammad ﷺ for Hasan & Husayn. Say “u‘idhuki” for a daughter or “u‘idhukum” for multiple children.',
  },
  {
    id: 'recovery_gratitude',
    title: 'Strength & Recovery After Period / Nifas',
    situation: 'recovery',
    arabic: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ',
    transliteration: 'Allahumma ‘afini fi badani, Allahumma ‘afini fi sam‘i, Allahumma ‘afini fi basari, la ilaha illa Anta.',
    translation: 'O Allah, grant me wellness in my body, hearing, and sight. None deserves worship except You.',
    reference: 'Sunan Abi Dawud 5090 (Hasan)',
    howTo: 'Recite 3× after Ghusl when stepping back into prayer with renewed strength and gratitude.',
  },
];

export const HANAFI_WOMENS_RULES = [
  {
    title: 'Minimum & Maximum Hayd',
    detail: '3 full days (72 hours) minimum; 10 full days (240 hours) maximum. Purity between two cycles (tuhr) is at least 15 days.',
  },
  {
    title: 'Post-Natal Bleeding (Nifas)',
    detail: 'No minimum (stops whenever bleeding ceases); maximum is 40 days. Anything continuing beyond 40 days follows your habit / istihadah rules.',
  },
  {
    title: 'Salah Is Completely Excused (No Qaza)',
    detail: 'You MUST NOT pray during Hayd or Nifas, and you do NOT make up any missed prayers afterward (Sahih al-Bukhari 321). Skipping them is an act of obedience.',
  },
  {
    title: 'Fasting Is Paused (Qaza IS Owed Later)',
    detail: 'Do not fast during Ramadan while on Hayd or Nifas. Unlike prayer, those missed Ramadan fasts are made up after Ramadan before the next Ramadan arrives.',
  },
  {
    title: '100% Allowed & Rewarded Worship',
    detail: 'All Dhikr, Tasbih, Istighfar, Salawat, personal Duas, listening to Qur’an recitation, Tafsir reading, charity, and teaching others remain completely permissible and deeply rewarded.',
  },
  {
    title: 'Qur’an & Mushaf Etiquette (Hanafi)',
    detail: 'Listening freely is encouraged. Avoid touching a physical Mushaf without a detached cloth/barrier or reciting whole verses with the intention of tilawah; short verses said strictly as du’a (e.g. Ayat al-Kursi / Rabbana) are allowed.',
  },
];

export interface EvidenceCard {
  id: string;
  tier: 'First-Line Clinical' | 'Strong Evidence' | 'Helpful Support' | 'Medical Safety';
  title: string;
  mechanism: string;
  howTo: string;
  source: string;
}

/** Fact-checked against ACOG, NHS & Cochrane guidelines for primary dysmenorrhea */
export const PERIOD_PAIN_SCIENCE: EvidenceCard[] = [
  {
    id: 'pre_nsaids',
    tier: 'First-Line Clinical',
    title: 'NSAIDs Started 1–2 Days BEFORE Bleeding (or at First Sign)',
    mechanism:
      'Painful cramps (primary dysmenorrhea) are driven by uterine prostaglandins that trigger intense muscle contractions and temporarily reduce blood flow. NSAIDs (ibuprofen, naproxen, mefenamic acid) block prostaglandin synthesis directly — stopping pain BEFORE the inflammatory wave peaks.',
    howTo:
      'For predictable cycles and severe cramps, clinical guidelines (ACOG / AAFP) show pre-dosing 24–48 hours prior to expected bleeding — or right at the first cramp/spot — on a scheduled basis for the first 2–3 days works far better than waiting until severe pain sets in. Take with food and check with a doctor if you have stomach ulcers, kidney disease, bleeding disorders, or aspirin-sensitive asthma.',
    source: 'ACOG Practice Bulletin · Cochrane Review',
  },
  {
    id: 'heat_therapy',
    tier: 'Strong Evidence',
    title: 'Continuous Local Heat (Heating Pads & Warm Patches)',
    mechanism:
      'Topical heat relaxes contracted uterine muscle fibers, dilates local blood vessels to ease ischemia, and interrupts pain signaling along sensory nerves.',
    howTo:
      'Randomized clinical trials found continuous low-level heat therapy (40°C / warm heating pad, hot water bottle wrapped in a towel, or adhesive heat patch over the lower abdomen or lower back) provides relief comparable to oral ibuprofen in many women — safe alone or paired right alongside medication. Never place scorching heat directly on bare skin.',
    source: 'NIH / Cochrane Systematic Review',
  },
  {
    id: 'movement_breathing',
    tier: 'Helpful Support',
    title: 'Gentle Walking, Hip Mobility & Slow Breathing',
    mechanism:
      'Light aerobic movement boosts endorphins and pelvic circulation; slow diaphragmatic exhalation lowers sympathetic nervous system tension that amplifies cramping.',
    howTo:
      'Even 15–20 minutes of gentle walking, child’s pose, cat-cow, or lying with knees propped up on a pillow eases lower-back tightness. Intense workouts are optional — listen to energy levels honestly.',
    source: 'ACOG · NHS Guidance',
  },
  {
    id: 'mood_nervous_system',
    tier: 'Helpful Support',
    title: 'Stress, Sleep & Emotional Regulation (Not “Just In Your Head”)',
    mechanism:
      'Stress hormones (cortisol & adrenaline) and sleep deprivation measurably lower pain thresholds and heighten uterine muscle tension, making identical cramps feel much sharper.',
    howTo:
      'Protect sleep, soften your schedule during day 1–2 where possible, stay hydrated with warm fluids (ginger or chamomile tea may modestly ease cramps), keep comforting company/scents/dhikr nearby, and drop guilt about resting while Allah Himself excused your prayer.',
    source: 'NIH / Clinical Pain Psychology',
  },
  {
    id: 'supplements_tens',
    tier: 'Helpful Support',
    title: 'Magnesium, Vitamin B1, Ginger & TENS Units',
    mechanism:
      'Ginger acts as a mild natural COX inhibitor; magnesium and vitamin B1 (thiamine) help relax smooth muscle; TENS pads deliver gentle pulses that gate pain nerves.',
    howTo:
      'Clinical evidence is smaller than for NSAIDs/heat, though many women benefit steadily from warm ginger tea, magnesium-rich foods (or clinician-approved supplements), and drug-free wearable TENS devices.',
    source: 'Cochrane / ACOG Supportive Options',
  },
  {
    id: 'red_flags',
    tier: 'Medical Safety',
    title: 'When Pain Is NOT “Normal” — See a Gynecologist',
    mechanism:
      'Severe pain that disrupts school, work, or sleep every month can signal secondary causes like endometriosis, adenomyosis, fibroids, or pelvic infection — all treatable once properly diagnosed.',
    howTo:
      'Seek medical review if: NSAIDs + heat fail to bring relief; pain worsens progressively over months; pain starts well outside bleeding days; you soak a pad/tampon every hour; you faint, vomit, or run a fever; or bleeding lasts past 7–10 days.',
    source: 'ACOG · NHS Red Flags',
  },
];

export const PREGNANCY_POSTPARTUM_GUIDE = [
  {
    heading: 'Fasting in Pregnancy & Breastfeeding (Hanafi Fiqh)',
    body: 'If a pregnant or nursing woman has a genuine fear — based on physical signs, prior experience, or a trusted doctor’s advice — that fasting may harm her own health OR her baby’s health, she is fully permitted to break or skip the fast. Under standard Hanafi practice, missed Ramadan fasts are made up later (Qaza only, no Fidya penalty) once health and nursing permit.',
    source: 'Hanafi Usul · Al-Hidayah · SeekersGuidance',
  },
  {
    heading: 'Prayer Comfort During Pregnancy',
    body: 'Salah remains obligatory during pregnancy until actual labor bleeding (nifas) begins — however, Islam removes undue hardship. If standing, full bowing (ruku’), or floor prostration (sujud) causes severe pain, dizziness, or medical risk, pray seated on a chair using gentle nodding gestures (isharah) as needed.',
    source: 'Sahih al-Bukhari 1117',
  },
  {
    heading: 'Medical Safety: Fasting & Pain Relief (NHS & ACOG)',
    body: 'Before fasting while pregnant or exclusively breastfeeding, consult your OB-GYN or midwife (especially with gestational diabetes, anemia, or high blood pressure). Break the fast IMMEDIATELY if you feel dizzy, faint, develop contractions, dark urine, severe headache, or reduced baby movement. For aches during pregnancy: paracetamol/acetaminophen is generally first-line when advised by your clinician — AVOID NSAIDs (like ibuprofen or aspirin) especially in the third trimester unless specifically prescribed.',
    source: 'NHS · ACOG Clinical Guidance',
  },
  {
    heading: 'Postpartum Recovery (Nifas — Up to 40 Days)',
    body: 'In Hanafi fiqh, nifas has NO minimum (purity resumes as soon as bleeding stops cleanly) and a maximum of 40 days. Throughout nifas, all Salah is completely excused with zero Qaza owed. Once bleeding ends, perform Ghusl and resume gently.',
    source: 'Hanafi Fiqh of Taharah',
  },
  {
    heading: 'Prophetic Welcome for a Newborn',
    body: 'Sunnah acts include whispering the Adhan softly in the baby’s right ear (many scholars practice Iqamah in the left), performing Tahnik (touching a tiny softened date to the palate), choosing a noble meaningful name, giving charity equal to the silver weight of shaved hair, and offering ‘Aqiqah (ideally on day 7 if able). Protect your child daily with Sahih al-Bukhari 3371.',
    source: 'Sahih al-Bukhari · Sunan Abi Dawud',
  },
];

export const GHUSL_STEPS_HANAFI = [
  { id: 'gh_1', fard: false, label: 'Make intention (niyyah) to purify from Hayd / Nifas and say Bismillah.' },
  { id: 'gh_2', fard: false, label: 'Wash both hands up to the wrists three times.' },
  { id: 'gh_3', fard: false, label: 'Wash away any impurity from the body.' },
  { id: 'gh_4', fard: false, label: 'Perform a complete Wudu (delay feet if standing where water pools).' },
  { id: 'gh_5', fard: true, label: 'FARD 1 · Rinse the entire mouth thoroughly with water (madmadah).' },
  { id: 'gh_6', fard: true, label: 'FARD 2 · Rinse inside the nose up to the soft cartilage (istinshaq).' },
  { id: 'gh_7', fard: true, label: 'FARD 3 · Pour water over the entire body — leaving zero dry spot, ensuring water reaches hair roots, ears, navel, and under rings/folds.' },
  { id: 'gh_8', fard: false, label: 'Wash the feet if delayed, dry gently, and offer 2 light rak’ahs of gratitude.' },
];
