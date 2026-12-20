'use client';

import { motion } from 'framer-motion';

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
  return (
    <header className="relative overflow-hidden border-b border-hairline/55 pb-6 pt-1">
      {/* Monumental subtle Arabic calligraphic watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 right-0 select-none font-arabic text-[clamp(4.4rem,11vw,8.6rem)] leading-none text-brass/[0.085]"
      >
        {arabicWatermark}
      </div>

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-[1px] w-6 bg-brass/75" />
            <p className="truncate text-[11px] font-medium uppercase tracking-[0.2em] text-brass">
              {eyebrow}
            </p>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 font-serif text-[clamp(2.85rem,6.5vw,5.2rem)] leading-[0.94] tracking-[-0.02em] text-ivory"
          >
            {title}
          </motion.h1>
        </div>

        {rightSlot && <div className="relative z-10 flex flex-wrap items-center gap-2">{rightSlot}</div>}
      </div>

      {/* Decorative brass hairline diamond rule */}
      <span
        aria-hidden="true"
        className="absolute bottom-[-3px] left-10 h-1.5 w-1.5 rotate-45 bg-brass/80"
      />
    </header>
  );
}
