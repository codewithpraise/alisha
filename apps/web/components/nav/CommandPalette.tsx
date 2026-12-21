'use client';

import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Droplets,
  HandHeart,
  HeartHandshake,
  Landmark,
  Layers,
  ListChecks,
  MapPin,
  MoonStar,
  Scale,
  ScrollText,
  Search,
  Settings,
  Sun,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { ADHKAR_LIBRARY, CURATED_DUAS, LIFE_SITUATIONS } from '@/lib/adhkar-knowledge';
import { DEEN_TOPICS } from '@/lib/deen-topics';
import { ASMA_AL_HUSNA } from '@/lib/names-99';
import { fetchSurahMeta } from '@/lib/offline-data';
import { PRESET_LOCATIONS } from '@/lib/salah-engine';
import type { SurahMeta } from '@/lib/types';

export function CommandPalette() {
  const { searchOpen, setSearchOpen, settings, updateSettings } = useApp();
  const router = useRouter();
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);

  useEffect(() => {
    if (searchOpen && surahs.length === 0) {
      fetchSurahMeta().then(setSurahs).catch(() => {});
    }
  }, [searchOpen, surahs.length]);

  if (!searchOpen) return null;

  const go = (href: string) => {
    setSearchOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-void/70 px-4 pt-[12vh] backdrop-blur-md"
      onClick={() => setSearchOpen(false)}
    >
      <div
        data-lenis-prevent
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-hairline/80 bg-surface shadow-dock"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Search أَلِيشَا" className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-hairline/60 px-4 py-3">
            <Search className="h-4 w-4 text-brass" />
            <Command.Input
              autoFocus
              placeholder="Search surahs, adhkar, life situations, duas, pages..."
              className="w-full bg-transparent text-sm text-ivory placeholder:text-subtle focus:outline-none"
            />
            <button
              onClick={() => setSearchOpen(false)}
              className="rounded-full p-1 text-muted hover:bg-raised hover:text-ivory"
              aria-label="Close search"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Command.List data-lenis-prevent className="max-h-[60vh] overflow-y-auto overscroll-contain p-2 text-sm">
            <Command.Empty className="py-10 text-center text-muted">
              No matching result found.
            </Command.Empty>

            <Command.Group
              heading="Pages"
              className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {[
                { label: 'Today', href: '/', icon: Sun },
                { label: 'Salah & Mawqit', href: '/salah', icon: Compass },
                { label: 'Al-Qur’an (114 Surahs)', href: '/quran', icon: BookOpen },
                { label: 'Adhkar & Tasbih', href: '/dhikr', icon: HandHeart },
                { label: 'Duas (Supplications)', href: '/duas', icon: ScrollText },
                { label: 'Hadith & Tafsir Library', href: '/hadith', icon: Scale },
                { label: '99 Names of Allah (Asma al-Husna)', href: '/names', icon: MoonStar },
                { label: 'Hijri Calendar & Fast Tracker', href: '/calendar', icon: CalendarDays },
                { label: 'Deen & Life Topics (Marriage, Jinn, Jannah, Afterlife)', href: '/topics', icon: Layers },
                { label: 'History & Foundations of Islam (10 Chapters)', href: '/knowledge', icon: Landmark },
                { label: 'Women’s Purity, Hayd, Nifas & Pain Duas', href: '/purity', icon: Droplets },
                { label: 'Daily Tasks', href: '/tasks', icon: ListChecks },
                { label: 'Muhasabah & Akhlaq', href: '/muhasabah', icon: HeartHandshake },
                { label: 'Sakinah (Breathing & Tadabbur)', href: '/sakinah', icon: Wind },
                { label: 'Progress', href: '/progress', icon: TrendingUp },
                { label: 'Settings', href: '/settings', icon: Settings },
              ].map((p) => {
                const Icon = p.icon;
                return (
                  <Command.Item
                    key={p.href}
                    value={`page ${p.label}`}
                    onSelect={() => go(p.href)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-ivory data-[selected=true]:bg-raised data-[selected=true]:text-brass"
                  >
                    <Icon className="h-4 w-4 opacity-80" />
                    <span>{p.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Deen & Life Topics"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {DEEN_TOPICS.map((tp) => (
                <Command.Item
                  key={tp.id}
                  value={`topic ${tp.title} ${tp.tagline} ${tp.category}`}
                  onSelect={() => go('/topics')}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <div className="min-w-0 pr-3">
                    <div className="break-words font-medium leading-snug">{tp.title}</div>
                    <div className="break-words text-xs text-muted">{tp.category}</div>
                  </div>
                  <span className="shrink-0 font-arabic text-base text-brass">{tp.arabicTitle}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Life Situations"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {LIFE_SITUATIONS.map((sit) => (
                <Command.Item
                  key={sit.id}
                  value={`situation ${sit.label} ${sit.prompt}`}
                  onSelect={() => go(`/dhikr?situation=${sit.id}`)}
                  className="flex cursor-pointer flex-col items-start rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <span className="font-medium text-ivory">{sit.label}</span>
                  <span className="text-xs text-muted">{sit.prompt}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Adhkar & Root Insights"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {ADHKAR_LIBRARY.map((d) => (
                <Command.Item
                  key={d.id}
                  value={`dhikr ${d.transliteration} ${d.translation} ${d.rootLetters} ${d.benefitsCategory}`}
                  onSelect={() => go(`/dhikr?id=${d.id}`)}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <div className="min-w-0 pr-3">
                    <div className="break-words font-medium leading-snug">{d.transliteration}</div>
                    <div className="break-words text-xs text-muted">{d.benefitsCategory}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-brass">
                    {d.rootLetters}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="99 Names of Allah"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {ASMA_AL_HUSNA.map((n) => (
                <Command.Item
                  key={n.num}
                  value={`name ${n.num} ${n.en} ${n.meaning} ${n.cat} ${n.callUpon}`}
                  onSelect={() => go(`/names?q=${encodeURIComponent(n.en)}`)}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <div className="min-w-0 pr-3">
                    <div className="break-words font-medium leading-snug">
                      {n.num}. {n.en} — {n.meaning}
                    </div>
                  </div>
                  <span className="shrink-0 font-arabic text-base text-brass">{n.ar}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Quick Locations"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {PRESET_LOCATIONS.slice(0, 4).map((loc) => (
                <Command.Item
                  key={loc.label}
                  value={`location ${loc.label}`}
                  onSelect={() => {
                    updateSettings({ ...settings, location: { ...loc, updatedAt: new Date().toISOString() } });
                    setSearchOpen(false);
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <MapPin className="h-3.5 w-3.5 text-brass" />
                  <span>{loc.label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            {surahs.length > 0 && (
              <Command.Group
                heading="Al-Qur’an (114 Surahs)"
                className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
              >
                {surahs.map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`surah ${s.id} ${s.nameSimple} ${s.englishTitle} ${s.nameArabic}`}
                    onSelect={() => go(`/quran?surah=${s.id}`)}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 font-mono text-xs text-muted">{s.id}</span>
                      <div>
                        <div className="font-medium">{s.nameSimple}</div>
                        <div className="text-xs text-muted">
                          {s.englishTitle} · {s.versesCount} verses
                        </div>
                      </div>
                    </div>
                    <span className="font-arabic text-base text-brass">{s.nameArabic}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading="Duas"
              className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle"
            >
              {CURATED_DUAS.slice(0, 20).map((d) => (
                <Command.Item
                  key={d.id}
                  value={`dua ${d.title} ${d.translation} ${d.categoryName}`}
                  onSelect={() => go(`/duas?q=${encodeURIComponent(d.title.slice(0, 24))}`)}
                  className="flex cursor-pointer flex-col items-start rounded-xl px-3 py-2 text-ivory data-[selected=true]:bg-raised"
                >
                  <span className="font-medium">{d.title}</span>
                  <span className="text-xs text-muted">{d.sourceReference}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
