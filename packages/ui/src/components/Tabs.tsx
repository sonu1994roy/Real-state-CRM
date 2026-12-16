'use client';

import type { ReactNode } from 'react';
import { cn } from '../utils';

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, activeId, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className={cn(
        'flex flex-wrap items-center gap-1 border-b border-[var(--pc-border)] pb-0',
        className,
      )}
    >
      {items.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]',
              active
                ? 'border-[var(--pc-primary)] text-[var(--pc-primary)]'
                : 'border-transparent text-[var(--pc-text-secondary)] hover:border-[var(--pc-border-strong)] hover:text-[var(--pc-text)]',
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span className="rounded-full bg-[var(--pc-surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--pc-text-secondary)]">
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
