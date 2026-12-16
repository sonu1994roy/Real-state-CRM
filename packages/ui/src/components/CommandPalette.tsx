'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { cn } from '../utils';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon?: ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = 'Jump to a screen, lead, or action...',
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint?.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length,
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, filtered, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-[var(--pc-radius-card)] border border-[var(--pc-border)] bg-[var(--pc-surface)] shadow-[var(--pc-shadow-overlay)]">
        <div className="flex items-center gap-2 border-b border-[var(--pc-border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--pc-text-muted)]" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full bg-transparent text-sm text-[var(--pc-text)] placeholder:text-[var(--pc-text-muted)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--pc-text-muted)]">
            ESC
          </kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-[var(--pc-text-muted)]">
              No matching commands for &ldquo;{query}&rdquo;
            </li>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[var(--pc-radius-input)] px-3 py-2 text-left text-sm cursor-pointer',
                      active
                        ? 'bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]'
                        : 'text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]',
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
                      <span className="truncate font-medium">{item.label}</span>
                      <span className="rounded bg-[var(--pc-surface-muted)] px-1.5 py-0.5 text-[10px] text-[var(--pc-text-muted)]">
                        {item.group}
                      </span>
                    </div>
                    {active ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0" /> : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
