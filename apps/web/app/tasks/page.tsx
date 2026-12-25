'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CloudRain,
  Copy,
  Flame,
  Focus,
  LayoutTemplate,
  List,
  NotebookPen,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  Repeat,
  Search,
  SlidersHorizontal,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/lib/app-context';
import { useI18n } from '@/lib/i18n';
import { useQuranAudio } from '@/lib/quran-audio-context';
import { getPrayerLabel } from '@/lib/salah-engine';
import { addFocusMinutes, loadFocusMinutes, loadTasks, saveTasks } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { CraftSurface } from '@/components/ui/CraftSurface';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { cn, formatCountdown } from '@/lib/utils';
import type { PrayerName, TaskCategory, TaskItem, TaskPriority } from '@/lib/types';

type SmartView = 'today' | 'overdue' | 'upcoming' | 'recurring' | 'done' | 'all';
type SortMode = 'smart' | 'window' | 'due' | 'quickest' | 'manual';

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
const QUICK_DURATIONS = [10, 15, 30, 60];
const SCRATCHPAD_KEY = 'alisha_tasks_scratchpad_v1';

interface RoutineTemplate {
  id: string;
  label: string;
  subtitle: string;
  tasks: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    anchor: PrayerName | 'any';
    mins: number;
    recurring?: boolean;
    subtasks?: string[];
  }[];
}

const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'morning',
    label: 'Morning Launch',
    subtitle: 'Fajr to mid-morning rhythm',
    tasks: [
      { title: 'Morning Adhkar & short Qur’an reading', category: 'Deen', priority: 'important', anchor: 'fajr', mins: 15, recurring: true, subtasks: ['Ayat al-Kursi & 3 Quls', '1 page with translation'] },
      { title: 'Hydrate, stretch & plan Top 3 priorities', category: 'Health', priority: 'important', anchor: 'fajr', mins: 10, recurring: true },
    ],
  },
  {
    id: 'jumuah',
    label: 'Jumu’ah Reset',
    subtitle: 'Sunnah preparations for Friday',
    tasks: [
      { title: 'Ghusl, clean clothes & trim nails', category: 'Deen', priority: 'important', anchor: 'dhuhr', mins: 20, subtasks: ['Ghusl before Friday prayer', 'Trim nails & apply light scent'] },
      { title: 'Read Surah Al-Kahf & abundant Salawat', category: 'Deen', priority: 'critical', anchor: 'fajr', mins: 25, subtasks: ['Surah Al-Kahf (18)', '100× Salawat upon the Prophet ﷺ'] },
      { title: 'Du’a window before Maghrib', category: 'Deen', priority: 'important', anchor: 'asr', mins: 10 },
    ],
  },
  {
    id: 'home',
    label: 'Home & Groceries',
    subtitle: 'Quick weekly household reset',
    tasks: [
      { title: 'Kitchen, laundry & tidy desk', category: 'Home', priority: 'routine', anchor: 'asr', mins: 30, subtasks: ['Clear surfaces & sink', 'Start or fold laundry'] },
      { title: 'Grocery & essentials list run', category: 'Home', priority: 'important', anchor: 'dhuhr', mins: 40, subtasks: ['Check pantry staples', 'Fresh produce & water'] },
    ],
  },
  {
    id: 'study',
    label: 'Deep Study Block',
    subtitle: 'Distraction-free learning',
    tasks: [
      { title: '90m distraction-free study or work sprint', category: 'Study', priority: 'critical', anchor: 'dhuhr', mins: 45, subtasks: ['Silence phone & close extra tabs', 'Write 3-line summary after finishing'] },
      { title: 'Review saved notes & tomorrow’s next step', category: 'Study', priority: 'routine', anchor: 'maghrib', mins: 15 },
    ],
  },
  {
    id: 'evening',
    label: 'Evening Wind-Down',
    subtitle: 'Calm close before sleep',
    tasks: [
      { title: 'Evening Adhkar & Surah Al-Mulk', category: 'Deen', priority: 'important', anchor: 'isha', mins: 15, recurring: true, subtasks: ['Evening Adhkar', 'Surah Al-Mulk (67) or As-Sajdah'] },
      { title: 'Set tomorrow’s Top 3 & put phone away', category: 'Personal', priority: 'routine', anchor: 'isha', mins: 10, recurring: true },
    ],
  },
  {
    id: 'ramadan',
    label: 'Fasting / Ramadan Day',
    subtitle: 'Suhoor, Qur’an & Iftar checklist',
    tasks: [
      { title: 'Suhoor meal, water & fast intention', category: 'Deen', priority: 'critical', anchor: 'fajr', mins: 20, recurring: true },
      { title: 'Daily Juz / Qur’an portion', category: 'Deen', priority: 'important', anchor: 'dhuhr', mins: 30, recurring: true },
      { title: 'Pre-Iftar du’a & breaking fast calmly', category: 'Deen', priority: 'important', anchor: 'maghrib', mins: 15, recurring: true },
    ],
  },
];

function addDaysToKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function formatDueBadge(due: string | undefined, today: string): { text: string; tone: string } | null {
  if (!due) return null;
  if (due < today) {
    return { text: `Overdue · ${due.slice(5)}`, tone: 'border-danger/45 bg-danger/12 text-danger' };
  }
  if (due === today) {
    return { text: 'Today', tone: 'border-brass/45 bg-brass/12 text-brass' };
  }
  if (due === addDaysToKey(today, 1)) {
    return { text: 'Tomorrow', tone: 'border-sacred/40 bg-sacred/10 text-sacred' };
  }
  return { text: due.slice(5), tone: 'border-hairline/70 bg-raised/50 text-muted' };
}

function formatTotalDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export default function TasksPage() {
  const { mounted, dateKey, settings, updateSettings } = useApp();
  const { isUr, t } = useI18n();
  const audio = useQuranAudio();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [focusMinsToday, setFocusMinsToday] = useState(0);
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [smartView, setSmartView] = useState<SmartView>('today');
  const [catFilter, setCatFilter] = useState<TaskCategory | 'All'>('All');
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Add
  const [quickTitle, setQuickTitle] = useState('');
  const [showAddDetails, setShowAddDetails] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchpad, setScratchpad] = useState('');
  const [note, setNote] = useState('');
  const [duration, setDuration] = useState(25);
  const [priority, setPriority] = useState<TaskPriority>('important');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [anchor, setAnchor] = useState<PrayerName | 'any'>('any');
  const [dueDate, setDueDate] = useState<string>('');
  const [recurringDaily, setRecurringDaily] = useState(false);

  // Inline edit & subtasks
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<TaskItem>>({});
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  // Full-screen Focus Studio
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [focusDurationMin, setFocusDurationMin] = useState(25);
  const [customFocusMin, setCustomFocusMin] = useState('');
  const [focusBreakMode, setFocusBreakMode] = useState(false);
  const [focusRemaining, setFocusRemaining] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);
  const [rainOn, setRainOn] = useState(false);
  const rainRef = useRef<{ ctx: AudioContext; gain: GainNode; src: AudioBufferSourceNode } | null>(null);

  useEffect(() => {
    if (!mounted) return;
    setDueDate(dateKey);
    const sync = () => {
      const loaded = loadTasks();
      // Gently reset recurring daily tasks when a new day starts while keeping streaks intact!
      let rolled = false;
      const yesterday = addDaysToKey(dateKey, -1);
      const next = loaded.map((t) => {
        if (t.recurringDaily && t.completed && t.lastCompletedDate && t.lastCompletedDate < dateKey) {
          rolled = true;
          return {
            ...t,
            completed: false,
            completedAt: null,
            dueDate: dateKey,
            streak: t.lastCompletedDate === yesterday ? t.streak || 0 : 0,
            subtasks: (t.subtasks || []).map((s) => ({ ...s, done: false })),
          };
        }
        return t;
      });
      if (rolled) {
        saveTasks(next);
        setTasks(next);
      } else {
        setTasks(loaded);
      }
      setFocusMinsToday(loadFocusMinutes()[dateKey] || 0);
    };
    sync();
    try {
      setScratchpad(window.localStorage.getItem(SCRATCHPAD_KEY) || '');
    } catch {
      // ignore
    }
    window.addEventListener('alisha:tasks-changed', sync);
    return () => window.removeEventListener('alisha:tasks-changed', sync);
  }, [mounted, dateKey]);

  const updateScratchpad = (val: string) => {
    setScratchpad(val);
    try {
      window.localStorage.setItem(SCRATCHPAD_KEY, val);
    } catch {
      // ignore
    }
  };

  const focusTask = useMemo(
    () => tasks.find((t) => t.id === focusTaskId) || null,
    [tasks, focusTaskId]
  );

  // Filtered natural rainfall ambience (user-initiated only)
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
            setFocusMinsToday((m) => m + focusDurationMin);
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
    const safe = Math.max(1, Math.min(180, Math.round(mins)));
    setFocusBreakMode(isBreak);
    setFocusDurationMin(safe);
    setFocusRemaining(safe * 60);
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
      dueDate: dueDate || dateKey,
      pinned: false,
      streak: 0,
      lastCompletedDate: null,
      sortOrder: 0,
      durationMinutes: Math.max(5, Math.min(240, duration)),
      priority,
      category,
      recurringDaily,
      subtasks: [],
      completed: false,
      createdAt: new Date().toISOString(),
      isPriority: priority === 'critical',
    };
    const reindexed = [item, ...tasks].map((t, i) => ({ ...t, sortOrder: i }));
    commitTasks(reindexed);
    setQuickTitle('');
    setNote('');
    setShowAddDetails(false);
    toast.success('Task added');
  };

  const addTemplate = (tpl: RoutineTemplate) => {
    const existingTitles = new Set(tasks.filter((t) => !t.completed).map((t) => t.title.toLowerCase()));
    const fresh: TaskItem[] = [];
    tpl.tasks.forEach((tt, idx) => {
      if (existingTitles.has(tt.title.toLowerCase())) return;
      fresh.push({
        id: `tpl-${tpl.id}-${Date.now()}-${idx}`,
        title: tt.title,
        anchorPrayer: tt.anchor,
        dueDate: dateKey,
        pinned: false,
        streak: 0,
        lastCompletedDate: null,
        sortOrder: idx,
        durationMinutes: tt.mins,
        priority: tt.priority,
        category: tt.category,
        recurringDaily: Boolean(tt.recurring),
        subtasks: (tt.subtasks || []).map((st, si) => ({
          id: `st-${Date.now()}-${idx}-${si}`,
          title: st,
          done: false,
        })),
        completed: false,
        createdAt: new Date().toISOString(),
        isPriority: tt.priority === 'critical',
      });
    });
    if (fresh.length === 0) {
      toast('Those routine tasks are already on your active list');
      return;
    }
    commitTasks([...fresh, ...tasks].map((t, i) => ({ ...t, sortOrder: i })));
    toast.success(`Added ${fresh.length} task${fresh.length > 1 ? 's' : ''} from ${tpl.label}`);
  };

  const toggleDone = (id: string) => {
    commitTasks(
      tasks.map((t) => {
        if (t.id !== id) return t;
        const becomingDone = !t.completed;
        let nextStreak = t.streak || 0;
        if (t.recurringDaily) {
          if (becomingDone && t.lastCompletedDate !== dateKey) nextStreak += 1;
          else if (!becomingDone && t.lastCompletedDate === dateKey) nextStreak = Math.max(0, nextStreak - 1);
        }
        return {
          ...t,
          completed: becomingDone,
          completedAt: becomingDone ? new Date().toISOString() : null,
          lastCompletedDate: becomingDone ? dateKey : t.lastCompletedDate === dateKey ? null : t.lastCompletedDate,
          streak: nextStreak,
        };
      })
    );
  };

  const togglePin = (task: TaskItem) => {
    const pinnedCount = tasks.filter((t) => t.pinned && !t.completed).length;
    if (!task.pinned && pinnedCount >= 3) {
      toast('Top 3 Focus already has 3 pinned tasks — unpin one first to stay focused.');
      return;
    }
    commitTasks(tasks.map((t) => (t.id === task.id ? { ...t, pinned: !t.pinned } : t)));
  };

  const deferTomorrow = (task: TaskItem) => {
    const tomorrow = addDaysToKey(dateKey, 1);
    commitTasks(
      tasks.map((t) => (t.id === task.id ? { ...t, dueDate: tomorrow, pinned: false } : t))
    );
    toast.success(`Moved “${task.title.slice(0, 26)}” to Tomorrow`);
  };

  const duplicateTask = (task: TaskItem) => {
    const copy: TaskItem = {
      ...task,
      id: `task-${Date.now()}`,
      title: `${task.title} (copy)`,
      completed: false,
      completedAt: null,
      pinned: false,
      streak: 0,
      lastCompletedDate: null,
      subtasks: (task.subtasks || []).map((s, i) => ({ ...s, id: `sub-${Date.now()}-${i}`, done: false })),
      createdAt: new Date().toISOString(),
    };
    commitTasks([copy, ...tasks].map((t, i) => ({ ...t, sortOrder: i })));
    toast.success('Duplicated task');
  };

  const moveOrder = (taskId: string, dir: -1 | 1) => {
    const ordered = [...tasks].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const idx = ordered.findIndex((t) => t.id === taskId);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    setSortMode('manual');
    commitTasks(ordered.map((t, i) => ({ ...t, sortOrder: i })));
  };

  const clearCompleted = () => {
    const done = tasks.filter((t) => t.completed && !t.recurringDaily);
    if (done.length === 0) {
      toast('No non-recurring completed tasks to clear');
      return;
    }
    const prev = tasks;
    commitTasks(tasks.filter((t) => !(t.completed && !t.recurringDaily)));
    toast(`Cleared ${done.length} completed task${done.length > 1 ? 's' : ''}`, {
      action: { label: 'Undo', onClick: () => commitTasks(prev) },
    });
  };

  const removeTask = (item: TaskItem) => {
    const prev = tasks;
    commitTasks(tasks.filter((t) => t.id !== item.id));
    toast(`Deleted “${item.title.slice(0, 32)}”`, {
      action: { label: 'Undo', onClick: () => commitTasks(prev) },
    });
  };

  const toggleSubtask = (taskId: string, subId: string) => {
    commitTasks(
      tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks || []).map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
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
        t.id === taskId ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subId) } : t
      )
    );
  };

  const startEdit = (t: TaskItem) => {
    setEditingId(t.id);
    setEditDraft({
      title: t.title,
      note: t.note || '',
      dueDate: t.dueDate || dateKey,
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
              dueDate: editDraft.dueDate || undefined,
              durationMinutes: Math.max(5, Math.min(240, Number(editDraft.durationMinutes) || 25)),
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

  // Summary counts
  const overdueTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < dateKey),
    [tasks, dateKey]
  );
  const upcomingTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate && t.dueDate > dateKey),
    [tasks, dateKey]
  );
  const recurringTasks = useMemo(() => tasks.filter((t) => t.recurringDaily), [tasks]);
  const pinnedMits = useMemo(
    () => tasks.filter((t) => t.pinned && !t.completed).slice(0, 3),
    [tasks]
  );
  const doneCount = tasks.filter((t) => t.completed).length;
  const pctDone = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const remainingMinsToday = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed && (!t.dueDate || t.dueDate <= dateKey))
        .reduce((acc, t) => acc + (t.durationMinutes || 0), 0),
    [tasks, dateKey]
  );
  const clearableDoneCount = tasks.filter((t) => t.completed && !t.recurringDaily).length;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = tasks.filter((t) => {
      if (smartView === 'today' && t.dueDate && t.dueDate > dateKey) return false;
      if (smartView === 'overdue' && !( !t.completed && t.dueDate && t.dueDate < dateKey )) return false;
      if (smartView === 'upcoming' && !(!t.completed && t.dueDate && t.dueDate > dateKey)) return false;
      if (smartView === 'recurring' && !t.recurringDaily) return false;
      if (smartView === 'done' && !t.completed) return false;
      if (catFilter !== 'All' && t.category !== catFilter) return false;
      if (q) {
        const hit =
          t.title.toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.subtasks || []).some((s) => s.title.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    const prioRank: Record<TaskPriority, number> = { critical: 0, important: 1, routine: 2 };
    const winRank: Record<string, number> = { fajr: 0, dhuhr: 1, asr: 2, maghrib: 3, isha: 4, any: 5 };
    list = [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.pinned !== b.pinned && sortMode !== 'manual') return a.pinned ? -1 : 1;
      if (sortMode === 'manual') return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (sortMode === 'window') {
        return (winRank[a.anchorPrayer || 'any'] ?? 5) - (winRank[b.anchorPrayer || 'any'] ?? 5) || prioRank[a.priority] - prioRank[b.priority];
      }
      if (sortMode === 'due') {
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99') || prioRank[a.priority] - prioRank[b.priority];
      }
      if (sortMode === 'quickest') {
        return a.durationMinutes - b.durationMinutes || prioRank[a.priority] - prioRank[b.priority];
      }
      if (settings.energyMode === 'light') {
        return prioRank[a.priority] - prioRank[b.priority] || a.durationMinutes - b.durationMinutes;
      }
      if (settings.energyMode === 'focused') {
        return b.durationMinutes - a.durationMinutes || prioRank[a.priority] - prioRank[b.priority];
      }
      return prioRank[a.priority] - prioRank[b.priority];
    });
    return list;
  }, [catFilter, dateKey, searchQuery, settings.energyMode, smartView, sortMode, tasks]);

  const renderTaskCard = (t: TaskItem) => {
    const prioMeta = PRIORITIES.find((p) => p.id === (t.priority || 'important')) || PRIORITIES[1];
    const subs = t.subtasks || [];
    const subDone = subs.filter((s) => s.done).length;
    const isEditing = editingId === t.id;
    const dueBadge = formatDueBadge(t.dueDate, dateKey);

    return (
      <CraftSurface
        key={t.id}
        className={cn(
          'rounded-2xl p-4 sm:p-5 transition-opacity',
          t.completed && 'opacity-70',
          t.pinned && !t.completed && 'border-brass/60'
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
              placeholder="Note or next physical step…"
              className="h-9 w-full rounded-xl border border-hairline bg-raised/70 px-3 text-xs text-ivory focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={editDraft.dueDate || ''}
                onChange={(e) => setEditDraft((d) => ({ ...d, dueDate: e.target.value }))}
                className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
              />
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
                max={240}
                value={editDraft.durationMinutes || 25}
                onChange={(e) => setEditDraft((d) => ({ ...d, durationMinutes: Number(e.target.value) || 25 }))}
                className="h-8 w-16 rounded-lg border border-hairline bg-raised px-2 font-mono text-ivory"
              />
              <button
                type="button"
                onClick={() => setEditDraft((d) => ({ ...d, recurringDaily: !d.recurringDaily }))}
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5',
                  editDraft.recurringDaily ? 'border-sacred bg-sacred/18 text-sacred' : 'border-hairline text-muted'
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <button
                onClick={() => toggleDone(t.id)}
                className="flex w-full min-w-0 items-start gap-3 text-left sm:flex-1"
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
                    <span className={cn('text-sm font-semibold leading-snug', t.completed ? 'line-through text-muted' : 'text-ivory')}>
                      {t.title}
                    </span>
                    {t.pinned && !t.completed && (
                      <span className="rounded-full border border-brass/50 bg-brass/15 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-brass">
                        Top 3
                      </span>
                    )}
                  </div>
                  {t.note && <div className="mt-1 text-xs leading-relaxed text-muted">{t.note}</div>}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className={cn('rounded-full border px-2 py-0.5 font-medium', prioMeta.tone)}>
                      {prioMeta.label}
                    </span>
                    <span className="rounded-full border border-hairline/70 bg-raised/50 px-2 py-0.5 text-muted">
                      {t.category || 'Personal'}
                    </span>
                    {dueBadge && !t.completed && (
                      <span className={cn('rounded-full border px-2 py-0.5 font-mono', dueBadge.tone)}>
                        {dueBadge.text}
                      </span>
                    )}
                    <span className="font-mono text-subtle">{t.durationMinutes}m</span>
                    {t.recurringDaily && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-sacred">
                        <Repeat className="h-2.5 w-2.5" /> Daily
                        {(t.streak || 0) > 0 && (
                          <span className="ml-0.5 inline-flex items-center font-mono text-[10px]">
                            <Flame className="mr-0.5 h-2.5 w-2.5" />{t.streak}
                          </span>
                        )}
                      </span>
                    )}
                    {t.anchorPrayer && t.anchorPrayer !== 'any' && (
                      <span className="font-mono text-brass">· After {getPrayerLabel(t.anchorPrayer)}</span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex w-full items-center justify-between gap-1 border-t border-hairline/35 pt-2.5 sm:w-auto sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="flex items-center gap-1.5">
                  {!t.completed && (
                    <>
                      <Button variant="subtle" size="xs" onClick={() => startFocus(t)}>
                        <Focus className="h-3.5 w-3.5 text-brass" /> {isUr ? 'فوکس' : 'Focus'}
                      </Button>
                      <button
                        onClick={() => deferTomorrow(t)}
                        className="rounded-full border border-hairline/70 px-2.5 py-1 font-mono text-[10.5px] text-muted transition-colors hover:border-brass/50 hover:text-brass"
                        title="Defer to tomorrow"
                      >
                        +1d
                      </button>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  {!t.completed && (
                    <button
                      onClick={() => togglePin(t)}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                        t.pinned ? 'bg-brass/20 text-brass' : 'text-muted hover:bg-raised hover:text-brass'
                      )}
                      title={t.pinned ? 'Unpin from Top 3' : 'Pin to Top 3 Focus'}
                      aria-label={t.pinned ? 'Unpin task' : 'Pin task to Top 3'}
                    >
                      <Pin className={cn('h-3.5 w-3.5', t.pinned && 'fill-current')} />
                    </button>
                  )}
                  {sortMode === 'manual' && (
                    <>
                      <button
                        onClick={() => moveOrder(t.id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => moveOrder(t.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => duplicateTask(t)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                    title="Duplicate"
                    aria-label="Duplicate task"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => startEdit(t)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ivory"
                    aria-label="Edit task"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => removeTask(t)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-danger"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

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
                      <span className="font-mono text-[10px] text-muted">{subDone}/{subs.length}</span>
                    </div>
                    <div className="space-y-1">
                      {subs.map((s) => (
                        <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                          <button onClick={() => toggleSubtask(t.id, s.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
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
                          <button onClick={() => removeSubtask(t.id, s.id)} className="text-subtle hover:text-danger" aria-label="Remove subtask">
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
                      <Button variant="ghost" size="xs" onClick={() => addSubtask(t.id)}>Add</Button>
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
        title={t('tasks')}
        arabicWatermark="العمل"
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                showTemplates ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              <LayoutTemplate className="h-3.5 w-3.5" /> {t('routines')}
            </button>
            <button
              type="button"
              onClick={() => setShowScratchpad((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                showScratchpad ? 'border-brass bg-brass text-brass-contrast font-semibold' : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              <NotebookPen className="h-3.5 w-3.5" /> {t('notes')}
            </button>
            <div className="flex items-center gap-1 rounded-full border border-hairline bg-surface p-0.5">
              <button
                onClick={() => setView('list')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                  view === 'list' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
                )}
              >
                <List className="h-3.5 w-3.5" /> {t('list')}
              </button>
              <button
                onClick={() => setView('timeline')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                  view === 'timeline' ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted hover:text-ivory'
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> {t('salahTimeline')}
              </button>
            </div>
          </div>
        }
      />

      {/* Quick-Add Bar + One-Tap Chips */}
      <form onSubmit={handleAdd} className="instrument-card space-y-3 rounded-3xl p-4 sm:p-5">
        <div className="flex gap-2">
          <input
            id="task-quick-add"
            name="task-quick-add"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={t('taskPlaceholder')}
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
            <Plus className="h-4 w-4" /> {t('add')}
          </Button>
        </div>

        {/* Always-handy one-tap due & duration chips when typing */}
        <AnimatePresence initial={false}>
          {(showAddDetails || quickTitle.trim().length > 0) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3 overflow-hidden pt-0.5"
            >
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Calendar className="h-3.5 w-3.5 text-brass" />
                {[
                  { label: 'Today', val: dateKey },
                  { label: 'Tomorrow', val: addDaysToKey(dateKey, 1) },
                  { label: '+3d', val: addDaysToKey(dateKey, 3) },
                  { label: 'Next Wk', val: addDaysToKey(dateKey, 7) },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setDueDate(opt.val)}
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 font-medium transition-colors',
                      dueDate === opt.val ? 'border-brass bg-brass/18 text-brass' : 'border-hairline text-muted hover:text-ivory'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
                <span className="mx-1 text-hairline">·</span>
                {QUICK_DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDuration(m)}
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono transition-colors',
                      duration === m ? 'border-sacred/60 bg-sacred/14 text-sacred' : 'border-hairline text-muted hover:text-ivory'
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              {showAddDetails && (
                <>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note or starting cue"
                    className="h-10 w-full rounded-xl border border-hairline bg-raised/60 px-4 text-xs text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
                    <label className="flex items-center gap-1.5">
                      Date
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="h-8 rounded-lg border border-hairline bg-raised px-2 text-ivory"
                      />
                    </label>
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
                        max={240}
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
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Collapsible 1-Tap Everyday Routine Templates */}
      <AnimatePresence initial={false}>
        {showTemplates && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {ROUTINE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => addTemplate(tpl)}
                  className="instrument-card rounded-2xl p-4 text-left transition-colors hover:border-brass/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ivory">{tpl.label}</span>
                    <span className="rounded-full border border-brass/35 bg-brass/10 px-2 py-0.5 font-mono text-[10px] text-brass">
                      +{tpl.tasks.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{tpl.subtitle}</p>
                </button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Collapsible Quick Scratchpad */}
      <AnimatePresence initial={false}>
        {showScratchpad && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="instrument-card space-y-2 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-brass">
                  Private Quick Scratchpad (saved locally)
                </span>
                {scratchpad && (
                  <button onClick={() => updateScratchpad('')} className="text-subtle hover:text-danger">
                    Clear
                  </button>
                )}
              </div>
              <textarea
                value={scratchpad}
                onChange={(e) => updateScratchpad(e.target.value)}
                rows={4}
                placeholder="Jot groceries, errands, phone numbers, reminders, or quick brain dumps…"
                className="w-full resize-y rounded-xl border border-hairline bg-raised/60 p-3 text-sm leading-relaxed text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Progress, Time Load & Energy Pace Strip */}
      <div className="instrument-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-mono text-2xl font-semibold tabular-nums text-ivory">
              {doneCount} / {tasks.length}
            </span>
            <span className="text-xs text-muted">{pctDone}% done</span>
            <span className="text-xs text-brass">
              {formatTotalDuration(remainingMinsToday)} left today
            </span>
            {focusMinsToday > 0 && (
              <span className="text-xs text-sacred">{focusMinsToday}m focused</span>
            )}
            {overdueTasks.length > 0 && (
              <button
                onClick={() => setSmartView('overdue')}
                className="rounded-full border border-danger/45 bg-danger/12 px-2 py-0.5 text-[11px] font-medium text-danger"
              >
                {overdueTasks.length} overdue
              </button>
            )}
          </div>
          <div className="mt-2 h-1.5 max-w-md overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brass to-sacred transition-all duration-500"
              style={{ width: `${pctDone}%` }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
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

      {/* Pinned Top 3 Focus (MITs) */}
      {pinnedMits.length > 0 && smartView === 'today' && (
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-brass">
            <Pin className="h-3 w-3 fill-current" /> Top {pinnedMits.length} Focus Today
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {pinnedMits.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-brass/45 bg-brass/[0.07] px-3.5 py-2.5"
              >
                <button onClick={() => toggleDone(t.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <span className="h-4 w-4 shrink-0 rounded border border-brass/70" />
                  <span className="truncate text-xs font-semibold text-ivory">{t.title}</span>
                </button>
                <button
                  onClick={() => startFocus(t)}
                  className="shrink-0 rounded-full bg-brass px-2 py-0.5 text-[10px] font-semibold text-brass-contrast"
                >
                  Focus
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search + Sort + Smart Views + Categories */}
      <div className="space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              id="tasks-search"
              name="tasks-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('tasksSearchPlaceholder')}
              className="h-10 w-full rounded-xl border border-hairline bg-surface pl-9 pr-3 text-xs text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Sort tasks"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-10 flex-1 rounded-xl border border-hairline bg-surface px-3 text-xs text-ivory sm:flex-none"
            >
              <option value="smart">Sort: Smart Priority</option>
              <option value="window">Sort: Salah Window</option>
              <option value="due">Sort: Due Date</option>
              <option value="quickest">Sort: Quickest First</option>
              <option value="manual">Sort: Manual Order</option>
            </select>
            {clearableDoneCount > 0 && (
              <Button variant="ghost" size="xs" onClick={clearCompleted} className="shrink-0 text-muted hover:text-danger">
                Clear Done ({clearableDoneCount})
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'today', label: t('today') },
              { id: 'overdue', label: `${t('overdue')} (${overdueTasks.length})` },
              { id: 'upcoming', label: `${t('upcoming')} (${upcomingTasks.length})` },
              { id: 'recurring', label: `${t('recurring')} (${recurringTasks.length})` },
              { id: 'done', label: `${t('completed')} (${doneCount})` },
              { id: 'all', label: `${t('all')} (${tasks.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setSmartView(f.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors',
                smartView === f.id
                  ? 'border-brass bg-brass text-brass-contrast font-semibold'
                  : 'border-hairline bg-surface text-muted hover:text-ivory'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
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

      {/* Tasks Body */}
      {filtered.length === 0 ? (
        <div className="instrument-card space-y-2 rounded-2xl px-5 py-12 text-center text-sm text-muted">
          <p>No tasks match this view.</p>
          {smartView !== 'all' && (
            <button onClick={() => setSmartView('all')} className="text-xs text-brass hover:underline">
              View all tasks
            </button>
          )}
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

      {/* Full-Screen Focus Studio — 100% solid opaque portal */}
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

                <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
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
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = parseInt(customFocusMin, 10);
                      if (v > 0) {
                        setFocusPreset(v, false);
                        setCustomFocusMin('');
                      }
                    }}
                    className="inline-flex items-center"
                  >
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={customFocusMin}
                      onChange={(e) => setCustomFocusMin(e.target.value)}
                      placeholder="Custom"
                      className="h-7 w-20 rounded-full border border-hairline bg-surface px-2.5 text-center font-mono text-[11px] text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
                    />
                  </form>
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
                      strokeDashoffset={2 * Math.PI * 106 * (focusRemaining / Math.max(1, focusDurationMin * 60))}
                      className="transition-[stroke-dashoffset] duration-700 ease-linear"
                    />
                  </svg>
                  <div className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-ivory sm:text-6xl">
                    {formatCountdown(focusRemaining)}
                  </div>
                </div>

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
                        const elapsedMin = Math.max(1, Math.round((focusDurationMin * 60 - focusRemaining) / 60));
                        addFocusMinutes(dateKey, elapsedMin);
                        setFocusMinsToday((m) => m + elapsedMin);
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
