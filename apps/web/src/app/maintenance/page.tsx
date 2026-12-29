import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Scheduled Maintenance | Apex Horizon Residences',
};

export default function MaintenancePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--pc-bg)] px-4 text-center">
      <div className="max-w-md rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-8">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--pc-primary)]">
          CMS Maintenance Mode
        </p>
        <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
          Brief Inventory Refresh Underway
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
          Our RERA price sheets and unit locks are synchronizing with PropCRM. Normal service resumes in a few minutes.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
        >
          Return to Homepage
        </Link>
      </div>
    </main>
  );
}
