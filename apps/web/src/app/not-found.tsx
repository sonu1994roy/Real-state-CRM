import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[var(--pc-bg)] px-4 text-center">
      <p className="font-mono text-xs text-[var(--pc-primary)]">404 • Route Not Found</p>
      <h1 className="mt-2 font-semibold tracking-tight text-5xl text-[var(--pc-text)]">
        This Residence or Page Could Not Be Located
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--pc-text-secondary)]">
        The listing may have expired, been unpublished in PropCRM, or moved via CMS redirect.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
        >
          Return Home
        </Link>
        <Link
          href="/buy"
          className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-2 text-xs font-medium text-[var(--pc-text)]"
        >
          Browse Active Residences
        </Link>
      </div>
    </main>
  );
}
