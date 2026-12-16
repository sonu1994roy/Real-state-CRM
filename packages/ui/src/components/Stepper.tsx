import { Check } from 'lucide-react';
import { cn } from '../utils';

export interface StepItem {
  id: string;
  label: string;
  description?: string;
}

export interface StepperProps {
  steps: StepItem[];
  currentStepIndex: number;
  onStepClick?: (index: number) => void;
  className?: string;
}

export function Stepper({ steps, currentStepIndex, onStepClick, className }: StepperProps) {
  return (
    <nav aria-label="Progress steps" className={cn('w-full', className)}>
      <ol className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {steps.map((step, index) => {
          const completed = index < currentStepIndex;
          const active = index === currentStepIndex;
          return (
            <li
              key={step.id}
              className="flex flex-1 items-center gap-3"
              aria-current={active ? 'step' : undefined}
            >
              <button
                type="button"
                disabled={!onStepClick}
                onClick={() => onStepClick?.(index)}
                className={cn(
                  'flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] rounded',
                  onStepClick ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                    completed && 'bg-[var(--pc-success)] text-white',
                    active && 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]',
                    !completed &&
                      !active &&
                      'border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] text-[var(--pc-text-muted)]',
                  )}
                >
                  {completed ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                </span>
                <span>
                  <span
                    className={cn(
                      'block text-xs font-semibold',
                      active ? 'text-[var(--pc-text)]' : 'text-[var(--pc-text-secondary)]',
                    )}
                  >
                    {step.label}
                  </span>
                  {step.description ? (
                    <span className="block text-[11px] text-[var(--pc-text-muted)]">
                      {step.description}
                    </span>
                  ) : null}
                </span>
              </button>
              {index < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={cn(
                    'hidden h-px flex-1 sm:block',
                    completed ? 'bg-[var(--pc-success)]' : 'bg-[var(--pc-border-strong)]',
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
