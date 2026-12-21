'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CloudRain,
  Focus,
  List,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { getPrayerLabel } from '@/lib/salah-engine';
import { addFocusMinutes, loadTasks, saveTasks } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, formatCountdown } from '@/lib/utils';
import type { PrayerName, TaskCategory, TaskItem, TaskPriority } from '@/lib/types';

const PRIORITIES: { id: TaskPriority; label: string; tone: string }[] = [
  { id: 'critical', label: 'Critical', tone: 'border-danger/45 bg-danger/12 text-danger' },
  { id: 'important', label: 'Important', tone: 'border-brass/45 bg-brass/12 text-brass' },
  { id: 'routine', label: 'Routine', tone: 'border-hairline bg-raised/60 text-muted' },
];

const CATEGORIES: TaskCategory[] = ['Deen', 'Work', 'Study', 'Health', 'Home', 'Personal'];

const ANCHOR_ORDER: (PrayerName | 'any')[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'any'];
const ANCHOR_LABEL: Record<PrayerName | 'any', string> = {
  fajr: 'After Fajr',
  dhuhr: 'After Dhuhr',
  asr: 'After Asr',
  maghrib: 'After Maghrib',
  isha: 'After Isha',
  any: 'Anytime',
};

const FOCUS_DURATIONS = [15, 25, 45, 60];

