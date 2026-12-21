export interface DeenTopicSection {
  heading: string;
  body?: string;
  points?: string[];
  source?: string;
}

export interface DeenTopic {
  id: string;
  num: string;
  category: 'Family & Life' | 'The Unseen' | 'The Afterlife' | 'Heart & Ethics';
  title: string;
  arabicTitle: string;
  tagline: string;
  summary: string;
  sections: DeenTopicSection[];
  keyVerseOrHadith: {
    arabic: string;
    translation: string;
    source: string;
  };
  reflection: string;
  relatedHref?: string;
  relatedLabel?: string;
}

export const DEEN_TOPICS: DeenTopic[] = [
  {
    id: 'marriage',
    num: '01',
    category: 'Family & Life',
    title: 'Marriage & Spouses (Nikah)',
    arabicTitle: 'النكاح والأسرة',
    tagline: 'Sakinah (tranquility), mawaddah (affection), and rahmah (mercy)',
    summary:
      'In Islam, marriage is a sacred covenant (mithaqan ghaliza — Qur’an 4:21) built for mutual comfort, protection, spiritual growth, and compassion — never control or harshness.',
    keyVerseOrHadith: {
      arabic: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُمْ مِنْ أَنْفُسِكُمْ أَزْوَاجًا لِتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَوَدَّةً وَرَحْمَةً',
      translation: 'And of His signs is that He created for you from yourselves mates that you may find tranquility in them; and He placed between you affection and mercy.',
      source: 'Qur’an 30:21',
    },
    sections: [
      {
        heading: 'Choosing a Spouse',
        body: 'The Prophet ﷺ advised prioritizing religious character and integrity (din) alongside compatibility, kindness, and mutual attraction — because outward wealth or appearance fades while character carries a home through hardship.',
        source: 'Sahih al-Bukhari 5090',
      },
      {
        heading: 'Pillars of a Valid Hanafi Nikah',
        body: 'Keeping marriage dignified, simple, and blessed protects both families from heavy cultural debt.',
        points: [
          'Clear proposal and acceptance (ijab wa qabul) in a single gathering.',
          'Presence of witnesses (two adult Muslim men, or one man and two women in Hanafi fiqh).',
          'Mahr (obligatory bridal gift) belonging strictly to the wife.',
          'Open announcement (walimah feast according to honest means).',
        ],
      },
      {
        heading: 'Mutual Rights & Kindness',
        body: '“The best of you are those who are best to their wives” (Tirmidhi 1162). A husband owes financial maintenance (nafaqah), safe housing, emotional protection, and gentle speech; a wife is honored as partner and leader of her home with full independent ownership of her own wealth and income.',
      },
      {
        heading: 'Conflict Without Cruelty',
        body: 'Disagreements happen even in the best homes. Never insult lineage, weaponize divorce threats, or air private faults publicly. Give space to cool anger, listen before defending, and remember you are a “garment for one another” (Qur’an 2:187) — covering faults and providing warmth.',
      },
    ],
    reflection: 'Am I building habits today (patience, gratitude, keeping promises) that make me a source of sakinah for my current or future spouse?',
    relatedHref: '/duas',
    relatedLabel: 'Family & Rabbana Duas',
  },
  {
    id: 'children',
    num: '02',
    category: 'Family & Life',
    title: 'Children & Parenting (Tarbiyah)',
    arabicTitle: 'التربية والأبناء',
    tagline: 'Raising confident, merciful believers through love before discipline',
    summary:
      'Children are an amanah (trust) from Allah — not trophies or extensions of parental ego. The Prophet ﷺ prayed while carrying his granddaughter Umamah, kissed Hasan and Husayn openly, and shortened congregational prayer whenever a baby cried.',
    keyVerseOrHadith: {
      arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
      translation: 'Our Lord, grant us from our spouses and offspring comfort to our eyes and make us leaders for the righteous.',
      source: 'Qur’an 25:74',
    },
    sections: [
      {
        heading: 'Mercy & Showing Affection',
        body: 'When a bedouin said he never kissed his children, the Prophet ﷺ replied: “What can I do if Allah has removed mercy from your heart?” (Bukhari 5997). Warmth builds emotional security so children naturally love the religion they see lived calmly at home.',
      },
      {
        heading: 'Prophetic Stages of Guidance',
        body: 'Teach through joy and example first: gentle stories of Prophets, praying alongside parents, honesty when apologizing, and answering curious questions without shaming. Train prayer warmly from age 7, keeping accountability calm and dignified.',
      },
      {
        heading: 'Never Pray Against Your Children',
        body: 'In Sahih Muslim (3009), the Prophet ﷺ strongly warned parents never to curse or utter angry wishes against their own children during frustration — instead turn sudden anger into “May Allah guide and protect you.”',
      },
    ],
    reflection: 'What emotional memory of Islam does a child experience inside my voice when I am tired?',
    relatedHref: '/purity',
    relatedLabel: 'Pregnancy & Newborn Guide',
  },
  {
    id: 'jinn_protection',
    num: '03',
    category: 'The Unseen',
    title: 'Jinn, Evil Eye & Ruqyah',
    arabicTitle: 'الجن والرقية',
    tagline: 'Calm authentic facts vs superstition — and daily shields of light',
    summary:
      'Belief in the unseen world of jinn is part of the Qur’an (Surah Al-Jinn, Ch. 72). Created from smokeless fire before humanity, jinn have free will, accountability, righteous believers among them, and disobedient ones (shayatin). Yet their power over a believer is strictly limited.',
    keyVerseOrHadith: {
      arabic: 'إِنَّ كَيْدَ الشَّيْطَانِ كَانَ ضَعِيفًا',
      translation: 'Indeed, the plot of Shaytan has ever been weak.',
      source: 'Qur’an 4:76',
    },
    sections: [
      {
        heading: 'Separating Faith From Fear & Myths',
        body: 'Not every headache, bad mood, delay, or medical symptom is black magic (sihr) or evil eye (‘ayn). Islam encourages diagnosing physical and mental health properly alongside spiritual protection — never falling prey to fraudulent “healers” charging money or using amulets (ta’wiz containing unreadable symbols or shirk).',
      },
      {
        heading: 'What Actually Protects You (Daily Sunnah Shield)',
        points: [
          'Ayat al-Kursi (2:255) after every obligatory prayer and before sleep (a guardian angel stays until dawn — Bukhari 2311).',
          'Last two verses of Surah Al-Baqarah (2:285–286) at night — “they suffice him” (Bukhari 5009).',
          'Three Quls (Al-Ikhlas, Al-Falaq, An-Nas) 3× morning, evening, and wiped over the body before sleep.',
          'Bismillahilladhi la yadurru ma’asmihi shay’un (3× morning & evening — Abu Dawud 5088).',
          'Surah Al-Baqarah recited in the home — Shaytan flees a house where it is read (Muslim 780).',
        ],
      },
      {
        heading: 'How to Respond to Evil Eye (‘Ayn)',
        body: 'When admiring a blessing (a child, health, success), immediately say “Allahumma barik” / “Ma sha’ Allah la quwwata illa billah.” Never live paranoid; trust directly in Al-Hafiz (the Preserver).',
      },
    ],
    reflection: 'Do I anchor my sense of safety in consistent Salah, morning/evening Adhkar, and trust in Allah — rather than fear?',
    relatedHref: '/dhikr',
    relatedLabel: 'Morning & Evening Shields',
  },
  {
    id: 'angels',
    num: '04',
    category: 'The Unseen',
    title: 'Angels (Mala’ikah)',
    arabicTitle: 'الملائكة الكرام',
    tagline: 'Honored creations of light executing every decree without disobedience',
    summary:
      'Belief in Angels is the second article of Iman. Created from light (Sahih Muslim 2996), angels neither eat, sleep, nor rebel against Allah — they fill the heavens in worship, deliver revelation, protect believers, and even say “Ameen” behind sincere prayers.',
    keyVerseOrHadith: {
      arabic: 'لَا يَعْصُونَ اللَّهَ مَا أَمَرَهُمْ وَيَفْعَلُونَ مَا يُؤْمَرُونَ',
      translation: 'They do not disobey Allah in what He commands them but do what they are commanded.',
      source: 'Qur’an 66:6',
    },
    sections: [
      {
        heading: 'Key Named Angels & Their Duties',
        points: [
          'Jibril (AS) — Chief angel delivering divine revelation (wahy) to the Prophets.',
          'Mika’il (AS) — Overseeing rain, clouds, and the distribution of earthly sustenance.',
          'Israfil (AS) — Tasked with blowing the Sur (Trumpet) announcing the Last Hour and Resurrection.',
          'Malak al-Mawt — The Angel of Death and his helpers gently or firmly receiving souls at the appointed instant (32:11).',
          'Kiraman Katibin — Two honored scribes recording our good deeds immediately and pausing before writing bad deeds (82:10–12).',
          'Munkar & Nakir — Questioning every soul calmly in the grave about its Lord, religion, and Prophet.',
          'Malik — Chief guardian of Jahannam (43:77), and Ridwan (mentioned in scholarly tradition) among the keepers of Jannah.',
        ],
      },
      {
        heading: 'Angels Pray FOR You Too',
        body: 'When you pray in secret for a brother or sister, an angel beside you replies: “Ameen — and for you the same!” (Muslim 2732). When you sit waiting for Salah, angels ask Allah to forgive and have mercy on you (Bukhari 647).',
      },
    ],
    reflection: 'Knowing honored witnesses walk with me right now, what kind deed can I leave on my record today?',
  },
  {
    id: 'death_barzakh',
    num: '05',
    category: 'The Afterlife',
    title: 'Death, The Grave & Barzakh',
    arabicTitle: 'الموت والبرزخ',
    tagline: 'Remembering the end gently so today becomes clearer and kinder',
    summary:
      'Death is not extinction — it is moving from a temporary waiting room into the intermediate realm (Barzakh) until Resurrection. Remembering death (“destroyer of pleasures,” Tirmidhi 2307) cures envy, trims petty drama, and restores gratitude.',
    keyVerseOrHadith: {
      arabic: 'كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ',
      translation: 'Every soul will taste death.',
      source: 'Qur’an 3:185',
    },
    sections: [
      {
        heading: 'Three Questions of the Grave',
        body: 'Once the funeral departs, the soul is asked: Who is your Lord? What is your religion? Who is this man sent among you? Answers come not from memorizing facts, but from how steadily a heart lived by faith, prayer, and integrity.',
        source: 'Sahih al-Bukhari 1338 · Sunan Abi Dawud 4753',
      },
      {
        heading: 'Deeds That Keep Flowing After Death',
        body: 'In Sahih Muslim (1631), the Prophet ﷺ taught that a person’s scroll stops — except for three living streams:',
        points: [
          'Sadaqah Jariyah — ongoing charity (water well, school, Qur’an, hospital, planting trees).',
          'Beneficial Knowledge — anything true you taught that continues guiding people.',
          'A Righteous Child — praying warmly for their parents.',
        ],
      },
      {
        heading: 'Surah Al-Mulk as a Nightly Companion',
        body: 'A 30-verse surah interceding for its regular reciter until forgiven — shielding its companion from the punishment of the grave (Tirmidhi 2891, Hasan).',
      },
    ],
    reflection: 'If I stepped into Barzakh next year, what unfinished apology or ongoing charity would I start this week?',
    relatedHref: '/quran?surah=67&ayah=1',
    relatedLabel: 'Read Surah Al-Mulk',
  },
  {
    id: 'qiyamah',
    num: '06',
    category: 'The Afterlife',
    title: 'Signs of the Hour & Qiyamah',
    arabicTitle: 'أشراط الساعة والقيامة',
    tagline: 'Ultimate justice where no unseen sacrifice or injustice is ever forgotten',
    summary:
      'Every human being will stand before Allah on Yawm al-Qiyamah — a day when truth stands bare, scales (Mizan) weigh sincerity, every atom of good is seen (99:7–8), and the oppressed receive full justice.',
    keyVerseOrHadith: {
      arabic: 'فَمَنْ يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ',
      translation: 'So whoever does an atom’s weight of good will see it.',
      source: 'Qur’an 99:7',
    },
    sections: [
      {
        heading: 'Minor vs Major Signs',
        body: 'Minor signs (many already visible across history) include time feeling compressed, spread of literacy alongside ignorance of faith, fierce competition over tall buildings, and declining trust. Major signs arrive rapidly near the end: the Dajjal, return of ‘Isa (AS), Ya’juj & Ma’juj, sunrise from the west, and the final smoke/fire — before the Horn blows.',
      },
      {
        heading: 'Shade Beneath the Throne',
        body: 'When the sun draws close on the plain of gathering, seven categories sit in calm shade — including a youth raised in worship, a heart attached to masajid, two friends loving each other solely for Allah, someone remembering Allah privately until tears fall, and one who gives charity so quietly the left hand knows not what the right hand gave.',
        source: 'Sahih al-Bukhari 660',
      },
      {
        heading: 'Al-Hawd & The Prophetic Intercession',
        body: 'The Prophet ﷺ waits at his Basin (Al-Hawd) with water whiter than milk and sweeter than honey to quench thirsty believers — and asks Allah to grant Shafa’ah (intercession) by Allah’s permission.',
      },
    ],
    reflection: 'Which of the seven quiet deeds of Bukhari 660 can I practice quietly this week?',
  },
  {
    id: 'jannah',
    num: '07',
    category: 'The Afterlife',
    title: 'Jannah (Paradise)',
    arabicTitle: 'الجنة والفردوس',
    tagline: 'What no eye has seen, no ear has heard, and no mind has ever imagined',
    summary:
      'Jannah is vast as the heavens and the earth (3:133), free of fatigue, aging, heartbreak, envy, or fear of ending. Every quiet tear fought for Allah, every forgiven hurt, and every guarded Salah awaits permanence there.',
    keyVerseOrHadith: {
      arabic: 'فَلَا تَعْلَمُ نَفْسٌ مَا أُخْفِيَ لَهُمْ مِنْ قُرَّةِ أَعْيُنٍ جَزَاءً بِمَا كَانُوا يَعْمَلُونَ',
      translation: 'No soul knows what has been hidden for them of comfort for eyes as reward for what they used to do.',
      source: 'Qur’an 32:17',
    },
    sections: [
      {
        heading: '100 Levels & Jannat al-Firdaus',
        body: 'Sahih al-Bukhari (2790) describes 100 levels of Jannah, with the distance between each level like heaven and earth. Always ask specifically for Al-Firdaus — the highest, central garden directly beneath the Throne of Ar-Rahman from which Paradise’s rivers flow.',
      },
      {
        heading: 'The 8 Gates of Jannah',
        points: [
          'Bab as-Salah — For those steadfast and joyful in prayer.',
          'Bab ar-Rayyan — Exclusively for those who loved fasting.',
          'Bab as-Sadaqah — For generous givers.',
          'Bab al-Jihad — For striving sincerely in Allah’s path.',
          'Plus gates of Tawbah, Dhikr, Restraining Anger, and Reliance — and Abu Bakr (RA) asked whether anyone is called from ALL eight! The Prophet ﷺ smiled: “Yes, and I hope you are one of them.” (Bukhari 1897).',
        ],
      },
      {
        heading: 'The Greatest Blessing Beyond Every Garden',
        body: 'Higher than palaces, silk, rivers of pure water, milk, honey, and reunions with family is beholding the Face of Allah — and His eternal declaration: “I am pleased with you, and will never be angry with you again” (Bukhari 6549).',
      },
    ],
    reflection: 'Say 3× right now: “Allahumma inni as’alukal-Jannata wa a‘udhu bika minan-Nar” (Tirmidhi 2572).',
    relatedHref: '/quran?surah=23&ayah=1',
    relatedLabel: 'Al-Mu’minun 23:1–11 (Firdaus)',
  },
  {
    id: 'jahannam',
    num: '08',
    category: 'The Afterlife',
    title: 'Jahannam (Hellfire) & Open Tawbah',
    arabicTitle: 'جهنم والتوبة',
    tagline: 'Balancing healthy awe with endless hope in Allah’s forgiveness',
    summary:
      'Islam keeps two wings in balance: fear (khawf) that stops arrogance and cruelty, and hope (raja’) that never lets despair convince anyone they are unforgivable.',
    keyVerseOrHadith: {
      arabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنْفُسِهِمْ لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
      translation: 'Say: O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
      source: 'Qur’an 39:53',
    },
    sections: [
      {
        heading: 'Seven Gates & Proportional Justice',
        body: 'Jahannam has seven gates (Qur’an 15:43–44) and descending depths (*darakat*) — the lowest reserved for deliberate hypocrisy (*nifaq*, 4:145). Allah never wrongs a single soul even by the weight of a speck of dust (4:40).',
      },
      {
        heading: 'Mercy Always Outweighs Wrath',
        body: 'Written directly above Allah’s Throne: “My mercy prevails over My wrath” (Sahih al-Bukhari 7404). Every sincere repentance made before the final breath wipes the slate cleanly.',
      },
      {
        heading: 'Simple Shields Against the Fire',
        body: 'The Prophet ﷺ named accessible daily protections: safeguarding Fajr & Asr, weeping quietly out of awe of Allah, gentleness & easy character (Tirmidhi 2488), charity even equal to half a date (Bukhari 1417), and guarding the tongue.',
      },
    ],
    reflection: 'Is there any small habit I know harms my soul that I can trade today for Allah’s mercy?',
  },
  {
    id: 'rizq_qadar_tawakkul',
    num: '09',
    category: 'Heart & Ethics',
    title: 'Rizq, Qadar & Tawakkul',
    arabicTitle: 'الرزق والقدر والتوكل',
    tagline: 'Tie your camel thoroughly — then let your chest breathe peacefully',
    summary:
      'No human being dies until every single drop of their written rizq reaches them (Ibn Majah 2144). Sustenance includes far more than money: peace of mind, health, loyal friendships, beneficial knowledge, loving family, and barakah in time.',
    keyVerseOrHadith: {
      arabic: 'وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
      translation: 'And whoever fears Allah — He will make for him a way out, and provide for him from where he does not expect.',
      source: 'Qur’an 65:2–3',
    },
    sections: [
      {
        heading: 'Four Levels of Qadar (Divine Decree)',
        body: 'Allah eternally Knows all things, Wrote them in al-Lawh al-Mahfuz, Wills all that happens, and Creates all things — yet never forces your choices. You act freely, sincerely, and responsibly.',
      },
      {
        heading: 'What Actually Opens Barakah in Rizq',
        points: [
          'Sincere Istighfar & Tawbah (Qur’an 71:10–12).',
          'Maintaining family ties (silat ar-rahim — Bukhari 2067).',
          'Consistent gratitude (shukr — Qur’an 14:7).',
          'Protecting Salah on time and keeping earnings 100% halal (avoiding riba & cheating).',
          'Early morning work right after Fajr (Tirmidhi 1212).',
          'Quiet Sadaqah — wealth never decreases through charity (Muslim 2588).',
        ],
      },
    ],
    reflection: 'Which worry today belongs to Allah’s Qadar rather than my actionable next step?',
    relatedHref: '/duas',
    relatedLabel: 'Open Rizq & Barakah Duas',
  },
  {
    id: 'mental_health_sabr',
    num: '10',
    category: 'Heart & Ethics',
    title: 'Grief, Anxiety & Sabr Jamil',
    arabicTitle: 'الصبر والسكينة',
    tagline: 'Feeling grief is human — Prophet Muhammad ﷺ and Ya’qub wept openly',
    summary:
      'Faith does NOT forbid sadness, tears, therapy, or medical care. When his infant son Ibrahim passed away, the Prophet ﷺ wept and said: “The eyes shed tears and the heart grieves, yet we say nothing except what pleases our Lord” (Bukhari 1303).',
    keyVerseOrHadith: {
      arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
      translation: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
      source: 'Qur’an 94:5–6',
    },
    sections: [
      {
        heading: 'Real Sabr vs Suppressing Pain',
        body: 'Sabr Jamil (beautiful patience) means refusing to become bitter or harm others during trial — while honestly bringing your raw grief to Allah (“I only complain of my suffering and grief to Allah” — 12:86).',
      },
      {
        heading: 'Taking Action & Medical Help Is Sunnah',
        body: '“Make use of medical treatment, for Allah has not made a disease without appointing a remedy for it” (Abu Dawud 3855). Combining counseling, sleep, exercise, trusted support, and Dhikr is mature Tawakkul.',
      },
    ],
    reflection: 'Have I been mistaking exhaustion for weak iman? What gentle step brings calm today?',
    relatedHref: '/sakinah',
    relatedLabel: 'Open Sakinah Breathing',
  },
  {
    id: 'modesty_speech',
    num: '11',
    category: 'Heart & Ethics',
    title: 'Modesty (Haya’), Speech & Character',
    arabicTitle: 'الحياء وحفظ اللسان',
    tagline: 'The heaviest deed on the Scale is beautiful character (husn al-khuluq)',
    summary:
      'Haya’ is far deeper than clothing — it is noble inner self-respect that avoids ugliness in thought, eyes, online scroll, tone, and conduct. “Haya’ brings nothing except good” (Bukhari 6117).',
    keyVerseOrHadith: {
      arabic: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
      translation: 'Whoever believes in Allah and the Last Day, let him speak good or remain silent.',
      source: 'Sahih al-Bukhari 6018',
    },
    sections: [
      {
        heading: 'Guarding the Tongue (Even in Text Messages)',
        body: 'Backbiting (ghibah — mentioning something true about someone behind their back they would dislike), mocking, gossiping in group chats, and harsh sarcasm silently drain good deeds. Replace them with clear kindness, privacy, or calm silence.',
      },
      {
        heading: 'Digital Haya’ & Lowering the Gaze',
        body: 'Both men and women are commanded to guard their eyes and dignity (Qur’an 24:30–31). Curate what enters your feed — protecting peace of heart is far easier than repairing comparison and envy afterward.',
      },
    ],
    reflection: 'If every message I wrote this week were read softly beside the Prophet ﷺ, which sentence would I soften?',
  },
  {
    id: 'parents_neighbors_halal',
    num: '12',
    category: 'Heart & Ethics',
    title: 'Parents, Neighbors & Halal Living',
    arabicTitle: 'الوالدان والجار والحلال',
    tagline: 'Right beside Tawhid in the Qur’an sits kindness to parents',
    summary:
      'No worship shines brightly if the people living right beside you feel hurt by your voice or broken promises. Allah ties honoring parents directly to worshipping Him alone (Qur’an 17:23).',
    keyVerseOrHadith: {
      arabic: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا',
      translation: 'And your Lord has decreed that you not worship except Him, and to parents, good treatment.',
      source: 'Qur’an 17:23',
    },
    sections: [
      {
        heading: 'Honoring Parents (Birr al-Walidayn)',
        body: 'Even an impatient sigh (“uff”) is discouraged when parents age. Answer warmly, serve quietly, visit without rushing, and keep praying for them — even after they pass away, honoring their friends and making du’a keeps goodness flowing.',
      },
      {
        heading: 'Rights of Neighbors & Animals',
        body: '“Jibril kept urging me to treat my neighbor well until I thought he would make him an heir” (Bukhari 6014). Islam forbids cruelty to animals, honors sharing food with neighbors, and praises removing even a thorn from the road.',
      },
      {
        heading: 'Halal Earnings & Avoiding Riba',
        body: 'Honesty in prices, honoring contracts, paying workers before their sweat dries (Ibn Majah 2443), and stepping away from exploitative interest (riba) keeps every bite of food pure and every du’a answered.',
      },
    ],
    reflection: 'Which small act of warmth can I offer my parents or a neighbor today without waiting for an occasion?',
  },
];
