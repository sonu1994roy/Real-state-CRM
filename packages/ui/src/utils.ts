import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export interface FormatINROptions {
  /** 'full' -> ₹1,85,00,000 | 'compact' -> ₹1.85 Cr / ₹45 Lakh */
  style?: 'full' | 'compact';
  perMonth?: boolean;
  showDecimals?: boolean;
}

const inrFullFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(amountMinor: number, options: FormatINROptions = {}): string {
  const { style = 'full', perMonth = false, showDecimals = false } = options;
  const major = amountMinor / 100;
  const suffix = perMonth ? '/mo' : '';

  if (style === 'compact') {
    const abs = Math.abs(major);
    if (abs >= 10_000_000) {
      return `₹${inrCompactDecimalFormatter.format(major / 10_000_000)} Cr${suffix}`;
    }
    if (abs >= 100_000) {
      return `₹${inrCompactDecimalFormatter.format(major / 100_000)} Lakh${suffix}`;
    }
  }

  const formatted =
    showDecimals || major % 1 !== 0
      ? inrDecimalFormatter.format(major)
      : inrFullFormatter.format(major);
  return `₹${formatted}${suffix}`;
}

export function formatArea(sqFt: number, unit = 'sq.ft.'): string {
  return `${inrFullFormatter.format(sqFt)} ${unit}`;
}

export function formatMinorMoney(
  amountMinor: number,
  currency = 'INR',
  locale = 'en-IN',
): string {
  if (currency === 'INR') {
    return formatINR(amountMinor);
  }
  const major = amountMinor / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  }).format(major);
}

export function hasPermission(userPermissions: string[], required?: string): boolean {
  if (!required) return true;
  if (userPermissions.includes('*:*')) return true;
  if (userPermissions.includes(required)) return true;
  const [resource] = required.split(':');
  return Boolean(resource && userPermissions.includes(`${resource}:*`));
}