export default function TasksPage() {
  const { mounted, dateKey, settings, updateSettings } = useApp();
  const audio = useQuranAudio();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [catFilter, setCatFilter] = useState<TaskCategory | 'All'>('All');

  // Quick add
  const [quickTitle, setQuickTitle] = useState('');
  const [showAddDetails, setShowAddDetails] = useState(false);
  const [note, setNote] = useState('');
  const [duration, setDuration] = useState(25);
  const [priority, setPriority] = useState<TaskPriority>('important');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [anchor, setAnchor] = useState<PrayerName | 'any'>('any');
  const [recurringDaily, setRecurringDaily] = useState(false);

  // Inline edit & subtask creation
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<TaskItem>>({});
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  // Full-screen Focus Studio
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [focusDurationMin, setFocusDurationMin] = useState(25);
  const [focusBreakMode, setFocusBreakMode] = useState(false);
  const [focusRemaining, setFocusRemaining] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);
  const [rainOn, setRainOn] = useState(false);
  const rainRef = useRef<{ ctx: AudioContext; gain: GainNode; src: AudioBufferSourceNode } | null>(null);

  useEffect(() => {
    if (!mounted) return;
    const sync = () => setTasks(loadTasks());
    sync();
    window.addEventListener('alisha:tasks-changed', sync);
    return () => window.removeEventListener('alisha:tasks-changed', sync);
  }, [mounted]);

  const focusTask = useMemo(
    () => tasks.find((t) => t.id === focusTaskId) || null,
    [tasks, focusTaskId]
  );

  // Gentle Web Audio filtered natural rain ambience (zero buzzwords, user-initiated)
  const stopRain = () => {
    if (rainRef.current) {
      try {
        rainRef.current.src.stop();
        rainRef.current.ctx.close();
      } catch {
        // ignore
      }
      rainRef.current = null;
    }
    setRainOn(false);
  };

  const toggleRain = () => {
    if (rainOn) {
      stopRain();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Pink-noise approximation for warm natural rainfall
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1150;
      const gain = ctx.createGain();
      gain.gain.value = 0.35;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      rainRef.current = { ctx, gain, src };
      setRainOn(true);
    } catch {
      toast.error('Audio ambience unavailable');
    }
  };

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
      setTimeout(() => ctx.close().catch(() => {}), 1400);
    } catch {
      // ignore
    }
  };

  useEffect(() => () => stopRain(), []);

  // Lock background scroll completely while Focus Studio portal is active
  useEffect(() => {
    if (!focusTask) return;
    const prevOverflow = document.body.style.overflow;
    const prevTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.touchAction = prevTouchAction;
    };
  }, [focusTask]);

  useEffect(() => {
    if (!focusTask || !focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemaining((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          playChime();
          if (!focusBreakMode) {
            addFocusMinutes(dateKey, focusDurationMin);
            toast.success(`Completed ${focusDurationMin}m focus session`);
          } else {
            toast.success('Break complete — ready to return');
          }
          audio.stopCompanionTimer();
          return 0;
        }
        const next = prev - 1;
        const total = focusDurationMin * 60;
        audio.updateCompanionTimer({
          title: `${formatCountdown(next)} left · ${focusBreakMode ? 'Break' : focusTask.title}`,
          subtitle: focusBreakMode ? 'أَلِيشَا · Rest Window' : 'أَلِيشَا · Focus Session',
          totalSeconds: total,
          elapsedSeconds: total - next,
        });
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [audio, dateKey, focusBreakMode, focusDurationMin, focusRunning, focusTask]);

  const startFocus = (task: TaskItem) => {
    const mins = task.durationMinutes || 25;
    const total = mins * 60;
    setFocusTaskId(task.id);
    setFocusBreakMode(false);
    setFocusDurationMin(mins);
    setFocusRemaining(total);
    setFocusRunning(true);
    audio.startCompanionTimer({
      kind: 'task',
      title: `${formatCountdown(total)} left · ${task.title}`,
      subtitle: 'أَلِيشَا · Focus Session',
      totalSeconds: total,
      elapsedSeconds: 0,
    });
  };

  const setFocusPreset = (mins: number, isBreak = false) => {
    setFocusBreakMode(isBreak);
    setFocusDurationMin(mins);
    setFocusRemaining(mins * 60);
    setFocusRunning(true);
  };

  const closeFocus = () => {
    setFocusRunning(false);
    setFocusTaskId(null);
    stopRain();
    if (audio.companion?.kind === 'task') audio.stopCompanionTimer();
  };

  const commitTasks = (next: TaskItem[]) => {
    setTasks(next);
    saveTasks(next);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const item: TaskItem = {
      id: `task-${Date.now()}`,
      title: quickTitle.trim(),
      note: note.trim() || undefined,
      anchorPrayer: anchor,
      durationMinutes: Math.max(5, Math.min(180, duration)),
      priority,
      category,
      recurringDaily,
      subtasks: [],
      completed: false,
      createdAt: new Date().toISOString(),
      isPriority: priority === 'critical',
    };
    commitTasks([item, ...tasks]);
    setQuickTitle('');
    setNote('');
    setShowAddDetails(false);
    toast.success('Task added');
  };

  const toggleDone = (id: string) => {
    commitTasks(
      tasks.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
          : t
      )
    );
  };

  const removeTask = (item: TaskItem) => {
    const prev = tasks;
    commitTasks(tasks.filter((t) => t.id !== item.id));
    toast(`Deleted “${item.title.slice(0, 32)}”`, {
      action: {
        label: 'Undo',
        onClick: () => commitTasks(prev),
      },
    });
  };

  const toggleSubtask = (taskId: string, subId: string) => {
    commitTasks(
      tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks || []).map((s) =>
                s.id === subId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      )
    );
  };

  const addSubtask = (taskId: string) => {
    const text = (subtaskDrafts[taskId] || '').trim();
    if (!text) return;
    commitTasks(
      tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...(t.subtasks || []),
                { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: text, done: false },
              ],
            }
          : t
      )
    );
    setSubtaskDrafts((p) => ({ ...p, [taskId]: '' }));
  };

  const removeSubtask = (taskId: string, subId: string) => {
    commitTasks(
      tasks.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subId) }
          : t
      )
    );
  };

  const startEdit = (t: TaskItem) => {
    setEditingId(t.id);
    setEditDraft({
      title: t.title,
      note: t.note || '',
      durationMinutes: t.durationMinutes,
      priority: t.priority,
      category: t.category,
      anchorPrayer: t.anchorPrayer || 'any',
      recurringDaily: Boolean(t.recurringDaily),
    });
  };

  const saveEdit = (id: string) => {
    if (!editDraft.title?.trim()) return;
    commitTasks(
      tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              title: editDraft.title!.trim(),
              note: editDraft.note?.trim() || undefined,
              durationMinutes: Math.max(5, Math.min(180, Number(editDraft.durationMinutes) || 25)),
              priority: editDraft.priority || 'important',
              category: editDraft.category || 'Personal',
              anchorPrayer: editDraft.anchorPrayer || 'any',
              recurringDaily: Boolean(editDraft.recurringDaily),
              isPriority: editDraft.priority === 'critical',
            }
          : t
      )
    );
    setEditingId(null);
    toast.success('Updated task');
  };

  const filtered = useMemo(() => {
    let list = tasks.filter((t) => {
      if (filter === 'pending' && t.completed) return false;
      if (filter === 'done' && !t.completed) return false;
      if (catFilter !== 'All' && t.category !== catFilter) return false;
      return true;
    });
    // Smart energy sort (non-destructive)
    const prioRank: Record<TaskPriority, number> = { critical: 0, important: 1, routine: 2 };
    list = [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (settings.energyMode === 'light') {
        return prioRank[a.priority] - prioRank[b.priority] || a.durationMinutes - b.durationMinutes;
      }
      if (settings.energyMode === 'focused') {
        return b.durationMinutes - a.durationMinutes || prioRank[a.priority] - prioRank[b.priority];
      }
      return prioRank[a.priority] - prioRank[b.priority];
    });
    return list;
  }, [catFilter, filter, settings.energyMode, tasks]);

  const doneCount = tasks.filter((t) => t.completed).length;
  const pctDone = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const renderTaskCard = (t: TaskItem) => {
    const prioMeta = PRIORITIES.find((p) => p.id === (t.priority || 'important')) || PRIORITIES[1];
    const subs = t.subtasks || [];
    const subDone = subs.filter((s) => s.done).length;
    const isEditing = editingId === t.id;

    return (
      <CraftSurface
        key={t.id}
        className={cn(
          'rounded-2xl p-4 sm:p-5 transition-opacity',
          t.completed && 'opacity-70'
        )}
      >
        {isEditing ? (
          <div className="space-y-3">
            <input
              value={editDraft.title || ''}
              onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
              className="h-10 w-full rounded-xl border border-brass/50 bg-raised px-3 text-sm text-ivory focus:outline-none"
            />
            <input
              value={editDraft.note || ''}
              onChange={(e) => setEditDraft((d) => ({ ...d, note: e.target.value }))}
              placeholder="Note…"
              className="h-9 w-full rounded-xl border border-hairline bg-raised/70 px-3 text-xs text-ivory focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={editDraft.priority || 'important'}
                onChange={(e) => setEditDraft((d) => ({ ...d, priority: e.target.value as TaskPriority }))}
                className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
              >
                {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
              <select
                value={editDraft.category || 'Personal'}
                onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value as TaskCategory }))}
                className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={editDraft.anchorPrayer || 'any'}
                onChange={(e) => setEditDraft((d) => ({ ...d, anchorPrayer: e.target.value as PrayerName | 'any' }))}
                className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
              >
                {ANCHOR_ORDER.map((a) => <option key={a} value={a}>{ANCHOR_LABEL[a]}</option>)}
              </select>
              <input
                type="number"
                min={5}
                max={180}
                value={editDraft.durationMinutes || 25}
                onChange={(e) => setEditDraft((d) => ({ ...d, durationMinutes: Number(e.target.value) || 25 }))}
                className="h-8 w-16 rounded-lg border border-hairline bg-raised px-2 font-mono text-ivory"
              />
              <button
                type="button"
                onClick={() => setEditDraft((d) => ({ ...d, recurringDaily: !d.recurringDaily }))}
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5',
                  editDraft.recurringDaily ? 'border-brass bg-brass/18 text-brass' : 'border-hairline text-muted'
                )}
              >
                <Repeat className="h-3 w-3" /> Daily
              </button>
              <div className="ml-auto flex gap-1.5">
                <Button variant="ghost" size="xs" onClick={() => setEditingId(null)}>Cancel</Button>
                <Button variant="primary" size="xs" onClick={() => saveEdit(t.id)}>Save</Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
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
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('text-sm font-semibold', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                      {t.title}
                    </span>
                  </div>
                  {t.note && <div className="mt-0.5 text-xs text-muted">{t.note}</div>}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className={cn('rounded-full border px-2 py-0.5 font-medium', prioMeta.tone)}>
                      {prioMeta.label}
                    </span>
                    <span className="rounded-full border border-hairline/70 bg-raised/50 px-2 py-0.5 text-muted">
                      {t.category || 'Personal'}
                    </span>
                    <span className="font-mono text-subtle">{t.durationMinutes}m</span>
                    {t.recurringDaily && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-sacred">
                        <Repeat className="h-2.5 w-2.5" /> Daily
                      </span>
                    )}
                    {t.anchorPrayer && t.anchorPrayer !== 'any' && (
                      <span className="font-mono text-brass">
                        · After {getPrayerLabel(t.anchorPrayer)}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <select
                  aria-label="Reassign Salah window"
                  value={t.anchorPrayer || 'any'}
                  onChange={(e) =>
                    commitTasks(
                      tasks.map((x) =>
                        x.id === t.id ? { ...x, anchorPrayer: e.target.value as PrayerName | 'any' } : x
                      )
                    )
                  }
                  className="hidden h-7 rounded-full border border-hairline/70 bg-raised px-2 text-[10px] text-muted sm:block"
                >
                  {ANCHOR_ORDER.map((a) => (
                    <option key={a} value={a}>{ANCHOR_LABEL[a]}</option>
                  ))}
                </select>
                {!t.completed && (
                  <Button variant="subtle" size="xs" onClick={() => startFocus(t)}>
                    <Focus className="h-3.5 w-3.5 text-brass" /> Focus
                  </Button>
                )}
                <button
                  onClick={() => startEdit(t)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                  aria-label="Edit task"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => removeTask(t)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-danger"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Subtasks + progress bar */}
            {(subs.length > 0 || !t.completed) && (
              <div className="ml-8 space-y-2 border-t border-hairline/40 pt-2.5">
                {subs.length > 0 && (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-raised">
                        <div
                          className="h-full rounded-full bg-brass transition-all duration-300"
                          style={{ width: `${Math.round((subDone / subs.length) * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-muted">
                        {subDone}/{subs.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {subs.map((s) => (
                        <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                          <button
                            onClick={() => toggleSubtask(t.id, s.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <span
                              className={cn(
                                'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border',
                                s.done ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                              )}
                            >
                              {s.done && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span className={cn('break-words leading-snug', s.done ? 'line-through text-subtle' : 'text-ivory/85')}>
                              {s.title}
                            </span>
                          </button>
                          <button
                            onClick={() => removeSubtask(t.id, s.id)}
                            className="text-subtle hover:text-danger"
                            aria-label="Remove subtask"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {!t.completed && (
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`subtask-input-${t.id}`}
                      name={`subtask-${t.id}`}
                      value={subtaskDrafts[t.id] || ''}
                      onChange={(e) => setSubtaskDrafts((p) => ({ ...p, [t.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSubtask(t.id);
                        }
                      }}
                      placeholder="+ Add checklist step…"
                      className="h-7 min-w-0 flex-1 rounded-lg border border-hairline/50 bg-deep/50 px-2.5 text-[11px] text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
                    />
                    {subtaskDrafts[t.id]?.trim() && (
                      <Button variant="ghost" size="xs" onClick={() => addSubtask(t.id)}>
                        Add
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CraftSurface>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <EditorialHeader
        eyebrow="Subtasks · Priorities · Salah-Window Timeline · Focus Studio"
        title="Tasks"
        arabicWatermark="العمل"
        rightSlot={
          <div className="flex items-center gap-1.5 rounded-full border border-hairline bg-surface p-1">
            <button
              onClick={() => setView('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
                view === 'list' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
              )}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => setView('timeline')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
                view === 'timeline' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Salah Timeline
            </button>
          </div>
        }
      />

      {/* Quick-Add Bar */}
      <form onSubmit={handleAdd} className="instrument-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex gap-2">
          <input
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Quick add a task (press Enter)…"
            className="h-11 min-w-0 flex-1 rounded-2xl border border-hairline bg-raised px-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
          />
          <Button
            type="button"
            variant="subtle"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-2xl"
            onClick={() => setShowAddDetails((v) => !v)}
            aria-label="Toggle task options"
          >
            <SlidersHorizontal className={cn('h-4 w-4', showAddDetails && 'text-brass')} />
          </Button>
          <Button type="submit" variant="primary" className="h-11 shrink-0 rounded-2xl px-4">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {showAddDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden space-y-3 pt-1"
            >
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note or starting cue"
                className="h-10 w-full rounded-xl border border-hairline bg-raised/60 px-4 text-xs text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
                <label className="flex items-center gap-1.5">
                  Priority
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
                  >
                    {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-1.5">
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TaskCategory)}
                    className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-1.5">
                  Window
                  <select
                    value={anchor}
                    onChange={(e) => setAnchor(e.target.value as PrayerName | 'any')}
                    className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
                  >
                    {ANCHOR_ORDER.map((a) => <option key={a} value={a}>{ANCHOR_LABEL[a]}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-1.5">
                  Mins
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value) || 25)}
                    className="h-8 w-16 rounded-lg border border-hairline bg-raised px-2 font-mono text-ivory"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setRecurringDaily((v) => !v)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-medium',
                    recurringDaily ? 'border-sacred/50 bg-sacred/14 text-sacred' : 'border-hairline text-muted'
                  )}
                >
                  <Repeat className="h-3 w-3" /> Recurring Daily
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Progress & Energy Mode */}
      <div className="instrument-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-2xl font-semibold tabular-nums text-ivory">
              {doneCount} / {tasks.length}
            </span>
            <span className="text-xs text-muted">{pctDone}% complete today</span>
          </div>
          <div className="mt-2 h-1.5 max-w-sm overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brass to-sacred transition-all duration-500"
              style={{ width: `${pctDone}%` }}
            />
          </div>
          <div className="mt-2 text-[11px] text-subtle">
            {settings.energyMode === 'light'
              ? 'Light pace — surfacing shortest & critical tasks first.'
              : settings.energyMode === 'focused'
              ? 'Focused pace — surfacing deepest work blocks first.'
              : 'Balanced pace — sorted by priority.'}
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

      {/* Status + Category Filters */}
      <div className="space-y-2">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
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
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium',
                filter === f.id
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {f.label}
            </button>
          ))}
          <span className="mx-1 self-center text-hairline">|</span>
          {(['All', ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-xs',
                catFilter === c
                  ? 'border-brass/60 bg-brass/18 text-brass font-medium'
                  : 'border-hairline/70 text-muted hover:text-ivory'
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks Body: List or Salah-Window Timeline */}
      {filtered.length === 0 ? (
        <div className="instrument-card rounded-2xl px-5 py-12 text-center text-sm text-muted">
          No tasks match this view. Add one above.
        </div>
      ) : view === 'list' ? (
        <div className="space-y-2.5">{filtered.map(renderTaskCard)}</div>
      ) : (
        <div className="space-y-5">
          {ANCHOR_ORDER.map((anchorKey) => {
            const bucket = filtered.filter((t) => (t.anchorPrayer || 'any') === anchorKey);
            if (bucket.length === 0) return null;
            return (
              <section key={anchorKey} className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="h-[1px] w-6 bg-brass/65" />
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brass">
                    {ANCHOR_LABEL[anchorKey]}
                  </h3>
                  <span className="text-[11px] text-subtle">({bucket.length})</span>
                </div>
                <div className="space-y-2.5 border-l border-brass/25 pl-4">{bucket.map(renderTaskCard)}</div>
              </section>
            );
          })}
        </div>
      )}

      {/* Full-Screen Focus Studio — Portaled to document.body with 100% opaque surface */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {focusTask && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                data-lenis-prevent
                role="dialog"
                aria-modal="true"
                aria-label={focusBreakMode ? 'Rest Window' : `Focus Studio: ${focusTask.title}`}
                style={{ backgroundColor: 'rgb(var(--bg-rgb))' }}
                className="fixed inset-0 z-[999] flex flex-col items-center justify-center overflow-y-auto overscroll-contain px-6 py-10 text-center"
              >
                <button
                  onClick={closeFocus}
                  className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface text-muted transition-colors hover:border-brass/60 hover:text-ivory"
                  aria-label="Exit focus session"
                >
                  <X className="h-5 w-5" />
                </button>

                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-brass">
                  {focusBreakMode ? 'Rest Window' : 'Focus Studio'}
                </p>
                <h2 className="mt-2 max-w-lg break-words font-serif text-3xl leading-tight text-ivory sm:text-4xl">
                  {focusBreakMode ? 'Step away, breathe & hydrate' : focusTask.title}
                </h2>

                {/* Duration & Break Presets */}
                <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                  {FOCUS_DURATIONS.map((m) => (
                    <button
                      key={m}
                      onClick={() => setFocusPreset(m, false)}
                      className={cn(
                        'rounded-full border px-3 py-1 font-mono text-xs transition-colors',
                        !focusBreakMode && focusDurationMin === m
                          ? 'border-brass bg-brass text-brass-contrast font-semibold'
                          : 'border-hairline bg-surface text-muted hover:text-ivory'
                      )}
                    >
                      {m}m
                    </button>
                  ))}
                  <button
                    onClick={() => setFocusPreset(5, true)}
                    className={cn(
                      'rounded-full border px-3 py-1 font-mono text-xs transition-colors',
                      focusBreakMode
                        ? 'border-sacred bg-sacred text-sacred-contrast font-semibold'
                        : 'border-hairline bg-surface text-muted hover:text-ivory'
                    )}
                  >
                    5m Break
                  </button>
                  <button
                    onClick={toggleRain}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors',
                      rainOn
                        ? 'border-brass bg-brass/20 text-brass'
                        : 'border-hairline bg-surface text-muted hover:text-ivory'
                    )}
                  >
                    {rainOn ? <CloudRain className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    {rainOn ? 'Soft Rain On' : 'Soft Rain'}
                  </button>
                </div>

                <div className="relative my-7 flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
                  <svg viewBox="0 0 240 240" className="absolute inset-0 h-full w-full -rotate-90">
                    <circle cx="120" cy="120" r="106" fill="none" stroke="rgb(var(--border-rgb))" strokeOpacity="0.45" strokeWidth="4" />
                    <circle
                      cx="120"
                      cy="120"
                      r="106"
                      fill="none"
                      stroke={focusBreakMode ? 'rgb(var(--sacred-rgb))' : 'rgb(var(--accent-rgb))'}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 106}
                      strokeDashoffset={
                        2 * Math.PI * 106 * (focusRemaining / Math.max(1, focusDurationMin * 60))
                      }
                      className="transition-[stroke-dashoffset] duration-700 ease-linear"
                    />
                  </svg>
                  <div className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-ivory sm:text-6xl">
                    {formatCountdown(focusRemaining)}
                  </div>
                </div>

                {/* Live Subtasks inside Focus Studio */}
                {!focusBreakMode && (focusTask.subtasks || []).length > 0 && (
                  <div className="mb-7 w-full max-w-sm space-y-1.5 rounded-2xl border border-hairline/70 bg-surface p-3.5 text-left">
                    {(focusTask.subtasks || []).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => toggleSubtask(focusTask.id, s.id)}
                        className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-raised/60"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            s.done ? 'border-sacred bg-sacred text-sacred-contrast' : 'border-muted'
                          )}
                        >
                          {s.done && <Check className="h-3 w-3" />}
                        </span>
                        <span className={cn('break-words leading-snug', s.done ? 'line-through text-subtle' : 'text-ivory')}>
                          {s.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="primary" size="lg" onClick={() => setFocusRunning((r) => !r)}>
                    {focusRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {focusRunning ? 'Pause' : 'Resume'}
                  </Button>
                  <Button
                    variant="sacred"
                    size="lg"
                    onClick={() => {
                      if (!focusBreakMode) {
                        toggleDone(focusTask.id);
                        const elapsedMin = Math.max(
                          1,
                          Math.round((focusDurationMin * 60 - focusRemaining) / 60)
                        );
                        addFocusMinutes(dateKey, elapsedMin);
                      }
                      closeFocus();
                      toast.success(focusBreakMode ? 'Back to work' : 'Task completed');
                    }}
                  >
                    <Check className="h-4 w-4" /> {focusBreakMode ? 'Finish Break' : 'Complete Task'}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}
