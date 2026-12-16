'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../utils';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
  size?: 'sm' | 'lg';
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = 'right',
  size = 'sm',
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 flex h-full w-full flex-col border-[var(--pc-border)] bg-[var(--pc-surface)] shadow-[var(--pc-shadow-overlay)]',
          size === 'lg' ? 'max-w-[640px]' : 'max-w-[480px]',
          side === 'right' ? 'ml-auto border-l' : 'mr-auto border-r',
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--pc-border)] px-4">
          <div className="min-w-0">
            <h2 className="truncate text-[15px] leading-5 font-semibold text-[var(--pc-text)]">{title}</h2>
            {description ? (
              <p className="truncate text-[12px] leading-4 text-[var(--pc-text-muted)]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[var(--pc-text-muted)] hover:bg-[var(--pc-surface-muted)] hover:text-[var(--pc-text)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{children}</div>

        {footer ? (
          <div className="flex h-14 shrink-0 items-center justify-end gap-2 border-t border-[var(--pc-border)] px-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
