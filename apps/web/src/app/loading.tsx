export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-10 w-64 animate-pulse rounded-[4px] bg-[var(--pc-surface-muted)]" />
      <div className="h-5 w-96 max-w-full animate-pulse rounded-[4px] bg-[var(--pc-surface-muted)]" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-80 animate-pulse rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]"
          />
        ))}
      </div>
    </div>
  );
}
