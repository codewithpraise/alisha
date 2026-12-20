'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface CraftTabItem<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

/**
 * Shared-element damped-spring sliding brass tab rail.
 * Eliminates harsh instant pill snaps and gives every page cohesive watchmaker polish.
 */
export function CraftTabs<T extends string>({
  items,
  value,
  onChange,
  layoutKey,
  className,
}: {
  items: readonly CraftTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutKey: string;
  className?: string;
}) {
  return (
    <div className={cn('no-scrollbar flex flex-wrap gap-1.5 pb-1', className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'relative shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'border-transparent text-brass-contrast font-semibold'
                : 'border-hairline/75 bg-surface/70 text-muted hover:border-brass/40 hover:text-ivory'
            )}
          >
            {active && (
              <motion.span
                layoutId={`craft-tab-pill-${layoutKey}`}
                transition={{ type: 'spring', stiffness: 430, damping: 36 }}
                className="absolute inset-0 rounded-full bg-brass"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className={cn('font-mono text-[10px]', active ? 'opacity-80' : 'text-subtle')}>
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
