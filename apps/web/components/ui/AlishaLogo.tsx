'use client';

export function AlishaLogo({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Outer 8-point Rub el Hizb geometric brass frame */}
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        rx="2"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        rx="2"
        transform="rotate(45 32 32)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      {/* Inner celestial ring */}
      <circle cx="32" cy="32" r="11.5" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
      {/* Subtle crescent mark */}
      <path
        d="M35.5 24.8a8 8 0 1 0 0 14.4 6.5 6.5 0 1 1 0-14.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Graceful diacritized Arabic calligraphic wordmark for Alisha (أَلِيشَا) */
export function AlishaArabicWordmark({
  className = 'text-2xl',
  showRule = false,
}: {
  className?: string;
  showRule?: boolean;
}) {
  return (
    <span className="inline-flex flex-col items-center leading-none" aria-label="Alisha in Arabic">
      <span
        dir="rtl"
        lang="ar"
        className={`font-arabic-script select-none text-brass drop-shadow-[0_2px_12px_rgb(var(--accent-rgb)/0.28)] ${className}`}
        style={{ fontFamily: 'var(--font-amiri-quran), var(--font-scheherazade), serif' }}
      >
        أَلِيشَا
      </span>
      {showRule && (
        <span
          aria-hidden="true"
          className="mt-1.5 flex w-24 items-center gap-1.5 opacity-80"
        >
          <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-brass/80" />
          <span className="h-1 w-1 rotate-45 bg-brass" />
          <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-brass/80" />
        </span>
      )}
    </span>
  );
}
