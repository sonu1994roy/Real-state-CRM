import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '../utils';
import { Card } from './primitives';
import { SkeletonCard } from './Skeleton';

export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'positive' | 'negative' | 'neutral';
  icon?: ReactNode;
  loading?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  trend = 'neutral',
  icon,
  loading = false,
  onClick,
  className,
}: StatCardProps) {
  if (loading) {
    return <SkeletonCard />;
  }

  const trendColor =
    trend === 'positive'
      ? 'text-[var(--pc-success)]'
      : trend === 'negative'
        ? 'text-[var(--pc-danger)]'
        : 'text-[var(--pc-text-muted)]';

  const TrendIcon =
    trend === 'positive' ? ArrowUpRight : trend === 'negative' ? ArrowDownRight : Minus;

  const content = (
    <div className="flex h-full items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] leading-4 font-normal text-[var(--pc-text-muted)]">
          {label}
        </p>
        <p className="mt-1 truncate text-[24px] leading-[28px] font-semibold tabular-nums text-[var(--pc-text)]">
          {value}
        </p>
        {delta ? (
          <p className={cn('mt-0.5 inline-flex items-center gap-1 text-[12px] leading-4 font-normal', trendColor)}>
            {trend !== 'neutral' ? <TrendIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
            <span className="truncate">{delta}</span>
          </p>
        ) : null}
      </div>
      {icon ? (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] text-[var(--pc-text-secondary)] [&>svg]:h-4 [&>svg]:w-4">
          {icon}
        </div>
      ) : null}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'h-[88px] w-full text-left rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-3 shadow-none transition-colors hover:border-[var(--pc-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] cursor-pointer',
          className,
        )}
      >
        {content}
      </button>
    );
  }

  return <Card className={cn('h-[88px] px-4 py-3', className)}>{content}</Card>;
}
