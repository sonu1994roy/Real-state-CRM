import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './primitives';
import { cn } from '../utils';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--pc-radius-card)] border border-dashed border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--pc-primary-soft)] text-[var(--pc-primary)]">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-[var(--pc-text)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--pc-text-secondary)]">{description}</p>
      {actionLabel && onAction ? (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
