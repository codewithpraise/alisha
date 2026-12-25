'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '@/lib/app-context';
import { Button } from '@/components/ui/button';
import { AlishaArabicWordmark } from '@/components/ui/AlishaLogo';
import { cn } from '@/lib/utils';
import type { UserGender } from '@/lib/types';

export function OnboardingModal() {
  const { mounted, settings, updateSettings } = useApp();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<UserGender>('unspecified');

  const show = mounted && settings.onboardingDone === false;
  // Also trigger once for brand-new installs where onboardingDone was never set
  const shouldOpen = mounted && settings.onboardingDone === undefined && !hasSeenBefore();

  function hasSeenBefore(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem('alisha_onboarding_done_v1') === '1';
    } catch {
      return true;
    }
  }

  const finish = (skip = false) => {
    try {
      window.localStorage.setItem('alisha_onboarding_done_v1', '1');
    } catch {
      // ignore
    }
    const chosenGender: UserGender = skip ? 'unspecified' : gender;
    updateSettings({
      ...settings,
      userName: skip ? settings.userName || '' : name.trim(),
      gender: chosenGender,
      onboardingDone: true,
      showWomensFiqh: chosenGender === 'male' ? false : true,
    });
  };

  if (!show && !shouldOpen) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Personalize your sanctuary"
        data-lenis-prevent
        className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgb(var(--bg-rgb) / 0.92)' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md space-y-5 rounded-3xl border border-hairline p-6 shadow-dock sm:p-7"
          style={{ backgroundColor: 'rgb(var(--surface-rgb))' }}
        >
          <div className="flex flex-col items-center text-center">
            <AlishaArabicWordmark className="text-4xl text-brass" />
            <h2 className="mt-2 font-serif text-3xl text-ivory">Assalamu Alaikum</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Private to this device only. This lets us greet you gently and tailor sections like Women’s Purity automatically.
            </p>
          </div>

          <div className="space-y-4">
            <label htmlFor="onboard-name" className="block text-xs font-medium text-muted">
              Your Name (optional)
              <input
                id="onboard-name"
                name="onboard-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Amina or Yusuf"
                className="mt-1.5 h-11 w-full rounded-xl border border-hairline bg-raised px-3.5 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </label>

            <div>
              <div className="mb-2 text-xs font-medium text-muted">Gender</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'female', label: 'Female', hint: 'Shows Purity' },
                    { id: 'male', label: 'Male', hint: 'Hides Purity' },
                    { id: 'unspecified', label: 'Skip', hint: 'Keep all' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGender(g.id)}
                    className={cn(
                      'flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-colors',
                      gender === g.id
                        ? 'border-brass bg-brass text-brass-contrast font-semibold'
                        : 'border-hairline bg-raised/60 text-muted hover:text-ivory'
                    )}
                  >
                    <span className="text-xs font-semibold">{g.label}</span>
                    <span className="mt-0.5 text-[10px] opacity-80">{g.hint}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-subtle">
                You can change gender or show/hide the Periods &amp; Women’s Purity page anytime in Settings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button variant="ghost" size="md" className="flex-1" onClick={() => finish(true)}>
              Skip
            </Button>
            <Button variant="primary" size="md" className="flex-1" onClick={() => finish(false)}>
              Continue
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
