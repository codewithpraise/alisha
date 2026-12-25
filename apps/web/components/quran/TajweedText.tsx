'use client';

import React, { useMemo } from 'react';
import type { ArabicFontId } from '@/lib/types';

export const ARABIC_FONTS: {
  id: ArabicFontId;
  label: string;
  region: string;
  sample: string;
  cssVar: string;
}[] = [
  { id: 'scheherazade', label: 'Scheherazade New', region: 'Madani Mushaf · Crisp', sample: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ', cssVar: 'var(--font-scheherazade)' },
  { id: 'amiri_quran', label: 'Amiri Qur’an', region: 'Classical Uthmani', sample: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ', cssVar: 'var(--font-amiri-quran)' },
  { id: 'amiri', label: 'Amiri', region: 'Egyptian Naskh', sample: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ', cssVar: 'var(--font-amiri)' },
  { id: 'naskh', label: 'Noto Naskh Arabic', region: 'Modern Clear Print', sample: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ', cssVar: 'var(--font-naskh)' },
  { id: 'lateef', label: 'Lateef', region: 'Indo-Pak Flowing', sample: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ', cssVar: 'var(--font-lateef)' },
  { id: 'nastaliq', label: 'Noto Nastaliq', region: 'Urdu / South Asian', sample: 'بِسْمِ اللہِ الرَّحْمٰنِ', cssVar: 'var(--font-nastaliq)' },
];

export interface TajweedRuleMeta {
  cls: string;
  label: string;
  hint: string;
  swatch: string;
}

const RULE_MAP: Record<string, TajweedRuleMeta> = {
  ham_wasl: { cls: 'tj-silent', label: 'Hamzat al-Wasl', hint: 'Silent when joining from previous word', swatch: 'var(--tj-silent)' },
  laam_shamsiyah: { cls: 'tj-silent', label: 'Lam Shamsiyyah', hint: 'Silent lam — merge into the sun letter', swatch: 'var(--tj-silent)' },
  slnt: { cls: 'tj-silent', label: 'Silent Letter', hint: 'Written but not pronounced', swatch: 'var(--tj-silent)' },
  ghunnah: { cls: 'tj-ghunnah', label: 'Ghunnah', hint: 'Nasal sound held for 2 counts (نّ / مّ)', swatch: 'var(--tj-ghunnah)' },
  ikhfa: { cls: 'tj-ikhfa', label: 'Ikhfa', hint: 'Conceal noon sakinah / tanween with nasalization (2 counts)', swatch: 'var(--tj-ikhfa)' },
  ikhafa: { cls: 'tj-ikhfa', label: 'Ikhfa', hint: 'Conceal noon sakinah / tanween with nasalization (2 counts)', swatch: 'var(--tj-ikhfa)' },
  ikhfa_shafawi: { cls: 'tj-ikhfa', label: 'Ikhfa Shafawi', hint: 'Light lip concealment before ب (2 counts)', swatch: 'var(--tj-ikhfa)' },
  ikhafa_shafawi: { cls: 'tj-ikhfa', label: 'Ikhfa Shafawi', hint: 'Light lip concealment before ب (2 counts)', swatch: 'var(--tj-ikhfa)' },
  iqlab: { cls: 'tj-iqlab', label: 'Iqlab', hint: 'Convert noon/tanween to a light nasal meem before ب', swatch: 'var(--tj-iqlab)' },
  qalqalah: { cls: 'tj-qalqalah', label: 'Qalqalah', hint: 'Echoing bounce on ق ط ب ج د when sakin', swatch: 'var(--tj-qalqalah)' },
  qalaqah: { cls: 'tj-qalqalah', label: 'Qalqalah', hint: 'Echoing bounce on ق ط ب ج د when sakin', swatch: 'var(--tj-qalqalah)' },
  idgham_ghunnah: { cls: 'tj-idgham', label: 'Idgham with Ghunnah', hint: 'Merge into ي ن م و with nasalization', swatch: 'var(--tj-idgham)' },
  idgham_shafawi: { cls: 'tj-idgham', label: 'Idgham Shafawi', hint: 'Merge meem into meem with nasalization', swatch: 'var(--tj-idgham)' },
  idgham_wo_ghunnah: { cls: 'tj-idgham-no', label: 'Idgham (No Ghunnah)', hint: 'Merge cleanly into ل or ر without nasalization', swatch: 'var(--tj-idgham-no)' },
  idgham_mutajanisayn: { cls: 'tj-idgham-no', label: 'Idgham Mutajanisayn', hint: 'Merge shared-articulation letters cleanly', swatch: 'var(--tj-idgham-no)' },
  idgham_mutaqaribayn: { cls: 'tj-idgham-no', label: 'Idgham Mutaqaribayn', hint: 'Merge close-articulation letters cleanly', swatch: 'var(--tj-idgham-no)' },
  madda_normal: { cls: 'tj-madd-normal', label: 'Madd (2 counts)', hint: 'Natural elongation for 2 counts', swatch: 'var(--tj-madd-normal)' },
  madda_permissible: { cls: 'tj-madd-perm', label: 'Madd Permissible (2/4/6)', hint: 'Elongate 2, 4, or 6 counts (pause/joining)', swatch: 'var(--tj-madd-perm)' },
  madda_obligatory: { cls: 'tj-madd-long', label: 'Madd Obligatory (4–5)', hint: 'Elongate 4–5 counts (hamzah follows)', swatch: 'var(--tj-madd-long)' },
  madda_necessary: { cls: 'tj-madd-long', label: 'Madd Necessary (6)', hint: 'Full 6-count stretch (shaddah/sukoon follows)', swatch: 'var(--tj-madd-long)' },
};

export const TAJWEED_LEGEND: { label: string; hint: string; swatch: string }[] = [
  { label: 'Ghunnah (2×)', hint: 'Nasal resonance on نّ / مّ', swatch: 'var(--tj-ghunnah)' },
  { label: 'Ikhfa (2×)', hint: 'Hidden nasal sound', swatch: 'var(--tj-ikhfa)' },
  { label: 'Qalqalah', hint: 'Echo bounce (ق ط ب ج د)', swatch: 'var(--tj-qalqalah)' },
  { label: 'Idgham w/ Ghunnah', hint: 'Merge into ي ن م و', swatch: 'var(--tj-idgham)' },
  { label: 'Iqlab', hint: 'Noon → nasal meem before ب', swatch: 'var(--tj-iqlab)' },
  { label: 'Madd (4–6×)', hint: 'Long required vowel stretch', swatch: 'var(--tj-madd-long)' },
  { label: 'Madd (2×)', hint: 'Natural vowel elongation', swatch: 'var(--tj-madd-normal)' },
  { label: 'Silent / Wasl', hint: 'Skip when joining smoothly', swatch: 'var(--tj-silent)' },
];

export type TajweedSegment = { text: string; rule?: TajweedRuleMeta };

export function parseTajweedMarkup(raw: string): TajweedSegment[] {
  const out: TajweedSegment[] = [];
  const regex = /<tajweed\s+class=["']?([a-z_]+)["']?\s*>([\s\S]*?)<\/tajweed>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      out.push({ text: raw.slice(lastIndex, match.index) });
    }
    const ruleName = match[1];
    out.push({ text: match[2], rule: RULE_MAP[ruleName] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < raw.length) {
    out.push({ text: raw.slice(lastIndex) });
  }
  return out;
}

/**
 * Splits Tajweed-tagged markup into individual words while preserving EVERY
 * color-coded <tajweed> span inside each word — so word-by-word audio
 * highlighting NEVER strips Tajweed coloring!
 */
export function splitTajweedIntoWords(raw: string): TajweedSegment[][] {
  const segments = parseTajweedMarkup(raw);
  const words: TajweedSegment[][] = [];
  let current: TajweedSegment[] = [];

  for (const seg of segments) {
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (current.length > 0) {
          words.push(current);
          current = [];
        }
      } else {
        current.push({ text: part, rule: seg.rule });
      }
    }
  }
  if (current.length > 0) words.push(current);
  return words;
}

export function TajweedSegmentsInline({ segments }: { segments: TajweedSegment[] }) {
  return (
    <>
      {segments.map((seg, idx) =>
        seg.rule ? (
          <span
            key={idx}
            className={seg.rule.cls}
            style={{ color: seg.rule.swatch }}
            title={`${seg.rule.label}: ${seg.rule.hint}`}
          >
            {seg.text}
          </span>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

export function TajweedText({ markup, enabled }: { markup?: string; enabled: boolean }) {
  const segments = useMemo(() => {
    if (!markup || !enabled) return null;
    return parseTajweedMarkup(markup);
  }, [markup, enabled]);

  if (!enabled || !segments) return null;
  return <TajweedSegmentsInline segments={segments} />;
}
