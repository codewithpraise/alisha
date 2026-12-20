'use client';

import { motion, useScroll, useTransform } from 'framer-motion';

export function EditorialHeader({
  eyebrow,
  title,
  arabicWatermark,
  rightSlot,
}: {
  eyebrow: string;
  title: string;
  arabicWatermark: string;
  rightSlot?: React.ReactNode;
}) {
  const { scrollY } = useScroll();
  const watermarkY = useTransform(scrollY, [0, 420], [0, 44]);
  const watermarkOpacity = useTransform(scrollY, [0, 420], [0.09, 0.02]);

  return (
    <header className="relative overflow-hidden border-b border-hairline/55 pb-6 pt-1">
      {/* Scroll-linked Arabic calligraphic watermark (luxury editorial depth) */}
      <motion.div
        aria-hidden="true"
        style={{ y: watermarkY, opacity: watermarkOpacity }}
        className="pointer-events-none absolute -top-4 right-0 select-none font-arabic text-[clamp(4.4rem,11vw,8.6rem)] leading-none text-brass will-change-transform"
      >
        {arabicWatermark}
      </motion.div>

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block h-[1px] w-7 origin-left bg-brass/80"
            />
            <p className="break-words text-[11px] font-medium uppercase tracking-[0.2em] text-brass">
              {eyebrow}
            </p>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 font-serif text-[clamp(2.85rem,6.5vw,5.2rem)] leading-[0.94] tracking-[-0.02em] text-ivory"
          >
            {title}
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
        className="absolute bottom-0 left-0 right-0 h-[1px] origin-left bg-gradient-to-r from-brass/65 via-brass/25 to-transparent"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-[-3px] left-10 h-1.5 w-1.5 rotate-45 bg-brass/85"
      />
    </header>
  );
}
