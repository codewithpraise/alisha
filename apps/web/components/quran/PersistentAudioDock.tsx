'use client';

import { useEffect } from 'react';
import { Drawer } from 'vaul';
import * as Slider from '@radix-ui/react-slider';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronUp,
  Download,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PLAYBACK_SPEEDS, RECITERS, REPEAT_COUNTS } from '@/lib/reciters';
import { useQuranAudio, type LoopMode } from '@/lib/quran-audio-context';
import { cn, formatCountdown } from '@/lib/utils';

export function PersistentAudioDock() {
  const audio = useQuranAudio();

  // Keyboard shortcuts when player is open (ignore inside inputs)
  useEffect(() => {
    if (!audio.isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        audio.togglePlay();
      } else if (e.code === 'ArrowRight') {
        audio.nextAyah();
      } else if (e.code === 'ArrowLeft') {
        audio.prevAyah();
      } else if (e.key.toLowerCase() === 'l') {
        const order: LoopMode[] = ['off', 'ayah', 'range', 'surah'];
        const next = order[(order.indexOf(audio.loopMode) + 1) % order.length];
        audio.setLoopMode(next);
      } else if (e.key === ']') {
        const idx = PLAYBACK_SPEEDS.findIndex((s) => s >= audio.speed);
        const next = PLAYBACK_SPEEDS[Math.min(PLAYBACK_SPEEDS.length - 1, idx + 1)];
        audio.setSpeed(next);
      } else if (e.key === '[') {
        const idx = PLAYBACK_SPEEDS.findIndex((s) => s >= audio.speed);
        const prev = PLAYBACK_SPEEDS[Math.max(0, idx - 1)];
        audio.setSpeed(prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [audio]);

  // Never render Salah countdown inside the app screen — it belongs strictly in the phone's notification center!
  const visibleCompanion = audio.companion && audio.companion.kind === 'task' ? audio.companion : null;
  if (!audio.isOpen && !visibleCompanion) return null;

  // Compact pill only for active Focus task timer when navigating elsewhere
  if (!audio.isOpen && visibleCompanion) {
    const pct = Math.min(100, Math.round((visibleCompanion.elapsedSeconds / Math.max(1, visibleCompanion.totalSeconds)) * 100));
    return (
      <div className="fixed bottom-[88px] right-3 z-40 left-3 md:left-auto md:bottom-5 md:right-6 md:w-80">
        <div className="instrument-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <div className="break-words text-xs font-semibold leading-snug text-brass">{visibleCompanion.title}</div>
            <div className="mt-0.5 break-words text-[11px] text-muted">{visibleCompanion.subtitle}</div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-brass transition-all duration-1000" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button
            onClick={() => audio.stopCompanionTimer()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline text-muted hover:text-ivory"
            aria-label="Stop live shade timer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const pct = audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;
  const offlineKey = `${audio.reciter.id}:${audio.surah}`;
  const isOffline = Boolean(audio.offlineMap[offlineKey]);
  const isDownloading = audio.downloadingSurah === audio.surah;

  return (
    <>
      {/* Sleek Persistent Mini Dock — stays visible even when paused */}
      <AnimatePresence>
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
          className="fixed inset-x-3 bottom-[88px] z-40 transition-[left,right] duration-300 md:left-[calc(var(--sidebar-w,252px)+20px)] md:right-6 md:bottom-5 rtl:md:left-6 rtl:md:right-[calc(var(--sidebar-w,252px)+20px)]"
        >
          <div className="instrument-card brass-frame mx-auto max-w-4xl overflow-hidden rounded-2xl">
            {/* Top slim scrub progress line cleanly clipped inside rounded top border */}
            <div className="mx-3 mt-0 h-[2px] overflow-hidden rounded-full bg-raised/75">
              <div
                className="h-full bg-brass transition-[width] duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
              {/* Track info — taps to expand full studio */}
              <button
                onClick={() => audio.setExpanded(true)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brass/35 bg-brass/12 text-brass">
                  {audio.isPlaying ? (
                    <div className="flex h-4 items-end gap-[2.5px]">
                      {[0, 0.2, 0.4, 0.1].map((delay, i) => (
                        <span
                          key={i}
                          className="w-[2.5px] origin-bottom rounded-full bg-brass animate-eq-bar"
                          style={{ height: '100%', animationDelay: `${delay}s` }}
                        />
                      ))}
                    </div>
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="break-words text-sm font-semibold leading-tight text-ivory">
                      {audio.isPlayingBismillah
                        ? `Bismillah · ${audio.surahName}`
                        : `${audio.surahName} · ${audio.currentAyah}`}
                    </span>
                    {audio.inHifzPause && (
                      <span className="shrink-0 rounded-full bg-sacred/20 px-2 py-0.5 text-[10px] font-medium text-sacred">
                        Repeat now
                      </span>
                    )}
                    {audio.loopMode !== 'off' && !audio.inHifzPause && (
                      <span className="shrink-0 rounded-full bg-brass/20 px-2 py-0.5 font-mono text-[10px] text-brass">
                        {audio.loopMode === 'range'
                          ? `${audio.rangeStart}–${audio.rangeEnd}`
                          : audio.loopMode === 'ayah'
                          ? `${audio.repeatLap}/${audio.repeatTarget === 0 ? '∞' : audio.repeatTarget}`
                          : 'Surah'}
                      </span>
                    )}
                  </div>
                  <div className="break-words text-xs leading-snug text-muted">
                    {audio.reciter.name}
                    {audio.error ? ` · ${audio.error}` : ''}
                  </div>
                </div>
              </button>

              {/* Controls */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                <button
                  onClick={() => audio.setExpanded(true)}
                  className="hidden h-8 items-center rounded-full border border-hairline px-2.5 font-mono text-[11px] text-muted hover:border-brass/50 hover:text-ivory sm:flex"
                >
                  {audio.speed.toFixed(audio.speed % 1 === 0 ? 1 : 2)}×
                </button>

                <button
                  onClick={() => audio.prevAyah()}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                  aria-label="Previous ayah"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  onClick={() => audio.togglePlay()}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-brass text-brass-contrast transition-transform hover:bg-brass-strong active:scale-95"
                  aria-label={audio.isPlaying ? 'Pause' : 'Play'}
                >
                  {audio.isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : audio.isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>

                <button
                  onClick={() => audio.nextAyah()}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                  aria-label="Next ayah"
                >
                  <SkipForward className="h-4 w-4" />
                </button>

                <button
                  onClick={() => audio.closePlayer()}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-raised hover:text-ivory"
                  aria-label="Close player"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Expandable Full Recitation & Hifz Studio (Vaul spring bottom drawer) */}
      <Drawer.Root open={audio.expanded} onOpenChange={audio.setExpanded}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-void/75 backdrop-blur-sm" />
          <Drawer.Content
            data-lenis-prevent
            className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] max-w-2xl flex-col overflow-hidden rounded-t-3xl border-t border-hairline bg-deep text-ivory shadow-dock focus:outline-none"
          >
            <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-hairline" />

            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-4 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Drawer.Title className="font-serif text-3xl leading-tight text-ivory">
                    {audio.surahName}
                  </Drawer.Title>
                  <Drawer.Description className="mt-0.5 text-sm text-muted">
                    Ayah {audio.currentAyah} of {audio.totalVerses} · {audio.reciter.name}
                  </Drawer.Description>
                </div>
                <button
                  onClick={() => audio.setExpanded(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline text-muted hover:text-ivory"
                  aria-label="Collapse studio"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrubbable timeline slider */}
              <div className="mt-6">
                <Slider.Root
                  className="relative flex h-6 w-full touch-none select-none items-center"
                  value={[audio.currentTime]}
                  max={Math.max(1, audio.duration)}
                  step={0.1}
                  onValueChange={([v]) => audio.seek(v)}
                >
                  <Slider.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-raised">
                    <Slider.Range className="absolute h-full bg-brass" />
                  </Slider.Track>
                  <Slider.Thumb
                    className="block h-4 w-4 rounded-full border-2 border-deep bg-brass shadow-brass focus:outline-none focus:ring-2 focus:ring-brass"
                    aria-label="Playback position"
                  />
                </Slider.Root>
                <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-muted">
                  <span>{formatCountdown(audio.currentTime)}</span>
                  <span>{audio.inHifzPause ? 'Pause — repeat aloud' : formatCountdown(audio.duration)}</span>
                </div>
              </div>

              {/* Primary transport */}
              <div className="mt-4 flex items-center justify-center gap-5">
                <button
                  onClick={() => audio.prevAyah()}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline text-ivory hover:border-brass/60"
                  aria-label="Previous ayah"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  onClick={() => audio.togglePlay()}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-brass text-brass-contrast shadow-brass transition-transform hover:bg-brass-strong active:scale-95"
                  aria-label={audio.isPlaying ? 'Pause' : 'Play'}
                >
                  {audio.isPlaying ? (
                    <Pause className="h-7 w-7 fill-current" />
                  ) : (
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  )}
                </button>
                <button
                  onClick={() => audio.nextAyah()}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline text-ivory hover:border-brass/60"
                  aria-label="Next ayah"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>

              {/* Playback Speed */}
              <div className="mt-7 rounded-2xl border border-hairline/70 bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Playback Speed
                  </span>
                  <span className="font-mono text-sm font-semibold text-brass">
                    {audio.speed.toFixed(audio.speed % 1 === 0 ? 1 : 2)}×
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {PLAYBACK_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      onClick={() => audio.setSpeed(spd)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 font-mono text-xs transition-colors',
                        Math.abs(audio.speed - spd) < 0.01
                          ? 'border-brass bg-brass text-brass-contrast font-semibold'
                          : 'border-hairline bg-raised/60 text-muted hover:text-ivory'
                      )}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Looping & Hifz Memorization */}
              <div className="mt-3 rounded-2xl border border-hairline/70 bg-surface p-4 space-y-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    {audio.loopMode === 'ayah' ? <Repeat1 className="h-3.5 w-3.5 text-brass" /> : <Repeat className="h-3.5 w-3.5 text-brass" />}
                    Loop Mode
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'off', label: 'Off' },
                        { id: 'ayah', label: 'Ayah' },
                        { id: 'range', label: 'A–B Range' },
                        { id: 'surah', label: 'Surah' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        onClick={() => audio.setLoopMode(m.id)}
                        className={cn(
                          'rounded-xl border px-2 py-2 text-xs font-medium transition-colors',
                          audio.loopMode === m.id
                            ? 'border-brass bg-brass text-brass-contrast'
                            : 'border-hairline bg-raised/50 text-muted hover:text-ivory'
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {audio.loopMode === 'range' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="text-xs text-muted">
                      From Ayah
                      <input
                        type="number"
                        min={1}
                        max={audio.totalVerses}
                        value={audio.rangeStart}
                        onChange={(e) => audio.setRangeBounds(Number(e.target.value) || 1, audio.rangeEnd)}
                        className="mt-1 w-full rounded-xl border border-hairline bg-raised px-3 py-2 font-mono text-sm text-ivory"
                      />
                    </label>
                    <label className="text-xs text-muted">
                      To Ayah
                      <input
                        type="number"
                        min={audio.rangeStart}
                        max={audio.totalVerses}
                        value={audio.rangeEnd}
                        onChange={(e) => audio.setRangeBounds(audio.rangeStart, Math.min(audio.totalVerses, Number(e.target.value) || audio.rangeStart))}
                        className="mt-1 w-full rounded-xl border border-hairline bg-raised px-3 py-2 font-mono text-sm text-ivory"
                      />
                    </label>
                  </div>
                )}

                {audio.loopMode !== 'off' && (
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-muted">
                      <span>Repeat Count</span>
                      <span className="font-mono text-brass">
                        Lap {audio.repeatLap} / {audio.repeatTarget === 0 ? '∞' : audio.repeatTarget}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {REPEAT_COUNTS.map((cnt) => (
                        <button
                          key={cnt}
                          onClick={() => audio.setRepeatTarget(cnt)}
                          className={cn(
                            'rounded-full border px-3 py-1 font-mono text-xs transition-colors',
                            audio.repeatTarget === cnt
                              ? 'border-brass bg-brass text-brass-contrast font-semibold'
                              : 'border-hairline bg-raised/50 text-muted hover:text-ivory'
                          )}
                        >
                          {cnt === 0 ? '∞' : `${cnt}×`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-2 text-xs text-muted">Hifz Repeat-After-Me Pause</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: '0', label: 'None' },
                        { id: '2', label: '2 sec' },
                        { id: '5', label: '5 sec' },
                        { id: 'auto', label: '1× length' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        onClick={() => audio.setHifzPauseMode(g.id)}
                        className={cn(
                          'rounded-xl border px-2 py-1.5 text-xs font-medium transition-colors',
                          audio.hifzPauseMode === g.id
                            ? 'border-sacred bg-sacred text-sacred-contrast'
                            : 'border-hairline bg-raised/50 text-muted hover:text-ivory'
                        )}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sleep Timer & Offline Cache */}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-hairline/70 bg-surface p-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-muted">
                    <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                      <Moon className="h-3.5 w-3.5 text-brass" />
                      Sleep Timer
                    </span>
                    {audio.sleepRemainingSec !== null && (
                      <span className="font-mono text-brass">{formatCountdown(audio.sleepRemainingSec)}</span>
                    )}
                    {audio.sleepAtEndOfSurah && (
                      <span className="text-brass">End of surah</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Off', val: null as number | 'surah' | null },
                      { label: '10m', val: 10 },
                      { label: '15m', val: 15 },
                      { label: '30m', val: 30 },
                      { label: 'Surah', val: 'surah' as const },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => audio.setSleepTimer(opt.val)}
                        className={cn(
                          'rounded-full border px-2.5 py-1 text-xs',
                          (opt.val === 'surah' && audio.sleepAtEndOfSurah) ||
                            (opt.val === null && audio.sleepRemainingSec === null && !audio.sleepAtEndOfSurah)
                            ? 'border-brass bg-brass/15 text-brass'
                            : 'border-hairline text-muted hover:text-ivory'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-hairline/70 bg-surface p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Offline Audio
                  </div>
                  {isOffline ? (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-sacred">
                        <Check className="h-4 w-4" /> Saved on device
                      </span>
                      <button
                        onClick={async () => {
                          await audio.deleteSurahOffline(audio.surah, audio.reciter.id);
                          toast.success(`Removed cached ${audio.surahName}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-hairline px-3 py-1 text-xs text-muted hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={isDownloading}
                      onClick={async () => {
                        const ok = await audio.downloadSurahOffline(
                          audio.surah,
                          audio.totalVerses,
                          audio.reciter.id
                        );
                        if (ok) toast.success(`Saved ${audio.surahName} (${audio.reciter.name}) offline`);
                        else toast.error('Download failed — check connection');
                      }}
                      className="mt-2 inline-flex items-center justify-center gap-2 rounded-full border border-brass/50 bg-brass/15 px-3 py-2 text-xs font-medium text-brass hover:bg-brass/25 disabled:opacity-60"
                    >
                      {isDownloading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Downloading {Math.round(audio.downloadProgress * 100)}%
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" />
                          Save {audio.surahName} offline
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Reciter Selector (12 Verified CORS-enabled reciters) */}
              <div className="mt-3 rounded-2xl border border-hairline/70 bg-surface p-4">
                <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
                  Reciter ({RECITERS.length})
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {RECITERS.map((r) => {
                    const active = r.id === audio.reciter.id;
                    return (
                      <button
                        key={r.id}
                        onClick={() => audio.setReciterById(r.id)}
                        className={cn(
                          'flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors',
                          active
                            ? 'border-brass bg-brass/15 text-ivory'
                            : 'border-hairline/60 bg-raised/40 text-muted hover:border-hairline hover:text-ivory'
                        )}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="break-words text-sm font-medium leading-snug">{r.name}</div>
                          <div className="text-[11px] text-subtle">
                            {r.style} · {r.bitrateLabel}
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-brass" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
