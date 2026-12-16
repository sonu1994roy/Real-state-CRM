import { cn } from '../utils';

export interface BarDatum {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
}

export function MetricBarList({
  items,
  className,
}: {
  items: BarDatum[];
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={cn('space-y-3', className)}>
      {items.map((item) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--pc-text)]">{item.label}</span>
              <span className="font-semibold tabular-nums text-[var(--pc-text-secondary)]">
                {item.displayValue ?? item.value}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--pc-surface-muted)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.color ?? 'var(--pc-primary)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
