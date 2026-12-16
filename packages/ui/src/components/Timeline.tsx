import type { ReactNode } from 'react';
import { cn } from '../utils';
import { Badge, type BadgeTone } from './primitives';

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  actor: string;
  timestamp: string;
  category?: string;
  tone?: BadgeTone;
  icon?: ReactNode;
}

export function Timeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol className={cn('relative space-y-5 border-l border-[var(--pc-border-strong)] pl-6', className)}>
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[33px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-primary)]"
          >
            {item.icon ?? <span className="h-2 w-2 rounded-full bg-[var(--pc-primary)]" />}
          </span>
          <div className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--pc-text)]">{item.title}</span>
                {item.category ? (
                  <Badge tone={item.tone ?? 'neutral'}>{item.category}</Badge>
                ) : null}
              </div>
              <time className="text-xs text-[var(--pc-text-muted)]">{item.timestamp}</time>
            </div>
            {item.description ? (
              <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">{item.description}</p>
            ) : null}
            <p className="mt-1.5 text-xs text-[var(--pc-text-muted)]">By {item.actor}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
