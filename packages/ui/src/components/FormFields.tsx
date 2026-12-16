'use client';

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from '../utils';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-[13px] leading-[18px] font-medium text-[var(--pc-text-secondary)]"
      >
        {label}
        {required ? (
          <span
            className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--pc-danger)] align-middle"
            aria-label="required"
          />
        ) : null}
      </label>
      {children}
      <div className="mt-1 min-h-[16px]">
        {error ? (
          <p role="alert" className="text-[12px] leading-4 font-medium text-[var(--pc-danger)]">
            {error}
          </p>
        ) : hint ? (
          <p className="text-[12px] leading-4 text-[var(--pc-text-muted)]">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

const fieldControlBase =
  'w-full rounded-[6px] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-3 text-[14px] leading-5 text-[var(--pc-text)] placeholder:text-[var(--pc-text-muted)] transition focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldControlBase, 'h-9', className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldControlBase, 'h-9 cursor-pointer', className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldControlBase, 'min-h-[84px] py-2', className)} {...props} />;
}

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
}

export function Switch({ checked, onChange, label, disabled, id }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        checked ? 'bg-[var(--pc-primary)]' : 'bg-[var(--pc-border-strong)]',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  );
}
