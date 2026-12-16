'use client';

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../utils';

export interface KanbanColumn<T> {
  id: string;
  title: string;
  accentColor?: string;
  items: T[];
}

export interface KanbanBoardProps<T> {
  columns: KanbanColumn<T>[];
  itemKey: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onMoveItem?: (itemId: string, targetColumnId: string) => void;
  className?: string;
}

export function KanbanBoard<T>({
  columns,
  itemKey,
  renderCard,
  onMoveItem,
  className,
}: KanbanBoardProps<T>) {
  const [draggingId, setDraggingId] = useState<string | null>(null);

  return (
    <div
      className={cn('flex gap-4 overflow-x-auto pb-2', className)}
      role="region"
      aria-label="Pipeline Kanban Board"
    >
      {columns.map((col, colIdx) => (
        <section
          key={col.id}
          aria-label={`${col.title} (${col.items.length})`}
          onDragOver={(e) => {
            if (onMoveItem) e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (draggingId && onMoveItem) {
              onMoveItem(draggingId, col.id);
              setDraggingId(null);
            }
          }}
          className="flex min-w-[270px] max-w-[310px] flex-1 flex-col rounded-[var(--pc-radius-card)] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]/60"
        >
          <header className="flex items-center justify-between border-b border-[var(--pc-border)] px-3.5 py-3">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: col.accentColor ?? 'var(--pc-primary)' }}
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-[var(--pc-text)]">{col.title}</h3>
            </div>
            <span className="rounded-full bg-[var(--pc-surface)] px-2 py-0.5 text-xs font-medium text-[var(--pc-text-secondary)]">
              {col.items.length}
            </span>
          </header>

          <div className="flex flex-1 flex-col gap-2.5 p-2.5">
            {col.items.length === 0 ? (
              <div className="rounded-[var(--pc-radius-input)] border border-dashed border-[var(--pc-border-strong)] p-4 text-center text-xs text-[var(--pc-text-muted)]">
                No items in {col.title}
              </div>
            ) : (
              col.items.map((item) => {
                const id = itemKey(item);
                const prevCol = colIdx > 0 ? columns[colIdx - 1] : undefined;
                const nextCol = colIdx < columns.length - 1 ? columns[colIdx + 1] : undefined;
                return (
                  <div
                    key={id}
                    draggable={Boolean(onMoveItem)}
                    onDragStart={() => setDraggingId(id)}
                    onDragEnd={() => setDraggingId(null)}
                    className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-3 shadow-xs transition hover:border-[var(--pc-primary)]"
                  >
                    {renderCard(item)}
                    {onMoveItem ? (
                      <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-[var(--pc-border)] pt-2">
                        <button
                          type="button"
                          disabled={!prevCol}
                          aria-label={prevCol ? `Move to ${prevCol.title}` : 'At first stage'}
                          onClick={() => prevCol && onMoveItem(id, prevCol.id)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={!nextCol}
                          aria-label={nextCol ? `Move to ${nextCol.title}` : 'At final stage'}
                          onClick={() => nextCol && onMoveItem(id, nextCol.id)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
