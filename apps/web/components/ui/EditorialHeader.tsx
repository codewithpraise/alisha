'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useI18n } from '@/lib/i18n';

const URDU_PAGE_TITLES: Record<string, string> = {
  'Today': 'آج',
  'Salah': 'نماز',
  'Al-Qur’an': 'القرآن الکریم',
  'Adhkar': 'اذکار و تسبیح',
  'Tasks': 'روزمرہ کام',
  'Duas': 'دعائیں',
  'Hadith & Sharh': 'احادیث اور تشریح',
  'Masail of Deen': 'مسائلِ دین',
  'Qira’at & Talaffuz': 'قراءت اور تلفظ',
  '99 Names': 'اسماء الحسنیٰ',
  'Calendar & Fasts': 'تقویم اور روزے',
  'Deen & Life': 'دین اور زندگی',
  'History & Deen': 'تاریخ و علومِ دین',
  'Purity & Women': 'طہارت اور خواتین',
  'Muhasabah': 'محاسبہ و اخلاق',
  'Sakinah': 'سکینہ و اطمینان',
  'Progress & Analytics': 'استقامت اور جائزہ',
  'Settings': 'ترتیبات',
};

export function EditorialHeader({
  title,
  arabicWatermark,
  rightSlot,
}: {
  eyebrow?: string;
  title: string;
  arabicWatermark: string;
  rightSlot?: React.ReactNode;
}) {
  const { isUr } = useI18n();
  const displayTitle = isUr ? (URDU_PAGE_TITLES[title] || title) : title;
  const { scrollY } = useScroll();
  const watermarkY = useTransform(scrollY, [0, 420], [0, 44]);
  const watermarkOpacity = useTransform(scrollY, [0, 420], [0.09, 0.02]);

  return (
    <header className="relative overflow-hidden border-b border-hairline/55 pb-6 pt-1">
      {/* Scroll-linked Arabic calligraphic watermark (luxury editorial depth) */}
      <motion.div
        aria-hidden="true"
        style={{ y: watermarkY, opacity: watermarkOpacity }}
        className={`pointer-events-none absolute -top-4 select-none font-arabic text-[clamp(4.4rem,11vw,8.6rem)] leading-none text-brass will-change-transform ${isUr ? 'left-0' : 'right-0'}`}
      >
        {arabicWatermark}
      </motion.div>

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-[clamp(2.85rem,6.5vw,5.2rem)] leading-[0.94] tracking-[-0.02em] text-ivory"
          >
            {displayTitle}
          </motion.h1>
        </div>

        {rightSlot && <div className="relative z-10 flex flex-wrap items-center gap-2">{rightSlot}</div>}
      </div>

      {/* Engraved brass hairline sweep + corner diamond */}
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className={`absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-brass/65 via-brass/25 to-transparent ${isUr ? 'origin-right bg-gradient-to-l' : 'origin-left'}`}
      />
      <span
        aria-hidden="true"
        className={`absolute bottom-[-3px] h-1.5 w-1.5 rotate-45 bg-brass/85 ${isUr ? 'right-10' : 'left-10'}`}
      />
    </header>
  );
}
