'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownToLine, Loader2, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useI18n } from '@/lib/i18n';
import { useQuranAudio } from '@/lib/quran-audio-context';
import {
  APP_VERSION,
  checkForAppUpdate,
  type RemoteVersionManifest,
} from '@/lib/app-version';
import { installNativeApkUpdate, isNativeAndroid } from '@/lib/native-bridge';
import { Button } from '@/components/ui/button';

const LAST_CHECK_KEY = 'alisha_update_last_check_v1';
const DISMISSED_CODE_KEY = 'alisha_update_dismissed_code_v1';
const CHECK_INTERVAL_MS = 4 * 3_600_000; // 4 hours (battery-friendly)

/**
 * Automatic Update Manager for both surfaces:
 * 1. PWA / Web: checks Service Worker registration on launch, tab resume & every 4h,
 *    activating new builds immediately and showing a gentle reload bar (never interrupts audio!).
 * 2. Native Android APK: automatically checks https://alisha-deen.vercel.app/version.json
 *    on launch, resume & every 4h; surfaces a sleek floating update banner that downloads
 *    and launches the in-place Android installer (100% data preserved, zero uninstall).
 */
export function AutoUpdateBanner() {
  const { mounted, settings } = useApp();
  const { isUr, t } = useI18n();
  const audio = useQuranAudio();

  const [remoteUpdate, setRemoteUpdate] = useState<RemoteVersionManifest | null>(null);
  const [swReadyToReload, setSwReadyToReload] = useState(false);
  const [installing, setInstalling] = useState(false);
  const audioPlayingRef = useRef(false);
  const reloadingRef = useRef(false);

  useEffect(() => {
    audioPlayingRef.current = Boolean(audio.isPlaying);
  }, [audio.isPlaying]);

  const runRemoteCheck = useCallback(
    async (force = false) => {
      if (!force && settings.autoCheckUpdates === false) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      try {
        const last = Number(window.localStorage.getItem(LAST_CHECK_KEY) || '0');
        if (!force && Date.now() - last < CHECK_INTERVAL_MS) return;
        window.localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
      } catch {
        // ignore storage errors
      }

      const res = await checkForAppUpdate();
      if (!res.available || !res.remote) return;

      if (isNativeAndroid()) {
        try {
          const dismissed = Number(window.localStorage.getItem(DISMISSED_CODE_KEY) || '0');
          if (!force && dismissed >= res.remote.versionCode) return;
        } catch {
          // ignore
        }
        setRemoteUpdate(res.remote);
      } else if ('serviceWorker' in navigator) {
        // On web/PWA, trigger an immediate SW check so the browser pulls the fresh release!
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update().catch(() => {});
      }
    },
    [settings.autoCheckUpdates]
  );

  // 1. PWA Service Worker Auto-Update lifecycle
  useEffect(() => {
    if (!mounted || isNativeAndroid() || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;

    const triggerReloadOrPrompt = () => {
      if (cancelled || reloadingRef.current) return;
      if (audioPlayingRef.current) {
        setSwReadyToReload(true);
        return;
      }
      reloadingRef.current = true;
      toast.info('Updating to the latest version…', { duration: 1800 });
      window.setTimeout(() => {
        window.location.reload();
      }, 650);
    };

    const watchRegistration = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && navigator.serviceWorker.controller) {
        setSwReadyToReload(true);
      }
      reg.addEventListener('updatefound', () => {
        const installingWorker = reg.installing;
        if (!installingWorker) return;
        installingWorker.addEventListener('statechange', () => {
          if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setSwReadyToReload(true);
          }
        });
      });
    };

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg || cancelled) return;
      watchRegistration(reg);
      if (navigator.onLine) {
        reg.update().catch(() => {});
      }
    });

    const onControllerChange = () => {
      // Only auto-reload if a previous controller already existed (avoids double load on first install!)
      triggerReloadOrPrompt();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, [mounted]);

  // 2. Periodic & on-resume auto-check (both PWA and Android APK)
  useEffect(() => {
    if (!mounted) return;
    const initTimer = window.setTimeout(() => {
      runRemoteCheck(false);
    }, 3500);

    const intervalId = window.setInterval(() => {
      if (!document.hidden) runRemoteCheck(false);
    }, CHECK_INTERVAL_MS);

    const onVisibility = () => {
      if (!document.hidden) {
        runRemoteCheck(false);
        if (!isNativeAndroid() && 'serviceWorker' in navigator && navigator.onLine) {
          navigator.serviceWorker.getRegistration().then((r) => r?.update().catch(() => {}));
        }
      }
    };

    const onOnline = () => runRemoteCheck(false);
    const onManualTrigger = () => runRemoteCheck(true);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('alisha:check-update', onManualTrigger);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('alisha:check-update', onManualTrigger);
    };
  }, [mounted, runRemoteCheck]);

  const handleInstallNative = async () => {
    if (!remoteUpdate) return;
    setInstalling(true);
    const res = await installNativeApkUpdate(
      remoteUpdate.apkUrl,
      `alisha-v${remoteUpdate.version}.apk`
    );
    setInstalling(false);
    if (res.ok) {
      toast.success(res.message || 'Downloading update — installer opens automatically.');
      setRemoteUpdate(null);
    } else {
      toast.error(res.message || 'Could not start automatic download.');
    }
  };

  const handleDismissNative = () => {
    if (remoteUpdate) {
      try {
        window.localStorage.setItem(DISMISSED_CODE_KEY, String(remoteUpdate.versionCode));
      } catch {
        // ignore
      }
    }
    setRemoteUpdate(null);
  };

  return (
    <AnimatePresence>
      {remoteUpdate && (
        <motion.aside
          key="native-update"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22 }}
          role="status"
          aria-live="polite"
          style={{ backgroundColor: 'rgb(var(--surface-rgb))' }}
          className={`fixed bottom-24 left-3 right-3 z-[80] mx-auto max-w-md rounded-2xl border border-brass/55 p-4 shadow-instrument md:bottom-6 ${isUr ? 'md:left-6 md:right-auto' : 'md:left-auto md:right-6'}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass">
                {t('updateAvailable')} · v{APP_VERSION} → v{remoteUpdate.version}
              </div>
              <p className="mt-1 text-sm font-semibold text-ivory">
                {t('updateReadyDesc')}
              </p>
              {remoteUpdate.highlights?.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-xs text-muted">
                  {remoteUpdate.highlights.slice(0, 2).map((h) => (
                    <li key={h} className="truncate">• {h}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              onClick={handleDismissNative}
              aria-label="Remind me later"
              className="rounded-full p-1 text-muted hover:bg-raised hover:text-ivory"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3.5 flex items-center justify-end gap-2">
            <Button variant="ghost" size="xs" onClick={handleDismissNative}>
              {t('later')}
            </Button>
            <Button variant="primary" size="xs" onClick={handleInstallNative} disabled={installing}>
              {installing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowDownToLine className="h-3.5 w-3.5" />
              )}
              {installing ? t('loading') : t('updateNow')}
            </Button>
          </div>
        </motion.aside>
      )}

      {!remoteUpdate && swReadyToReload && (
        <motion.aside
          key="pwa-update"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          role="status"
          aria-live="polite"
          style={{ backgroundColor: 'rgb(var(--surface-rgb))' }}
          className="fixed bottom-24 left-3 right-3 z-[80] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-brass/55 px-4 py-3 shadow-instrument md:bottom-6 md:left-auto md:right-6"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ivory">{t('pwaUpdateReady')}</div>
            <div className="text-[11px] text-muted">{t('pwaUpdateSub')}</div>
          </div>
          <Button
            variant="primary"
            size="xs"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-3 w-3" /> {t('reload')}
          </Button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
