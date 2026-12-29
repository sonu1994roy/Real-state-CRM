'use client';

import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[var(--pc-bg)] px-4 text-center">
      <p className="font-mono text-xs text-[var(--pc-danger)]">500 • Temporary Error</p>
      <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
        Unable to Render Page Content
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--pc-text-secondary)]">
        {error.message || 'An unexpected presentation error occurred.'}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
        >
          Retry Render
        </button>
        <Link
          href="/"
          className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-2 text-xs font-medium text-[var(--pc-text)]"
        >
          Go Home
        </Link>
      </div>
    </main>
  );
}
