import type { ReciterOption } from './types';
import { pad3 } from './utils';

export const RECITERS: ReciterOption[] = [
  {
    id: 'alafasy',
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal',
    subfolder: 'Alafasy_128kbps',
    quranComId: 7,
    failoverBase: 'https://verses.quran.com/Alafasy/mp3',
    bitrateLabel: '128 kbps',
  },
  {
    id: 'husary',
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Murattal',
    subfolder: 'Husary_128kbps',
    quranComId: 6,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'husary_muallim',
    name: 'Al-Husary (Muallim)',
    style: 'Teacher · Slow',
    subfolder: 'Husary_Muallim_128kbps',
    quranComId: 12,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'abdul_basit_murattal',
    name: 'Abdul Basit Abdus Samad',
    style: 'Murattal',
    subfolder: 'Abdul_Basit_Murattal_192kbps',
    quranComId: 2,
    bitrateLabel: '192 kbps',
  },
  {
    id: 'abdul_basit_mujawwad',
    name: 'Abdul Basit Abdus Samad',
    style: 'Mujawwad',
    subfolder: 'Abdul_Basit_Mujawwad_128kbps',
    quranComId: 1,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'minshawi',
    name: 'Muhammad Siddiq Al-Minshawi',
    style: 'Murattal',
    subfolder: 'Minshawy_Murattal_128kbps',
    quranComId: 9,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'shatri',
    name: 'Abu Bakr Ash-Shatri',
    style: 'Murattal',
    subfolder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    quranComId: 4,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'muaiqly',
    name: 'Maher Al-Muaiqly',
    style: 'Murattal',
    subfolder: 'MaherAlMuaiqly128kbps',
    bitrateLabel: '128 kbps',
  },
  {
    id: 'sudais',
    name: 'Abdur-Rahman As-Sudais',
    style: 'Murattal',
    subfolder: 'Abdurrahmaan_As-Sudais_192kbps',
    quranComId: 3,
    bitrateLabel: '192 kbps',
  },
  {
    id: 'shuraym',
    name: 'Sa’ud Ash-Shuraym',
    style: 'Murattal',
    subfolder: 'Saood_ash-Shuraym_128kbps',
    quranComId: 10,
    bitrateLabel: '128 kbps',
  },
  {
    id: 'dossary',
    name: 'Yasser Ad-Dossary',
    style: 'Murattal',
    subfolder: 'Yasser_Ad-Dussary_128kbps',
    bitrateLabel: '128 kbps',
  },
  {
    id: 'ghamdi',
    name: 'Sa’ad Al-Ghamdi',
    style: 'Lightweight · 40 kbps',
    subfolder: 'Ghamadi_40kbps',
    bitrateLabel: '40 kbps',
  },
];

export function getReciter(id: string): ReciterOption {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}

export function getAyahAudioUrl(reciter: ReciterOption, surah: number, ayah: number): string {
  return `https://everyayah.com/data/${reciter.subfolder}/${pad3(surah)}${pad3(ayah)}.mp3`;
}

export function getAyahFailoverUrl(reciter: ReciterOption, surah: number, ayah: number): string | null {
  if (!reciter.failoverBase) return null;
  return `${reciter.failoverBase}/${pad3(surah)}${pad3(ayah)}.mp3`;
}

export const OFFLINE_AUDIO_CACHE_NAME = 'alisha-quran-audio-v1';

export const PLAYBACK_SPEEDS = [0.5, 0.75, 0.85, 1.0, 1.15, 1.25, 1.5, 1.75, 2.0] as const;
export const REPEAT_COUNTS = [1, 2, 3, 5, 7, 10, 0] as const; // 0 = infinite
