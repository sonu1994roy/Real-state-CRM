import Link from 'next/link';
import type { PublicMenuItemDto } from '@propcrm/types';

export interface PublicFooterProps {
  siteName: string;
  tagline: string;
  columns: {
    heading: string;
    links: PublicMenuItemDto[];
  }[];
  legalNotice: string;
}

export function PublicFooter({
  siteName,
  tagline,
  columns,
  legalNotice,
}: PublicFooterProps) {
  return (
    <footer className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">{siteName}</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--pc-text-secondary)]">
              {tagline}
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
            {columns.map((col) => (
              <div key={col.heading}>
                <h3 className="text-sm font-semibold text-[var(--pc-text)]">{col.heading}</h3>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-sm text-[var(--pc-text-secondary)] transition-colors hover:text-[var(--pc-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 border-t border-[var(--pc-border)] pt-6">
          <p className="text-xs leading-relaxed text-[var(--pc-text-muted)]">{legalNotice}</p>
        </div>
      </div>
    </footer>
  );
}
