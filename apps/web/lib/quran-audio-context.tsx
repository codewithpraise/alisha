'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getAyahAudioUrl,
  getAyahFailoverUrl,
  getReciter,
  OFFLINE_AUDIO_CACHE_NAME,
  RECITERS,
} from './reciters';
import {
  loadOfflineAudioMap,
  loadSettings,
  recordQuranActivity,
  removeOfflineAudioEntry,
  saveOfflineAudioEntry,
  saveSettings,
} from './storage';
import { getDateKey } from './utils';
import { setNativeKeepScreenOn, stopNativeMedia, syncNativeMedia } from './native-bridge';
import type { AudioRangeRequest, ReciterOption } from './types';

export type LoopMode = 'off' | 'ayah' | 'range' | 'surah';

interface CompanionState {
  active: boolean;
  kind: 'salah' | 'task';
  title: string;
  subtitle: string;
  totalSeconds: number;
  elapsedSeconds: number;
}

interface QuranAudioContextValue {
  // Active playback state
  isOpen: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  surah: number;
  surahName: string;
  totalVerses: number;
  currentAyah: number;
  contextLabel: string;
  currentTime: number;
  duration: number;
  reciter: ReciterOption;
  speed: number;
  loopMode: LoopMode;
  repeatTarget: number; // 0 = infinite
  repeatLap: number;
  rangeStart: number;
  rangeEnd: number;
  hifzPauseMode: '0' | '2' | '5' | 'auto';
  inHifzPause: boolean;
  isPlayingBismillah: boolean;
  sleepRemainingSec: number | null;
  sleepAtEndOfSurah: boolean;
  expanded: boolean;

  // Offline download state
  downloadingSurah: number | null;
  downloadProgress: number; // 0..1
  offlineMap: Record<string, { reciterId: string; surah: number; count: number; savedAt: string }>;

  // Live companion timer (Spotify-style shade bar for Salah / Tasks in browser)
  companion: CompanionState | null;

  // Actions
  playRange: (req: AudioRangeRequest & { totalVerses?: number }) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  nextAyah: () => void;
  prevAyah: () => void;
  seek: (seconds: number) => void;
  setReciterById: (id: string) => void;
  setSpeed: (speed: number) => void;
  setLoopMode: (mode: LoopMode) => void;
  setRepeatTarget: (count: number) => void;
  setRangeBounds: (start: number, end: number) => void;
  setHifzPauseMode: (mode: '0' | '2' | '5' | 'auto') => void;
  setSleepTimer: (minutes: number | 'surah' | null) => void;
  setExpanded: (open: boolean) => void;
  closePlayer: () => void;
  downloadSurahOffline: (surah: number, verseCount: number, reciterId?: string) => Promise<boolean>;
  deleteSurahOffline: (surah: number, reciterId?: string) => Promise<void>;
  getCurrentTimeMs: () => number;
  startCompanionTimer: (c: Omit<CompanionState, 'active'>) => void;
  updateCompanionTimer: (partial: Partial<CompanionState>) => void;
  stopCompanionTimer: () => void;
}

const QuranAudioContext = createContext<QuranAudioContextValue | null>(null);

function createGentleSilentWavDataUrl(): string {
  // Tiny 1-second silent PCM wav loop so mobile MediaSession stays active cleanly
  return 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
}

