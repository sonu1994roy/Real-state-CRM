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

const intlStandardDecimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const intlStandardWholeFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export interface FormatMoneyOptions {
  style?: 'full' | 'compact';
  perMonth?: boolean;
  showDecimals?: boolean;
}

/**
 * Multi-currency formatter supporting AED (Dubai primary), USD/EUR/GBP, and INR (Lakh/Cr).
 */
export function formatMoney(
  amountMinor: number,
  currency = 'AED',
  options: FormatMoneyOptions = {},
): string {
  const code = (currency || 'AED').toUpperCase();
  if (code === 'INR') {
    return formatINR(amountMinor, options);
  }
  const { style = 'full', perMonth = false, showDecimals = false } = options;
  const major = amountMinor / 100;
  const suffix = perMonth ? '/mo' : '';
  const prefix = code === 'USD' ? '$' : code === 'EUR' ? '€' : code === 'GBP' ? '£' : `${code} `;

  if (style === 'compact') {
    const abs = Math.abs(major);
    if (abs >= 1_000_000_000) {
      return `${prefix}${intlStandardDecimalFormatter.format(major / 1_000_000_000)}B${suffix}`;
    }
    if (abs >= 1_000_000) {
      return `${prefix}${intlStandardDecimalFormatter.format(major / 1_000_000)}M${suffix}`;
    }
    if (abs >= 1_000) {
      return `${prefix}${intlStandardDecimalFormatter.format(major / 1_000)}K${suffix}`;
    }
  }

  const formatted =
    showDecimals || major % 1 !== 0
      ? new Intl.NumberFormat('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(major)
      : intlStandardWholeFormatter.format(major);
  return `${prefix}${formatted}${suffix}`;
}

export function formatMinorMoney(
  amountMinor: number,
  currency = 'AED',
  locale?: string,
): string {
  const code = (currency || 'AED').toUpperCase();
  if (code === 'INR') {
    return formatINR(amountMinor);
  }
  if (!locale) {
    return formatMoney(amountMinor, code);
  }
  const major = amountMinor / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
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
