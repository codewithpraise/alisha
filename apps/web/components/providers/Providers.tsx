'use client';

import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AppProvider } from '@/lib/app-context';
import { QuranAudioProvider } from '@/lib/quran-audio-context';
import { AppShell } from '@/components/nav/AppShell';
import { CommandPalette } from '@/components/nav/CommandPalette';
import { PersistentAudioDock } from '@/components/quran/PersistentAudioDock';
import { ScrollProgressRail } from '@/components/ui/ScrollProgressRail';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { OnboardingModal } from '@/components/ui/OnboardingModal';
import { AutoUpdateBanner } from '@/components/providers/AutoUpdateBanner';
import { UrduDomTranslator } from '@/components/providers/UrduDomTranslator';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <QuranAudioProvider>
          <SplashScreen />
          <OnboardingModal />
          <AutoUpdateBanner />
          <UrduDomTranslator />
          <ScrollProgressRail />
          <AppShell>{children}</AppShell>
          <CommandPalette />
          <PersistentAudioDock />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: 'rgb(var(--surface-rgb))',
                border: '1px solid rgb(var(--border-rgb))',
                color: 'rgb(var(--text-rgb))',
                borderRadius: '14px',
              },
            }}
          />
        </QuranAudioProvider>
      </AppProvider>
    </MotionConfig>
  );
}
