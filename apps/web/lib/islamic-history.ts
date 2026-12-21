export interface HistoryChapter {
  id: string;
  num: string;
  title: string;
  arabicTitle: string;
  subtitle: string;
  summary: string;
  sections: {
    heading: string;
    body?: string;
    source?: string;
    bullets?: string[];
  }[];
  timeline?: { year: string; title: string; detail: string }[];
  quiz?: { q: string; a: string }[];
}

export const ISLAMIC_HISTORY_CHAPTERS: HistoryChapter[] = [
  {
    id: 'foundations',
    num: '01',
    title: 'Foundations: Islam, Iman & Ihsan',
    arabicTitle: 'أركان الدين',
    subtitle: 'Hadith Jibril — the complete blueprint of faith, worship, and presence',
    summary:
      'In a single famous gathering recorded in Sahih Muslim (8), the angel Jibril appeared in human form and asked the Prophet ﷺ three questions that define the entire religion: Islam (outward devotion), Iman (inward conviction), and Ihsan (living in awareness of Allah).',
    sections: [
      {
        heading: 'The Five Pillars of Islam (Outward Practice)',
        body: 'Islam literally means wholehearted submission and peace with Allah. Its structure rests on five pillars carried daily, annually, and once in a lifetime when able.',
        source: 'Sahih al-Bukhari 8 · Sahih Muslim 16',
        bullets: [
          'Shahadah — Witnessing that none deserves worship except Allah and Muhammad ﷺ is His Messenger.',
          'Salah — Five daily prayers anchoring the soul against distraction and keeping direct contact with Allah.',
          'Zakah — 2.5% obligatory annual purification of surplus wealth given directly to eligible recipients.',
          'Sawm — Fasting from dawn to sunset during Ramadan for self-restraint (taqwa) and gratitude.',
          'Hajj — Pilgrimage to Makkah once in a lifetime for those physically and financially able.',
        ],
      },
      {
        heading: 'The Six Articles of Iman (Belief)',
        body: 'Faith sits deeper than habit. It reshapes how a believer interprets purpose, mortality, loss, and justice.',
        source: 'Sahih Muslim 8',
        bullets: [
          'Belief in Allah — One, unique, unmatched in His essence, names, and attributes (112:1–4).',
          'Belief in the Angels — Honored beings of light who carry out Allah’s commands without disobedience.',
          'Belief in the Revealed Books — Original Tawrah, Zabur, Injil, and the final preserved Qur’an.',
          'Belief in the Prophets & Messengers — From Adam to Muhammad ﷺ, all calling to Tawhid.',
          'Belief in the Last Day — Resurrection, accounting, justice, Paradise, and Hellfire.',
          'Belief in Qadar (Divine Decree) — Allah’s eternal knowledge, writing, will, and creation of all things, alongside human moral responsibility.',
        ],
      },
      {
        heading: 'Ihsan — The Heart of Worship',
        body: '“To worship Allah as though you see Him; and if you cannot see Him, know that He sees you.” Ihsan turns mechanical checkboxes into warmth, honesty, excellence in work, and gentleness toward people.',
        source: 'Sahih Muslim 8',
      },
    ],
    quiz: [
      { q: 'What single hadith brings together Islam, Iman, and Ihsan?', a: 'Hadith Jibril (Sahih Muslim 8).' },
      { q: 'What is the literal root relationship of Islam?', a: 'From s-l-m (peace, soundness, wholehearted submission to Allah).' },
    ],
  },
  {
    id: 'prophets',
    num: '02',
    title: 'Lives of the Prophets',
    arabicTitle: 'قصص الأنبياء',
    subtitle: 'One unbroken message from Adam to ‘Isa (peace be upon them all)',
    summary:
      'The Qur’an names twenty-five Prophets and Messengers, teaching that every nation received clear guidance centered on Tawhid (worshipping Allah alone), integrity, mercy, and accountability. Below are key moments and enduring lessons.',
    sections: [
      {
        heading: 'Adam, Nuh & Ibrahim (AS)',
        body: 'Adam (AS) taught humanity how to recover from a mistake through sincere words of repentance (7:23) rather than arrogance. Nuh (AS) preached with tireless patience for 950 years despite ridicule (29:14). Ibrahim (AS) — Khalilullah (the close friend of Allah) — questioned blind tradition with honest reflection, built the Ka’bah with Isma’il (AS), and modeled unconditional surrender.',
        source: 'Qur’an 2:127 · 7:23 · 29:14 · 37:102',
      },
      {
        heading: 'Ya’qub, Yusuf & Ayyub (AS)',
        body: 'Yusuf (AS) endured betrayal, slavery, temptation, and wrongful imprisonment — yet maintained composure and forgave his brothers completely when placed in power (12:92). Ya’qub (AS) embodied sabr jamil (beautiful patience): complaining of sorrow only to Allah (12:86). Ayyub (AS) lost health, wealth, and children while refusing despair, calling upon Allah with quiet dignity (21:83).',
        source: 'Qur’an 12:86–92 · 21:83–84',
      },
      {
        heading: 'Musa, Dawud, Sulayman & Yunus (AS)',
        body: 'Musa (AS) spoke directly to Allah and confronted Pharaoh’s tyranny while humbly asking Allah to expand his chest and untie his tongue (20:25–28). Dawud (AS) balanced kingship with night prayer, fasting, and humility. Sulayman (AS) held vast dominion yet asked to stay grateful (27:19). Yunus (AS) called out from three layers of darkness — night, sea, and whale — proving no mistake places you outside Allah’s hearing (21:87).',
        source: 'Qur’an 20:25–28 · 21:87 · 27:19',
      },
      {
        heading: 'Zakariyya, Yahya, Maryam & ‘Isa (AS)',
        body: 'Maryam (AS) holds an entire surah named after her and stands among the greatest women in human history (3:42). Zakariyya (AS) kept praying softly in old age without abandoning hope (19:3–4). ‘Isa (AS) — the Messiah, born miraculously without a father — healed by Allah’s permission, preached mercy and Tawhid, and was raised up to Allah (4:157–158).',
        source: 'Qur’an 3:42–49 · 4:157–158 · 19:2–15',
      },
    ],
    quiz: [
      { q: 'Which Prophet’s du’a in darkness is paired with relief for believers?', a: 'Prophet Yunus (AS): “La ilaha illa Anta Subhanaka inni kuntu minaz-zalimin” (21:87–88).' },
      { q: 'Which surah is named after the mother of ‘Isa (AS)?', a: 'Surah Maryam (Chapter 19).' },
    ],
  },
  {
    id: 'seerah',
    num: '03',
    title: 'The Seerah (570–632 CE)',
    arabicTitle: 'السيرة النبوية',
    subtitle: 'Chronological life of Prophet Muhammad ﷺ from Makkah to Madinah',
    summary:
      'Born an orphan in Makkah around 570 CE, Muhammad ﷺ was known across Quraysh as As-Sadiq al-Amin (the Truthful, the Trustworthy) decades before receiving revelation. His 23-year prophetic mission transformed fragmented tribes into a principled moral community.',
    sections: [
      {
        heading: 'Why Studying the Seerah Matters',
        body: 'The Qur’an was not dropped as an abstract textbook; it unfolded across real grief, migrations, treaties, friendships, marriages, and victories. Knowing the Seerah unlocks both the context of verses and the living mercy of Prophetic character.',
        source: 'Qur’an 33:21 · 68:4',
      },
    ],
    timeline: [
      { year: '570 CE', title: 'Birth in Makkah (Year of the Elephant)', detail: 'Born in Banu Hashim after the passing of his father Abdullah; cared for by Halimah as-Sa’diyah, his mother Aminah, grandfather Abdul-Muttalib, and uncle Abu Talib.' },
      { year: '595 CE', title: 'Marriage to Khadijah bint Khuwaylid (RA)', detail: 'A 25-year partnership of deep loyalty, intellect, and comfort — she was the very first believer.' },
      { year: '610 CE', title: 'First Revelation in Cave Hira', detail: 'In Ramadan, Jibril delivered “Iqra’” (Surah Al-‘Alaq 96:1–5). Khadijah consoled him immediately.' },
      { year: '615 CE', title: 'First Migration to Abyssinia', detail: 'To shield persecuted Muslims, the Prophet ﷺ sent companions to the just Christian king (Negus), modeling dignity and coexistence.' },
      { year: '619 CE', title: 'Year of Sorrow & Ta’if', detail: 'Both Khadijah (RA) and Abu Talib passed away. Rejected and pelted in Ta’if, he prayed for their guidance rather than their destruction.' },
      { year: '620–621', title: 'Al-Isra’ wal-Mi’raj', detail: 'The miraculous night journey to Masjid al-Aqsa in Jerusalem and ascension to the heavens, where the five daily prayers were gifted directly.' },
      { year: '622 CE', title: 'Hijrah to Madinah (Year 1 AH)', detail: 'Migrated safely with Abu Bakr (RA), built Masjid an-Nabawi, paired Muhajirun and Ansar in brotherhood, and authored the pluralistic Constitution of Madinah.' },
      { year: '624 CE', title: 'Battle of Badr (2 AH)', detail: '313 believers stood firm on 17 Ramadan and were granted decisive victory against overwhelming odds.' },
      { year: '625 CE', title: 'Battle of Uhud (3 AH)', detail: 'A sobering lesson on obedience and discipline, followed immediately by mercy rather than harshness toward shaken companions (3:159).' },
      { year: '627 CE', title: 'Battle of the Trench (Khandaq, 5 AH)', detail: 'Following Salman al-Farisi’s suggestion, Madinah defended itself with a defensive trench until the coalition withdrew.' },
      { year: '628 CE', title: 'Treaty of Hudaybiyyah (6 AH)', detail: 'Called “a clear victory” (48:1): ten years of peace allowed Islam’s message to reach thousands peacefully.' },
      { year: '630 CE', title: 'Opening of Makkah (8 AH)', detail: 'Entered with 10,000 companions bowing in humility, cleared the Ka’bah, and declared general amnesty: “No blame upon you today.”' },
      { year: '632 CE', title: 'Farewell Pilgrimage & Passing (10–11 AH)', detail: 'Delivered Khutbah al-Wada’ affirming universal equality (no superiority by race or lineage, only taqwa), women’s rights, and trust. Passed away in Rabi’ al-Awwal in ‘A’ishah’s (RA) room.' },
    ],
  },
  {
    id: 'caliphate_golden_age',
    num: '04',
    title: 'Khulafa ar-Rashidun & Classical Eras',
    arabicTitle: 'تاريخ الأمة',
    subtitle: 'From the preservation of the Qur’an to Baghdad, Cordoba, and Istanbul',
    summary:
      'Over fourteen centuries, Muslim civilization unified faith, law, scholarship, architecture, medicine, astronomy, and trade from Spain to Indonesia — preserving classical knowledge while advancing humanity forward.',
    sections: [
      {
        heading: 'The Four Rightly Guided Caliphs (632–661 CE)',
        body: 'Recognized across Ahlus Sunnah for humility, justice, and direct discipleship under the Prophet ﷺ.',
        bullets: [
          'Abu Bakr as-Siddiq (RA) — Unified the peninsula and ordered Zayd ibn Thabit (RA) to compile the first single bound copy (suhuf) of the Qur’an after Yamamah.',
          '‘Umar ibn al-Khattab (RA) — Established the Hijri calendar, public treasury (Bayt al-Mal), judiciary, stipends, and took peaceful custody of Jerusalem with full protection for its churches and residents.',
          '‘Uthman ibn ‘Affan (RA) — Standardized and distributed verified master Mushaf copies across the provinces to preserve the exact revealed recitation.',
          '‘Ali ibn Abi Talib (RA) — Renowned for eloquence, deep fiqh, asceticism, and courage during complex civil trials.',
        ],
      },
      {
        heading: 'Umayyad, Abbasid Golden Age & Al-Andalus (661–1492 CE)',
        body: 'Under the Umayyads (Damascus), architecture flourished with the Dome of the Rock and Great Mosque. The Abbasid era (Baghdad, 750–1258) founded the Bayt al-Hikmah (House of Wisdom), where scholarship was pursued as worship. In Al-Andalus (Cordoba & Granada), libraries, hospitals, and universities lit up Europe.',
        bullets: [
          'Al-Khwarizmi (d. 850) — Father of algebra (al-jabr) and algorithms.',
          'Ibn al-Haytham (d. 1040) — Pioneered the experimental scientific method and optics (Kitab al-Manazir).',
          'Ibn Sina (d. 1037) — The Canon of Medicine served as Europe’s medical textbook for centuries.',
          'Fatima al-Fihri (d. 880) — Founded the University of al-Qarawiyyin in Fez, recognized by UNESCO as the oldest continually operating degree-granting institution.',
        ],
      },
      {
        heading: 'Seljuk, Ayyubid, Mughal & Ottoman Heritage',
        body: 'Salahuddin al-Ayyubi (d. 1193) reclaimed Jerusalem with restraint praised even by opponents. Later empires built enduring centers of scholarship, waqf endowments (free hospitals, soup kitchens, schools), and architectural marvels from Istanbul and Isfahan to Samarkand and Lahore.',
      },
    ],
  },
  {
    id: 'preservation_madhhabs',
    num: '05',
    title: 'Qur’an, Hadith & the Four Madhhabs',
    arabicTitle: 'العلوم والمذاهب',
    subtitle: 'How authentic scholarship preserved every letter and ruling without confusion',
    summary:
      'No religion in history built a more rigorous verification system for primary texts than Islam’s twin sciences of Mushaf preservation (isnad of recitation) and Hadith criticism (ilm al-jarh wat-ta’dil).',
    sections: [
      {
        heading: 'How Hadith Were Verified (Sanad & Matn)',
        body: 'Scholars never accepted a quote just because it sounded inspiring. They inspected every narrator in the unbroken chain (sanad) for memory, honesty, character, and direct meeting with their teacher — plus examined the text (matn) against the Qur’an and established Sunnah.',
        source: 'Sahih Muslim Introduction · Ibn Hajar',
        bullets: [
          'Sahih al-Bukhari & Sahih Muslim (Sahihayn) — Highest authenticity standards.',
          'Sunan Abi Dawud, Jami’ at-Tirmidhi, Sunan an-Nasa’i, Sunan Ibn Majah — Completing the Kutub al-Sittah.',
          'Muwatta Imam Malik — Earliest structured blend of hadith and Madinan practice.',
          'Grading tiers: Sahih (sound), Hasan (good/reliable), Da’if (weak — not used alone for obligatory law), Mawdu’ (fabricated — rejected).',
        ],
      },
      {
        heading: 'The Four Sunni Schools (Madhhabs) — Unity in Diversity',
        body: 'All four Imams agreed on the core Creed and worship, differing only on nuanced secondary derivations (furu’) using disciplined methodology (usul al-fiqh). Following a qualified school protects the ordinary Muslim from cherry-picking rulings.',
        bullets: [
          'Imam Abu Hanifa (80–150 AH, Kufa) — Oldest codified school; built via collective scholarly council (Shura). Widely followed across South Asia, Turkey, Central Asia, and the Balkans. Known for structured analogy (qiyas), juristic preference (istihsan), and Asr at 2× shadow.',
          'Imam Malik ibn Anas (93–179 AH, Madinah) — Rooted deeply in the transmitted living practice (‘amal) of Madinah.',
          'Imam Muhammad ibn Idris ash-Shafi’i (150–204 AH, student of Malik & Muhammad ash-Shaybani) — First to systematically write Usul al-Fiqh (Ar-Risalah).',
          'Imam Ahmad ibn Hanbal (164–241 AH, Baghdad) — Master of hadith (Musnad of ~27,000 narrations), favoring direct textual precedent.',
        ],
      },
    ],
  },
  {
    id: 'tazkiyah_closeness',
    num: '06',
    title: 'Tazkiyah & Drawing Close to Allah',
    arabicTitle: 'تزكية النفس',
    subtitle: 'Healing the inner heart and turning routine days into nearness',
    summary:
      'Knowing history and rulings informs the mind; Tazkiyah (purifying the inner self) softens the heart. Allah says: “Successful indeed is the one who purifies it” (Qur’an 91:9).',
    sections: [
      {
        heading: 'Four Inner Diseases & Their Prophetic Cures',
        body: 'Classical scholars like Imam Al-Ghazali (Ihya’) and Imam Ibn Qudamah mapped the recurring heart ailments that steal peace even when life looks successful outside.',
        bullets: [
          'Riya’ (showing off) → Cure: Ikhlas (keep hidden charity, quiet night prayers, and unnoticed kindnesses strictly between you and Allah).',
          'Kibr (arrogance) → Cure: Tawadu’ (serve others first, accept correction warmly, remember we depend on Allah every breath).',
          'Hasad (envy) → Cure: Immediately make du’a for barakah upon the person who received a blessing, and shift gaze back to your own gifts.',
          'Ghaflah (heedlessness) → Cure: Anchor daily transitions with Salah on time, short consistent Adhkar, and two minutes of evening Muhasabah.',
        ],
      },
      {
        heading: 'The Ladder of Nearness (Hadith al-Wali)',
        body: 'In a famous Hadith Qudsi, Allah reveals how a servant becomes beloved to Him: first by guarding every obligatory duty (Salah on time, halal conduct, honesty), and then steadily adding voluntary love — Sunnah prayers, quiet Qur’an, extra fasts, gentle speech, and serving creation.',
        source: 'Sahih al-Bukhari 6502',
      },
    ],
    quiz: [
      { q: 'According to Bukhari 6502, what is the single most beloved thing by which a servant draws near to Allah?', a: 'Fulfilling the obligatory duties (Fara’id) first — above all voluntary extras.' },
      { q: 'What is the cure for envy (hasad) taught by scholars?', a: 'Recognize Allah’s wisdom in distribution, stop comparing, and pray for barakah for that person.' },
    ],
  },
  {
    id: 'quran_compilation',
    num: '07',
    title: 'Revelation & Preservation of the Qur’an',
    arabicTitle: 'علوم القرآن',
    subtitle: 'How every single verse was memorized, dictated, cross-checked, and preserved',
    summary:
      'Allah Himself guaranteed the Qur’an’s preservation (15:9). Across 23 years of revelation in Makkah and Madinah, every verse underwent a three-layer safeguard: prophetic dictation to scribes, mass public memorization (hifz), and dual-witness archival verification.',
    sections: [
      {
        heading: 'Makki vs Madani Revelations',
        body: 'Makki surahs (revealed before the 622 CE Hijrah) focus on the heart’s foundation: Tawhid, the Hereafter, stories of prior Prophets, patience under injustice, and awe of creation. Madani surahs build a living society: family law, charity, prayer discipline, treaties, justice, and ethical economics.',
      },
      {
        heading: 'Three Stages of Written Preservation',
        bullets: [
          '1. Lifetime of the Prophet ﷺ — Scribes including Zayd ibn Thabit, Ubayy ibn Ka’b, Mu’awiyah, and Ibn Mas’ud wrote verses immediately upon parchment, shoulder-bones, and palm ribs; Jibril reviewed the complete order with the Prophet ﷺ every Ramadan (twice in his final year — Bukhari 4998).',
          '2. Caliphate of Abu Bakr (RA) — After 70 memorizers fell at Yamamah, Zayd ibn Thabit collected every fragment requiring BOTH two written witnesses AND memorized verification, binding the single master Suhuf.',
          '3. Caliphate of ‘Uthman (RA) — As Islam reached Persia, Syria, and Egypt, ‘Uthman formed a 4-man committee to produce standardized master Mushafs distributed to major cities with live expert teachers.',
        ],
        source: 'Sahih al-Bukhari 4986 · 4987 · 4998',
      },
      {
        heading: 'Understanding Ijazah & Qira’at',
        body: 'Authentic recitation travels via unbroken oral chain (isnad) directly back to the Prophet ﷺ. The seven/ten canonical Qira’at (e.g., Hafs ‘an ‘Asim, Warsh ‘an Nafi’) are revealed phonetic styles preserving identical core theology and meaning.',
      },
    ],
    quiz: [
      { q: 'How many times did Jibril review the entire Qur’an with the Prophet ﷺ in his final Ramadan?', a: 'Twice (Sahih al-Bukhari 4998).' },
      { q: 'Which companion led both Abu Bakr’s and ‘Uthman’s master Qur’an compilations?', a: 'Zayd ibn Thabit (RA).' },
    ],
  },
  {
    id: 'women_scholars',
    num: '08',
    title: 'Great Women Scholars & Pioneers',
    arabicTitle: 'أعلام النساء',
    subtitle: 'Mothers of the Believers, jurists, hadith masters, patrons & scientists',
    summary:
      'Far from silencing women, classical Islamic civilization relied on women as guardians of hadith, legal advisors, university founders, mystics, and physicians. Imam adh-Dhahabi noted he knew of NO woman accused of fabricating a single hadith.',
    sections: [
      {
        heading: 'Khadijah, ‘A’ishah & Umm Salamah (RA)',
        bullets: [
          'Khadijah bint Khuwaylid (RA) — Successful merchant, emotional pillar of early Islam, first believer, and honored directly with salaam from Allah and Jibril (Bukhari 3820).',
          '‘A’ishah bint Abi Bakr (RA) — Narrated 2,210 hadiths, corrected senior companions on nuanced legal points, and stood among the foremost jurists, poets, and medical authorities of Madinah.',
          'Umm Salamah (RA) — Deep political wisdom; her counsel during the Treaty of Hudaybiyyah resolved a historic standoff peacefully (Bukhari 2731).',
        ],
      },
      {
        heading: 'Fatima al-Fihri, Nusaybah & Al-Shifa’ bint Abdullah',
        bullets: [
          'Al-Shifa’ bint Abdullah (RA) — Literate educator and healer appointed by Caliph ‘Umar (RA) as market inspector (muhtasibah) over Madinah’s commerce.',
          'Nusaybah bint Ka’b (Umm ‘Umarah, RA) — Defended the Prophet ﷺ courageously at Uhud until wounded.',
          'Fatima al-Fihri (d. 880 CE) — Used her lawful inheritance to build the al-Qarawiyyin mosque-university in Fez, Morocco.',
          'Karimah al-Marwaziyyah (d. 1073 CE) — Renowned authority on Sahih al-Bukhari whose copy scholars traveled across continents to study.',
          'Fatima al-Juzjaniyyah & Sutaytah al-Mahamili — Celebrated jurists, mathematicians, and teachers of senior male Imams.',
        ],
      },
    ],
    quiz: [
      { q: 'Approximately how many hadiths did ‘A’ishah (RA) transmit?', a: '2,210 hadiths — placing her among the top narrators in Islamic history.' },
    ],
  },
  {
    id: 'golden_age_legacy',
    num: '09',
    title: 'Science, Medicine & Waqf Civilization',
    arabicTitle: 'الحضارة الإسلامية',
    subtitle: 'When hospitals, libraries, and astronomy were built as acts of worship',
    summary:
      'For over 700 years across Baghdad, Cairo, Cordoba, Fez, Samarkand, and Istanbul, Muslim society saw no contradiction between Salah and studying Allah’s creation — turning charity endowments (waqf) into free public institutions.',
    sections: [
      {
        heading: 'Pioneer Scholars Who Shaped the Modern World',
        bullets: [
          'Al-Khwarizmi (780–850 CE) — Algebra (al-jabr), Hindu-Arabic numerals, and the concept of algorithms.',
          'Al-Zahrawi (936–1013 CE, Cordoba) — Father of modern surgery; invented over 200 surgical instruments still recognizable today.',
          'Ibn al-Haytham (965–1040 CE) — Revolutionized optics, the camera obscura, and hypothesis-driven experimentation.',
          'Al-Biruni (973–1048 CE) — Calculated Earth’s radius accurately centuries before modern satellites.',
          'Mariam al-Astrulabi (10th c., Aleppo) — Master maker of precision astronomical astrolabes.',
          'Ibn Khaldun (1332–1406 CE) — Authored the Muqaddimah, pioneering sociology, historiography, and economics.',
        ],
      },
      {
        heading: 'The Miracle of Waqf (Endowments)',
        body: 'Public bimaristan hospitals (e.g. Mansuri Hospital in Cairo, 1284) offered free medical wards, pharmacies, cooling fountains, and even stipends upon discharge so recovering patients never returned to labor prematurely — funded entirely by waqf charity.',
      },
    ],
  },
  {
    id: 'aqeedah_overview',
    num: '10',
    title: 'Core Creed (Aqeedah) & Divine Attributes',
    arabicTitle: 'العقيدة الإسلامية',
    subtitle: 'Knowing Allah cleanly without anthropomorphism or confusion',
    summary:
      'Sound Sunni Creed balances transcendence (“There is nothing like unto Him,” 42:11) with nearness (“He is with you wherever you are,” 57:4 — by His knowledge, hearing, sight, and care).',
    sections: [
      {
        heading: 'The Three Pillars of Tawhid',
        bullets: [
          'Tawhid ar-Rububiyyah — Recognizing Allah alone creates, sustains, governs, gives life, and decrees all affairs.',
          'Tawhid al-Uluhiyyah — Directing all worship (salah, du’a, fear, hope, trust, sacrifice) strictly to Allah alone.',
          'Tawhid al-Asma’ was-Sifat — Affirming the beautiful Names and Attributes Allah revealed in the Qur’an and authentic Sunnah without distortion, denial, or likening Him to creation.',
        ],
      },
      {
        heading: 'Avoiding Extremes & Online Sectarianism',
        body: 'The classical way of Ahlus Sunnah (including Imam Abu Hanifa’s Al-Fiqh al-Akbar) preserves humility, guards Muslims against declaring other believers disbelievers lightly (takfir), and keeps focus on love of Allah, following the Sunnah, and serving humanity.',
        source: 'Al-Fiqh al-Akbar · Imam at-Tahawi',
      },
    ],
  },
];
