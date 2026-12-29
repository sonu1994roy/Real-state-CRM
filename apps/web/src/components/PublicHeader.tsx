'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PublicMenuItemDto } from '@propcrm/types';
import { Menu, X } from 'lucide-react';

export interface PublicHeaderProps {
  siteName: string;
  tagline: string;
  menus: PublicMenuItemDto[];
}

export function PublicHeader({ siteName, tagline, menus }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--pc-border)] bg-[var(--pc-bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-baseline gap-2.5 rounded-[var(--pc-radius-input)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pc-bg)]"
        >
          <span className="truncate font-semibold tracking-tight text-xl font-normal tracking-wide text-[var(--pc-text)] sm:text-2xl">
            {siteName}
          </span>
          <span className="hidden truncate border-l border-[var(--pc-border-strong)] pl-2.5 text-xs text-[var(--pc-text-secondary)] xl:inline">
            {tagline}
          </span>
        </Link>

        <nav aria-label="Primary website navigation" className="hidden items-center gap-4 lg:gap-6 md:flex">
          {menus.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="whitespace-nowrap rounded-[var(--pc-radius-input)] px-1 py-1 text-sm font-medium text-[var(--pc-text-secondary)] transition-colors hover:text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/en-ae"
            className="hidden h-9 shrink-0 whitespace-nowrap items-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-xs font-semibold text-[var(--pc-text)] transition-colors hover:bg-[var(--pc-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] md:inline-flex"
          >
            Dubai (UAE)
          </Link>
          <Link
            href="/#listings"
            className="hidden h-9 shrink-0 whitespace-nowrap items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-sm font-medium text-[var(--pc-primary-fg)] transition-colors hover:bg-[var(--pc-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pc-bg)] lg:inline-flex"
          >
            Private Advisory
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {menus.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-[var(--pc-radius-input)] px-3 py-2 text-sm font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/en-ae"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2 text-sm font-semibold text-[var(--pc-primary)] hover:bg-[var(--pc-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
            >
              Dubai (UAE) Portal
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
