'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Focus, Pause, Play, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { getPrayerLabel } from '@/lib/salah-engine';
import { addFocusMinutes, loadTasks, saveTasks } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { cn, formatCountdown } from '@/lib/utils';
import type { PrayerName, TaskItem } from '@/lib/types';

export default function TasksPage() {
  const { mounted, dateKey, settings, updateSettings } = useApp();
  const audio = useQuranAudio();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [duration, setDuration] = useState(25);
  const [anchor, setAnchor] = useState<PrayerName | 'any'>('any');

  // True full-screen distraction-free focus veil
  const [focusTask, setFocusTask] = useState<TaskItem | null>(null);
  const [focusRemaining, setFocusRemaining] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    setTasks(loadTasks());
  }, [mounted]);

  useEffect(() => {
    if (!focusTask || !focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemaining((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          addFocusMinutes(dateKey, focusTask.durationMinutes);
          audio.stopCompanionTimer();
          toast.success(`Completed ${focusTask.durationMinutes}m session`);
          return 0;
        }
        const next = prev - 1;
        const total = focusTask.durationMinutes * 60;
        audio.updateCompanionTimer({
          title: `${formatCountdown(next)} left · ${focusTask.title}`,
          subtitle: 'Alisha · Focus Session',
          totalSeconds: total,
          elapsedSeconds: total - next,
        });
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [audio, dateKey, focusRunning, focusTask]);

  const startFocus = (task: TaskItem) => {
    const total = task.durationMinutes * 60;
    setFocusTask(task);
    setFocusRemaining(total);
    setFocusRunning(true);
    audio.startCompanionTimer({
      kind: 'task',
      title: `${formatCountdown(total)} left · ${task.title}`,
      subtitle: 'Alisha · Focus Session',
      totalSeconds: total,
      elapsedSeconds: 0,
    });
  };

  const closeFocus = () => {
    setFocusRunning(false);
    setFocusTask(null);
    if (audio.companion?.kind === 'task') audio.stopCompanionTimer();
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const item: TaskItem = {
      id: `task-${Date.now()}`,
      title: title.trim(),
      note: note.trim() || undefined,
      anchorPrayer: anchor,
      durationMinutes: Math.max(5, Math.min(180, duration)),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...tasks];
    setTasks(next);
    saveTasks(next);
    setTitle('');
    setNote('');
    setAdding(false);
    toast.success('Task added');
  };

  const toggleDone = (id: string) => {
    const next = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null } : t
    );
    setTasks(next);
    saveTasks(next);
  };

  const removeTask = (id: string) => {
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    saveTasks(next);
  };

  const visible = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'done') return t.completed;
    return true;
  });

  const doneCount = tasks.filter((t) => t.completed).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">
            One-step clarity anchored around Salah windows
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-none text-ivory sm:text-5xl">
            Tasks
          </h1>
        </div>
        <Button variant="primary" size="sm" onClick={() => setAdding((v) => !v)}>
          <Plus className="h-4 w-4" /> New Task
        </Button>
      </div>

      {/* Summary & Capacity Mode */}
      <div className="instrument-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-ivory">
            {doneCount} / {tasks.length} complete
          </div>
          <div className="mt-0.5 text-xs text-muted">
            {settings.energyMode === 'light'
              ? 'Light day — keep to 1–2 essential items.'
              : settings.energyMode === 'focused'
              ? 'Focused day — deep uninterrupted blocks.'
              : 'Steady pace — three clear commitments.'}
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['light', 'normal', 'focused'] as const).map((m) => (
            <button
              key={m}
              onClick={() => updateSettings({ ...settings, energyMode: m })}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs capitalize transition-colors',
                settings.energyMode === m
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline text-muted hover:text-ivory'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Add Form */}
      {adding && (
        <form onSubmit={handleAdd} className="instrument-card rounded-3xl p-5 space-y-3">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="One clear next step…"
            className="h-11 w-full rounded-xl border border-hairline bg-raised px-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note or starting cue"
            className="h-10 w-full rounded-xl border border-hairline bg-raised/60 px-4 text-xs text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-muted">
              Minutes
              <input
                type="number"
                min={5}
                max={180}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 25)}
                className="ml-2 h-9 w-20 rounded-xl border border-hairline bg-raised px-2.5 font-mono text-xs text-ivory"
              />
            </label>
            <label className="text-xs text-muted">
              Anchor
              <select
                value={anchor}
                onChange={(e) => setAnchor(e.target.value as PrayerName | 'any')}
                className="ml-2 h-9 rounded-xl border border-hairline bg-raised px-3 text-xs text-ivory"
              >
                <option value="any">Anytime</option>
                <option value="fajr">After Fajr</option>
                <option value="dhuhr">After Dhuhr</option>
                <option value="asr">After Asr</option>
                <option value="maghrib">After Maghrib</option>
                <option value="isha">After Isha</option>
              </select>
            </label>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Task
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex gap-1.5">
        {(
          [
            { id: 'all', label: `All (${tasks.length})` },
            { id: 'pending', label: `Pending (${tasks.length - doneCount})` },
            { id: 'done', label: `Completed (${doneCount})` },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium',
              filter === f.id
                ? 'border-brass bg-brass text-brass-contrast font-semibold'
                : 'border-hairline bg-surface text-muted hover:text-ivory'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Task Cards */}
      <div className="space-y-2.5">
        {visible.length === 0 ? (
          <div className="instrument-card rounded-2xl px-5 py-10 text-center text-sm text-muted">
            Nothing here right now.
          </div>
        ) : (
          visible.map((t) => (
            <div
              key={t.id}
              className={cn(
                'instrument-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5',
                t.completed && 'opacity-75'
              )}
            >
              <button
                onClick={() => toggleDone(t.id)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                    t.completed ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted hover:border-brass'
                  )}
                >
                  {t.completed && <Check className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <div className={cn('text-sm font-semibold', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                    {t.title}
                  </div>
                  {t.note && <div className="mt-0.5 text-xs text-muted">{t.note}</div>}
                  <div className="mt-1 font-mono text-[11px] text-subtle">
                    {t.durationMinutes} min
                    {t.anchorPrayer && t.anchorPrayer !== 'any' ? ` · After ${getPrayerLabel(t.anchorPrayer)}` : ''}
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                {!t.completed && (
                  <Button variant="subtle" size="xs" onClick={() => startFocus(t)}>
                    <Focus className="h-3.5 w-3.5 text-brass" /> Focus
                  </Button>
                )}
                <button
                  onClick={() => removeTask(t.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-danger"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* True Full-Screen Distraction-Free Focus Veil */}
      <AnimatePresence>
        {focusTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void px-6 text-center"
          >
            <button
              onClick={closeFocus}
              className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-muted hover:text-ivory"
              aria-label="Exit focus session"
            >
              <X className="h-5 w-5" />
            </button>

            <p className="text-xs uppercase tracking-[0.2em] text-brass">Focused Session</p>
            <h2 className="mt-3 max-w-lg font-serif text-3xl text-ivory sm:text-4xl">
              {focusTask.title}
            </h2>

            <div className="mt-10 font-mono text-7xl font-semibold tabular-nums tracking-tight text-ivory sm:text-8xl">
              {formatCountdown(focusRemaining)}
            </div>

            <div className="mt-10 flex items-center gap-3">
              <Button variant="primary" size="lg" onClick={() => setFocusRunning((r) => !r)}>
                {focusRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {focusRunning ? 'Pause' : 'Resume'}
              </Button>
              <Button
                variant="sacred"
                size="lg"
                onClick={() => {
                  toggleDone(focusTask.id);
                  const elapsedMin = Math.max(
                    1,
                    Math.round((focusTask.durationMinutes * 60 - focusRemaining) / 60)
                  );
                  addFocusMinutes(dateKey, elapsedMin);
                  closeFocus();
                  toast.success('Task completed');
                }}
              >
                <Check className="h-4 w-4" /> Done
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