export function QuranAudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const companionAudioRef = useRef<HTMLAudioElement | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const triedFailoverRef = useRef<boolean>(false);
  const playRequestIdRef = useRef<number>(0);
  const playingBismillahRef = useRef<boolean>(false);
  const lastMediaSyncRef = useRef<number>(0);

  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [surah, setSurah] = useState(67);
  const [surahName, setSurahName] = useState('Al-Mulk');
  const [totalVerses, setTotalVerses] = useState(30);
  const [currentAyah, setCurrentAyah] = useState(1);
  const [contextLabel, setContextLabel] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [reciterId, setReciterId] = useState('alafasy');
  const [speed, setSpeedState] = useState(1);
  const [loopMode, setLoopModeState] = useState<LoopMode>('off');
  const [repeatTarget, setRepeatTargetState] = useState(1);
  const [repeatLap, setRepeatLap] = useState(1);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(30);
  const [hifzPauseMode, setHifzPauseModeState] = useState<'0' | '2' | '5' | 'auto'>('0');
  const [inHifzPause, setInHifzPause] = useState(false);
  const [isPlayingBismillah, setIsPlayingBismillah] = useState(false);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sleepAtEndOfSurah, setSleepAtEndOfSurah] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [downloadingSurah, setDownloadingSurah] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [offlineMap, setOfflineMap] = useState<
    Record<string, { reciterId: string; surah: number; count: number; savedAt: string }>
  >({});

  const [companion, setCompanion] = useState<CompanionState | null>(null);

  const reciter = getReciter(reciterId);

  // Sync refs for event listeners
  const stateRef = useRef({
    surah,
    surahName,
    totalVerses,
    currentAyah,
    reciter,
    speed,
    loopMode,
    repeatTarget,
    repeatLap,
    rangeStart,
    rangeEnd,
    hifzPauseMode,
    sleepAtEndOfSurah,
    contextLabel,
    isPlaying,
  });
  stateRef.current = {
    surah,
    surahName,
    totalVerses,
    currentAyah,
    reciter,
    speed,
    loopMode,
    repeatTarget,
    repeatLap,
    rangeStart,
    rangeEnd,
    hifzPauseMode,
    sleepAtEndOfSurah,
    contextLabel,
    isPlaying,
  };

  useEffect(() => {
    const s = loadSettings();
    setReciterId(s.audio.defaultReciterId || 'alafasy');
    setSpeedState(s.audio.defaultSpeed || 1);
    setHifzPauseModeState(s.audio.hifzPauseMode || '0');
    setOfflineMap(loadOfflineAudioMap());
  }, []);

  const clearHifzTimer = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    setInHifzPause(false);
  }, []);

  const resolveAudioSource = useCallback(async (r: ReciterOption, sNum: number, aNum: number): Promise<string> => {
    const url = getAyahAudioUrl(r, sNum, aNum);
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
        const match = await cache.match(url);
        if (match) {
          const blob = await match.blob();
          if (activeBlobUrlRef.current) URL.revokeObjectURL(activeBlobUrlRef.current);
          const blobUrl = URL.createObjectURL(blob);
          activeBlobUrlRef.current = blobUrl;
          return blobUrl;
        }
      } catch {
        // fallback to network
      }
    }
    return url;
  }, []);

  const preloadNextAyah = useCallback((r: ReciterOption, sNum: number, aNum: number, maxV: number) => {
    if (typeof window === 'undefined') return;
    if (aNum >= maxV) return;
    const nextUrl = getAyahAudioUrl(r, sNum, aNum + 1);
    if (!preloadRef.current) preloadRef.current = new Audio();
    preloadRef.current.preload = 'auto';
    if (preloadRef.current.src !== nextUrl) {
      preloadRef.current.src = nextUrl;
    }
  }, []);

  const playAyahInternal = useCallback(
    async (sNum: number, aNum: number, rOverride?: ReciterOption, shouldPlay = true, isBismillahIntro = false) => {
      const audio = audioRef.current;
      if (!audio) return;
      const reqId = ++playRequestIdRef.current;
      playingBismillahRef.current = isBismillahIntro;
      setIsPlayingBismillah(isBismillahIntro);
      clearHifzTimer();
      triedFailoverRef.current = false;
      setError(null);
      setIsLoading(true);
      setCurrentTime(0);
      setDuration(0);

      const activeReciter = rOverride ?? stateRef.current.reciter;
      // Bismillah intro uses Surah 1 Ayah 1 from the exact same reciter!
      const fetchSurah = isBismillahIntro ? 1 : sNum;
      const fetchAyah = isBismillahIntro ? 1 : aNum;
      const src = await resolveAudioSource(activeReciter, fetchSurah, fetchAyah);
      // Stale async fetch guard — never let an older click overwrite a newer ayah!
      if (reqId !== playRequestIdRef.current) return;

      audio.src = src;
      audio.playbackRate = stateRef.current.speed;
      (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

      if (shouldPlay) {
        try {
          await audio.play();
          if (reqId !== playRequestIdRef.current) return;
          setIsPlaying(true);
        } catch {
          if (reqId !== playRequestIdRef.current) return;
          setIsPlaying(false);
        }
      }
      setIsLoading(false);
      if (isBismillahIntro) {
        preloadNextAyah(activeReciter, sNum, 1, stateRef.current.totalVerses);
      } else {
        preloadNextAyah(activeReciter, sNum, aNum, stateRef.current.totalVerses);
      }
    },
    [clearHifzTimer, preloadNextAyah, resolveAudioSource]
  );

  // Update MediaSession metadata + native Android Spotify-like MediaStyle notification
  const updateRecitationMediaSession = useCallback((forceNativeSync = false) => {
    const st = stateRef.current;
    const titleStr = playingBismillahRef.current
      ? `Bismillah · ${st.surahName}`
      : `${st.surahName} · Ayah ${st.currentAyah}${st.contextLabel ? ` (${st.contextLabel})` : ''}`;

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: titleStr,
          artist: st.reciter.name,
          album: 'أَلِيشَا · Al-Qur’an',
          artwork: [
            { src: '/art/recitation.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.playbackState = st.isPlaying ? 'playing' : 'paused';
      } catch {
        // ignore
      }
    }

    const nowMs = Date.now();
    if (forceNativeSync || nowMs - lastMediaSyncRef.current > 2000) {
      lastMediaSyncRef.current = nowMs;
      const el = audioRef.current;
      syncNativeMedia({
        title: titleStr,
        artist: st.reciter.name,
        playing: st.isPlaying,
        positionMs: Math.round((el?.currentTime || 0) * 1000),
        durationMs: Math.round((Number.isFinite(el?.duration) ? el!.duration : 0) * 1000),
        speed: st.speed || 1,
      });
    }
  }, []);

  useEffect(() => {
    if (isOpen) updateRecitationMediaSession(true);
  }, [isOpen, surah, surahName, currentAyah, reciterId, isPlaying, contextLabel, speed, updateRecitationMediaSession]);

  // Keep screen awake strictly while Al-Qur'an recitation is actively playing (Web WakeLock + Android FLAG_KEEP_SCREEN_ON)
  useEffect(() => {
    const shouldHold = isOpen && isPlaying && loadSettings().audio.keepScreenOn !== false;
    setNativeKeepScreenOn(shouldHold);

    let sentinel: { release?: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (!shouldHold || cancelled) return;
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && !document.hidden) {
          sentinel = await nav.wakeLock.request('screen');
        }
      } catch {
        // unsupported or battery saver refused
      }
    };

    const onVis = () => {
      if (document.hidden) {
        sentinel?.release?.().catch(() => {});
        sentinel = null;
      } else if (shouldHold) {
        acquire();
      }
    };

    if (shouldHold) {
      acquire();
      document.addEventListener('visibilitychange', onVis);
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release?.().catch(() => {});
      setNativeKeepScreenOn(false);
    };
  }, [isOpen, isPlaying]);

  // Attach core audio element listeners
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleLoaded = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setIsLoading(false);
      updateRecitationMediaSession(true);
    };
    const handleDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        updateRecitationMediaSession(true);
      }
    };
    const handleTime = () => {
      const ct = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      setCurrentTime(ct);
      if (dur > 0) setDuration((prev) => (prev > 0 ? prev : dur));
      if (
        typeof navigator !== 'undefined' &&
        'mediaSession' in navigator &&
        typeof navigator.mediaSession.setPositionState === 'function' &&
        dur > 0
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: dur,
            playbackRate: audio.playbackRate || 1,
            position: Math.min(dur, Math.max(0, ct)),
          });
        } catch {
          // ignore
        }
      }
      // Keep native Android lock-screen progress bar in sync (duration + elapsed timestamp)
      if (dur > 0 && Date.now() - lastMediaSyncRef.current > 1500) {
        updateRecitationMediaSession(true);
      }
    };
    const handleError = () => {
      const st = stateRef.current;
      if (!triedFailoverRef.current) {
        const failover = getAyahFailoverUrl(st.reciter, st.surah, st.currentAyah);
        if (failover) {
          triedFailoverRef.current = true;
          audio.src = failover;
          audio.playbackRate = st.speed;
          audio.play().catch(() => {});
          return;
        }
      }
      setIsLoading(false);
      setIsPlaying(false);
      setError('Audio unavailable offline — download this surah while connected.');
    };
    const handleEnded = () => {
      const st = stateRef.current;
      // Seamless handoff from Bismillah intro right into Ayah 1!
      if (playingBismillahRef.current) {
        playingBismillahRef.current = false;
        setIsPlayingBismillah(false);
        setCurrentAyah(st.rangeStart || 1);
        playAyahInternal(st.surah, st.rangeStart || 1, st.reciter, true, false);
        return;
      }
      // Log genuine Qur'an listening progress for daily/yearly analytics!
      try {
        const tz = loadSettings().location.timeZone;
        recordQuranActivity(getDateKey(new Date(), tz), st.surah, 1, Number.isFinite(audio.duration) ? audio.duration : 0);
      } catch {
        // ignore storage edge
      }
      const runAfterGap = (fn: () => void) => {
        const gapMs =
          st.hifzPauseMode === '0'
            ? 0
            : st.hifzPauseMode === 'auto'
            ? Math.min(18_000, Math.max(2_000, (audio.duration || 4) * 1000))
            : Number(st.hifzPauseMode) * 1000;
        if (gapMs > 0) {
          setInHifzPause(true);
          pauseTimerRef.current = window.setTimeout(() => {
            setInHifzPause(false);
            fn();
          }, gapMs);
        } else {
          fn();
        }
      };

      // Repeat single ayah?
      if (st.loopMode === 'ayah') {
        if (st.repeatTarget === 0 || st.repeatLap < st.repeatTarget) {
          setRepeatLap((p) => p + 1);
          runAfterGap(() => {
            audio.currentTime = 0;
            audio.play().catch(() => {});
            setIsPlaying(true);
          });
          return;
        }
        // Completed ayah repeat count; advance smoothly
        setRepeatLap(1);
      }

      // Range loop?
      if (st.loopMode === 'range') {
        if (st.currentAyah < st.rangeEnd) {
          const next = st.currentAyah + 1;
          runAfterGap(() => {
            setCurrentAyah(next);
            playAyahInternal(st.surah, next, st.reciter, true);
          });
          return;
        }
        if (st.repeatTarget === 0 || st.repeatLap < st.repeatTarget) {
          setRepeatLap((p) => p + 1);
          runAfterGap(() => {
            setCurrentAyah(st.rangeStart);
            playAyahInternal(st.surah, st.rangeStart, st.reciter, true);
          });
          return;
        }
        setRepeatLap(1);
        setIsPlaying(false);
        return;
      }

      // Finite queued range (e.g. Dua 20:25–28) when loop is off
      if (st.contextLabel && st.currentAyah >= st.rangeEnd && st.rangeEnd > st.rangeStart) {
        setIsPlaying(false);
        return;
      }
      if (st.contextLabel && st.currentAyah < st.rangeEnd) {
        const next = st.currentAyah + 1;
        runAfterGap(() => {
          setCurrentAyah(next);
          playAyahInternal(st.surah, next, st.reciter, true);
        });
        return;
      }
      if (st.contextLabel && st.rangeStart === st.rangeEnd) {
        setIsPlaying(false);
        return;
      }

      // Normal surah advancement
      if (st.currentAyah < st.totalVerses) {
        const next = st.currentAyah + 1;
        runAfterGap(() => {
          setCurrentAyah(next);
          playAyahInternal(st.surah, next, st.reciter, true);
        });
      } else if (st.sleepAtEndOfSurah) {
        setSleepAtEndOfSurah(false);
        setIsPlaying(false);
      } else if (st.loopMode === 'surah') {
        if (st.repeatTarget === 0 || st.repeatLap < st.repeatTarget) {
          setRepeatLap((p) => p + 1);
          runAfterGap(() => {
            setCurrentAyah(1);
            playAyahInternal(st.surah, 1, st.reciter, true);
          });
        } else {
          setRepeatLap(1);
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    };

    const handleSeek = () => updateRecitationMediaSession(true);
    const handlePlay = () => updateRecitationMediaSession(true);
    audio.addEventListener('loadedmetadata', handleLoaded);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('canplay', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('seeked', handleSeek);
    audio.addEventListener('timeupdate', handleTime);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoaded);
      audio.removeEventListener('timeupdate', handleTime);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      if (activeBlobUrlRef.current) URL.revokeObjectURL(activeBlobUrlRef.current);
      clearHifzTimer();
    };
  }, [clearHifzTimer, playAyahInternal]);

  // Sleep timer ticker
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      audioRef.current?.pause();
      setIsPlaying(false);
      setSleepRemainingSec(null);
      return;
    }
    const id = window.setInterval(() => {
      setSleepRemainingSec((s) => (s === null ? null : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepRemainingSec]);

  const playRange = useCallback(
    (req: AudioRangeRequest & { totalVerses?: number }) => {
      // Stop companion timer audio if playing
      companionAudioRef.current?.pause();
      setCompanion(null);

      setSurah(req.surah);
      setSurahName(req.surahName || `Surah ${req.surah}`);
      const inferredTotal = req.totalVerses ?? Math.max(req.endAyah, req.surah === surah ? totalVerses : req.endAyah);
      setTotalVerses(inferredTotal);
      setCurrentAyah(req.startAyah);
      setRangeStart(req.startAyah);
      setRangeEnd(req.endAyah);
      setContextLabel(req.contextLabel || '');
      setRepeatLap(1);
      setIsOpen(true);

      // Update stateRef immediately so Bismillah / end callbacks see fresh Surah & Ayah bounds!
      stateRef.current.surah = req.surah;
      stateRef.current.surahName = req.surahName || `Surah ${req.surah}`;
      stateRef.current.totalVerses = inferredTotal;
      stateRef.current.currentAyah = req.startAyah;
      stateRef.current.rangeStart = req.startAyah;
      stateRef.current.rangeEnd = req.endAyah;
      stateRef.current.contextLabel = req.contextLabel || '';

      if (req.contextLabel && req.endAyah > req.startAyah) {
        setLoopModeState('off');
      }

      // Play Bismillah before Ayah 1 when reciting a Surah from its start (except Surah 1 Al-Fatihah & Surah 9 At-Tawbah)
      const needsBismillah =
        req.startAyah === 1 &&
        !req.skipBismillah &&
        !req.contextLabel &&
        req.surah !== 1 &&
        req.surah !== 9;

      playAyahInternal(req.surah, req.startAyah, undefined, req.autoPlay !== false, needsBismillah);
    },
    [playAyahInternal, surah, totalVerses]
  );

  const pause = useCallback(() => {
    clearHifzTimer();
    audioRef.current?.pause();
    setIsPlaying(false);
  }, [clearHifzTimer]);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) {
      playAyahInternal(surah, currentAyah, undefined, true);
      return;
    }
    audio.play().then(() => setIsPlaying(true)).catch(() => {});
  }, [currentAyah, playAyahInternal, surah]);

  const togglePlay = useCallback(() => {
    if (isPlaying || inHifzPause) pause();
    else resume();
  }, [inHifzPause, isPlaying, pause, resume]);

  const nextAyah = useCallback(() => {
    const max = contextLabel ? rangeEnd : totalVerses;
    const next = Math.min(max, currentAyah + 1);
    if (next === currentAyah && loopMode !== 'surah') return;
    const target = next === currentAyah ? 1 : next;
    setCurrentAyah(target);
    setRepeatLap(1);
    playAyahInternal(surah, target, undefined, true);
  }, [contextLabel, currentAyah, loopMode, playAyahInternal, rangeEnd, surah, totalVerses]);

  const prevAyah = useCallback(() => {
    const min = contextLabel ? rangeStart : 1;
    const prev = Math.max(min, currentAyah - 1);
    setCurrentAyah(prev);
    setRepeatLap(1);
    playAyahInternal(surah, prev, undefined, true);
  }, [contextLabel, currentAyah, playAyahInternal, rangeStart, surah]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const safe = Math.max(0, Math.min(audio.duration || 0, seconds));
    audio.currentTime = safe;
    setCurrentTime(safe);
    updateRecitationMediaSession(true);
  }, [updateRecitationMediaSession]);

  const setReciterById = useCallback(
    (id: string) => {
      const next = getReciter(id);
      setReciterId(next.id);
      const s = loadSettings();
      saveSettings({ ...s, audio: { ...s.audio, defaultReciterId: next.id } });
      if (isOpen) {
        playAyahInternal(surah, currentAyah, next, isPlaying);
      }
    },
    [currentAyah, isOpen, isPlaying, playAyahInternal, surah]
  );

  const setSpeed = useCallback((nextSpeed: number) => {
    const clamped = Math.max(0.5, Math.min(2.0, nextSpeed));
    setSpeedState(clamped);
    if (audioRef.current) {
      audioRef.current.playbackRate = clamped;
    }
    const s = loadSettings();
    saveSettings({ ...s, audio: { ...s.audio, defaultSpeed: clamped } });
  }, []);

  const setLoopMode = useCallback((mode: LoopMode) => {
    setLoopModeState(mode);
    setRepeatLap(1);
  }, []);

  const setRepeatTarget = useCallback((count: number) => {
    setRepeatTargetState(count);
    setRepeatLap(1);
  }, []);

  const setRangeBounds = useCallback((start: number, end: number) => {
    const s = Math.max(1, Math.min(start, end));
    const e = Math.max(s, end);
    setRangeStart(s);
    setRangeEnd(e);
  }, []);

  const setHifzPauseMode = useCallback((mode: '0' | '2' | '5' | 'auto') => {
    setHifzPauseModeState(mode);
    const s = loadSettings();
    saveSettings({ ...s, audio: { ...s.audio, hifzPauseMode: mode } });
  }, []);

  const setSleepTimer = useCallback((minutes: number | 'surah' | null) => {
    if (minutes === null) {
      setSleepRemainingSec(null);
      setSleepAtEndOfSurah(false);
    } else if (minutes === 'surah') {
      setSleepRemainingSec(null);
      setSleepAtEndOfSurah(true);
    } else {
      setSleepAtEndOfSurah(false);
      setSleepRemainingSec(Math.round(minutes * 60));
    }
  }, []);

  const closePlayer = useCallback(() => {
    clearHifzTimer();
    playingBismillahRef.current = false;
    setIsPlayingBismillah(false);
    ++playRequestIdRef.current;
    audioRef.current?.pause();
    setIsPlaying(false);
    setIsOpen(false);
    setExpanded(false);
    stopNativeMedia();
  }, [clearHifzTimer]);

  // Listen to native Android Notification Center MediaSession transport controls
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onNativeMedia = (e: Event) => {
      const detail = (e as CustomEvent<{ action?: string; seekMs?: number }>).detail;
      if (!detail?.action) return;
      if (detail.action === 'play') resume();
      else if (detail.action === 'pause') pause();
      else if (detail.action === 'next') nextAyah();
      else if (detail.action === 'prev') prevAyah();
      else if (detail.action === 'close') closePlayer();
      else if (detail.action === 'seek' && typeof detail.seekMs === 'number' && detail.seekMs >= 0) {
        seek(detail.seekMs / 1000);
      }
    };
    window.addEventListener('alisha:native-media', onNativeMedia);
    return () => window.removeEventListener('alisha:native-media', onNativeMedia);
  }, [closePlayer, nextAyah, pause, prevAyah, resume, seek]);

  // Register MediaSession hardware/shade action handlers
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => resume());
      ms.setActionHandler('pause', () => pause());
      ms.setActionHandler('previoustrack', () => prevAyah());
      ms.setActionHandler('nexttrack', () => nextAyah());
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime);
      });
      ms.setActionHandler('seekbackward', () => seek((audioRef.current?.currentTime || 0) - 5));
      ms.setActionHandler('seekforward', () => seek((audioRef.current?.currentTime || 0) + 5));
    } catch {
      // unsupported action
    }
  }, [nextAyah, pause, prevAyah, resume, seek]);

  // Offline Surah audio downloader (Cache Storage API)
  const downloadSurahOffline = useCallback(
    async (sNum: number, verseCount: number, rId?: string): Promise<boolean> => {
      if (typeof window === 'undefined' || !('caches' in window)) return false;
      const r = getReciter(rId || reciterId);
      setDownloadingSurah(sNum);
      setDownloadProgress(0);
      try {
        const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
        for (let a = 1; a <= verseCount; a++) {
          const url = getAyahAudioUrl(r, sNum, a);
          const existing = await cache.match(url);
          if (!existing) {
            let res = await fetch(url);
            if (!res.ok) {
              const fb = getAyahFailoverUrl(r, sNum, a);
              if (fb) res = await fetch(fb);
            }
            if (!res.ok) throw new Error(`HTTP ${res.status} on ayah ${a}`);
            await cache.put(url, res);
          }
          setDownloadProgress(a / verseCount);
        }
        saveOfflineAudioEntry(r.id, sNum, verseCount);
        setOfflineMap(loadOfflineAudioMap());
        return true;
      } catch {
        return false;
      } finally {
        setDownloadingSurah(null);
      }
    },
    [reciterId]
  );

  const deleteSurahOffline = useCallback(
    async (sNum: number, rId?: string): Promise<void> => {
      const r = getReciter(rId || reciterId);
      const entry = loadOfflineAudioMap()[`${r.id}:${sNum}`];
      if (typeof window !== 'undefined' && 'caches' in window && entry) {
        try {
          const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
          for (let a = 1; a <= entry.count; a++) {
            await cache.delete(getAyahAudioUrl(r, sNum, a));
          }
        } catch {
          // ignore
        }
      }
      removeOfflineAudioEntry(r.id, sNum);
      setOfflineMap(loadOfflineAudioMap());
    },
    [reciterId]
  );

  // Live Companion Timer (gives Spotify-style moving notification shade bar for Salah & Focus Tasks in browser!)
  const startCompanionTimer = useCallback(
    (c: Omit<CompanionState, 'active'>) => {
      pause();
      setCompanion({ ...c, active: true });
      if (typeof window === 'undefined') return;
      if (!companionAudioRef.current) {
        const el = new Audio(createGentleSilentWavDataUrl());
        el.loop = true;
        el.volume = 0.01;
        companionAudioRef.current = el;
      }
      companionAudioRef.current.play().catch(() => {});
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: c.title,
            artist: c.subtitle,
            album: 'أَلِيشَا',
            artwork: [
              {
                src: c.kind === 'salah' ? '/art/salah.png' : '/art/tasks.png',
                sizes: '512x512',
                type: 'image/png',
              },
            ],
          });
          navigator.mediaSession.playbackState = 'playing';
          navigator.mediaSession.setPositionState({
            duration: Math.max(1, c.totalSeconds),
            playbackRate: 1,
            position: Math.min(c.totalSeconds, Math.max(0, c.elapsedSeconds)),
          });
        } catch {
          // ignore
        }
      }
    },
    [pause]
  );

  const updateCompanionTimer = useCallback((partial: Partial<CompanionState>) => {
    setCompanion((prev) => {
      if (!prev) return null;
      const next = { ...prev, ...partial };
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: next.title,
            artist: next.subtitle,
            album: 'أَلِيشَا',
            artwork: [
              {
                src: next.kind === 'salah' ? '/art/salah.png' : '/art/tasks.png',
                sizes: '512x512',
                type: 'image/png',
              },
            ],
          });
          navigator.mediaSession.setPositionState({
            duration: Math.max(1, next.totalSeconds),
            playbackRate: 1,
            position: Math.min(next.totalSeconds, Math.max(0, next.elapsedSeconds)),
          });
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  const getCurrentTimeMs = useCallback(() => (audioRef.current?.currentTime || 0) * 1000, []);

  const stopCompanionTimer = useCallback(() => {
    companionAudioRef.current?.pause();
    setCompanion(null);
  }, []);

  return (
    <QuranAudioContext.Provider
      value={{
        isOpen,
        isPlaying,
        isLoading,
        error,
        surah,
        surahName,
        totalVerses,
        currentAyah,
        contextLabel,
        currentTime,
        duration,
        reciter,
        speed,
        loopMode,
        repeatTarget,
        repeatLap,
        rangeStart,
        rangeEnd,
        hifzPauseMode,
        inHifzPause,
        isPlayingBismillah,
        sleepRemainingSec,
        sleepAtEndOfSurah,
        expanded,
        downloadingSurah,
        downloadProgress,
        offlineMap,
        companion,
        playRange,
        togglePlay,
        pause,
        resume,
        nextAyah,
        prevAyah,
        seek,
        setReciterById,
        setSpeed,
        setLoopMode,
        setRepeatTarget,
        setRangeBounds,
        setHifzPauseMode,
        setSleepTimer,
        setExpanded,
        closePlayer,
        downloadSurahOffline,
        deleteSurahOffline,
        getCurrentTimeMs,
        startCompanionTimer,
        updateCompanionTimer,
        stopCompanionTimer,
      }}
    >
      {children}
    </QuranAudioContext.Provider>
  );
}

export function useQuranAudio() {
  const ctx = useContext(QuranAudioContext);
  if (!ctx) throw new Error('useQuranAudio must be used inside QuranAudioProvider');
  return ctx;
}

export { RECITERS };
