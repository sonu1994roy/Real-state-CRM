import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Home,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { SemanticToneMeta } from '../tokens';
import { cn } from '../utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-solid';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)] hover:bg-[var(--pc-primary-hover)]',
  secondary:
    'bg-[var(--pc-surface-muted)] text-[var(--pc-text)] hover:bg-[var(--pc-border)]',
  outline:
    'border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] text-[var(--pc-text)] hover:bg-[var(--pc-bg)]',
  ghost: 'bg-transparent text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)]',
  danger:
    'border border-[var(--pc-danger)] bg-[var(--pc-surface)] text-[var(--pc-danger)] hover:bg-[var(--pc-danger-soft)]',
  'danger-solid': 'bg-[var(--pc-danger)] text-white hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-[12px] leading-none gap-1.5',
  md: 'h-8 px-3 text-[13px] leading-none gap-1.5',
  lg: 'h-9 px-4 text-[14px] leading-none gap-1.5',
  icon: 'h-8 w-8 p-0',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  leftIcon,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[var(--pc-radius-input)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pc-surface)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {leftIcon ? <span className="inline-flex shrink-0 items-center [&>svg]:h-4 [&>svg]:w-4">{leftIcon}</span> : null}
      {children}
    </button>
  );
}

export function CrmTextLink({
  className,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      className={cn(
        'text-[13px] font-medium text-[var(--pc-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] rounded-sm cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const badgeToneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--pc-surface-muted)] text-[var(--pc-text-secondary)]',
  primary: 'bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]',
  success: 'bg-[var(--pc-success-soft)] text-[var(--pc-success-soft-fg)]',
  warning: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
  danger: 'bg-[var(--pc-danger-soft)] text-[var(--pc-danger-soft-fg)]',
  info: 'bg-[var(--pc-info-soft)] text-[var(--pc-info-soft-fg)]',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: ReactNode;
}

export function Badge({ tone = 'neutral', icon, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none',
        badgeToneClasses[tone],
        className,
      )}
      {...props}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      {children}
    </span>
  );
}

const semanticIcons: Record<SemanticToneMeta['iconName'], ReactNode> = {
  circle: <Circle className="h-3 w-3" aria-hidden="true" />,
  check: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
  clock: <Clock className="h-3 w-3" aria-hidden="true" />,
  alert: <AlertTriangle className="h-3 w-3" aria-hidden="true" />,
  shield: <ShieldCheck className="h-3 w-3" aria-hidden="true" />,
  award: <Award className="h-3 w-3" aria-hidden="true" />,
  lock: <Lock className="h-3 w-3" aria-hidden="true" />,
  home: <Home className="h-3 w-3" aria-hidden="true" />,
  file: <FileText className="h-3 w-3" aria-hidden="true" />,
};

export function StatusPill({
  meta,
  className,
}: {
  meta: SemanticToneMeta;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none',
        meta.className,
        className,
      )}
    >
      {semanticIcons[meta.iconName]}
      <span>{meta.label}</span>
    </span>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] shadow-none',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex min-h-[40px] items-center justify-between gap-2 border-b border-[var(--pc-border)] px-4 py-2 text-[15px] leading-5 font-semibold text-[var(--pc-text)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumb?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  badges,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('mb-4 space-y-1', className)}>
      {breadcrumb ? (
        <div className="mb-3 text-[12px] leading-4 text-[var(--pc-text-muted)]">{breadcrumb}</div>
      ) : null}
      <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] leading-[28px] font-semibold text-[var(--pc-text)]">
              {title}
            </h1>
            {badges}
          </div>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] leading-4 text-[var(--pc-text-muted)]">{subtitle}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
