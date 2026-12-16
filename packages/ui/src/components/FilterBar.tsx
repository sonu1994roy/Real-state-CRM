'use client';

import { useState, type ReactNode } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { cn } from '../utils';
import { Button } from './primitives';

export interface QuickFilterChip {
  id: string;
  label: string;
  count?: number;
}

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  chips?: QuickFilterChip[];
  activeChipId?: string;
  onChipSelect?: (chipId: string) => void;
  advancedContent?: ReactNode;
  onReset?: () => void;
  className?: string;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  chips = [],
  activeChipId,
  onChipSelect,
  advancedContent,
  onReset,
  className,
}: FilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div
      className={cn(
        'rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 py-2 space-y-2',
        className,
      )}
    >
      <div className="flex min-h-[32px] flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] max-w-[320px] flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pc-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-8 w-full rounded-[6px] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] pl-8 pr-3 text-[13px] leading-[18px] text-[var(--pc-text)] placeholder:text-[var(--pc-text-muted)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
          />
        </div>

        {advancedContent ? (
          <Button
            variant="outline"
            size="md"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
            leftIcon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
          >
            Filters
          </Button>
        ) : null}

        {onReset ? (
          <Button
            variant="ghost"
            size="md"
            onClick={onReset}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            Reset
          </Button>
        ) : null}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick filters">
          {chips.map((chip) => {
            const active = chip.id === activeChipId;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChipSelect?.(chip.id)}
                className={cn(
                  'inline-flex h-[22px] items-center gap-1.5 rounded-full border px-2 text-[12px] leading-none font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]',
                  active
                    ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]'
                    : 'border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)]',
                )}
              >
                <span>{chip.label}</span>
                {typeof chip.count === 'number' ? (
                  <span className="tabular-nums text-[11px] opacity-80">{chip.count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {showAdvanced && advancedContent ? (
        <div className="border-t border-[var(--pc-border)] pt-2">{advancedContent}</div>
      ) : null}
    </div>
  );
}
