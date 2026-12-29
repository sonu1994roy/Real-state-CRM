'use client';

import { useMemo, useState } from 'react';
import { formatMoney } from '@propcrm/ui';

export interface EmiCalculatorProps {
  priceMinor: number;
  currency?: string;
  isPerMonth: boolean;
  propertyTitle: string;
}

export function EmiCalculator({
  priceMinor,
  currency = 'AED',
  isPerMonth,
  propertyTitle,
}: EmiCalculatorProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);
  const [depositMonths, setDepositMonths] = useState(6);

  const calculation = useMemo(() => {
    if (isPerMonth) {
      const depositMinor = priceMinor * depositMonths;
      const annualRentMinor = priceMinor * 12;
      return {
        mode: 'lease' as const,
        depositMinor,
        annualRentMinor,
        monthlyRentMinor: priceMinor,
      };
    }

    const loanRatio = Math.max(0, 100 - downPaymentPct) / 100;
    const principalMinor = Math.round(priceMinor * loanRatio);
    const downPaymentMinor = priceMinor - principalMinor;
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let monthlyEmiMinor = 0;
    if (principalMinor > 0 && months > 0) {
      if (monthlyRate === 0) {
        monthlyEmiMinor = Math.round(principalMinor / months);
      } else {
        const factor = Math.pow(1 + monthlyRate, months);
        monthlyEmiMinor = Math.round(
          (principalMinor * monthlyRate * factor) / (factor - 1),
        );
      }
    }

    const totalPayableMinor = monthlyEmiMinor * months;
    const totalInterestMinor = Math.max(0, totalPayableMinor - principalMinor);
    const principalSharePct =
      totalPayableMinor > 0
        ? Math.round((principalMinor / totalPayableMinor) * 100)
        : 100;

    return {
      mode: 'emi' as const,
      principalMinor,
      downPaymentMinor,
      monthlyEmiMinor,
      totalInterestMinor,
      totalPayableMinor,
      principalSharePct,
    };
  }, [depositMonths, downPaymentPct, interestRate, isPerMonth, priceMinor, tenureYears]);

  if (calculation.mode === 'lease') {
    return (
      <section
        aria-label="Lease Outlay Estimator"
        className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--pc-border)] pb-4">
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
            Lease &amp; Security Deposit Estimator
          </h2>
          <span className="text-xs text-[var(--pc-text-muted)]">
            Indicative display calculation
          </span>
        </div>

        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lease-deposit-months"
              className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              <span>Security Deposit Term</span>
              <span className="tabular-nums text-[var(--pc-text)]">
                {depositMonths} Months
              </span>
            </label>
            <input
              id="lease-deposit-months"
              type="range"
              min={3}
              max={12}
              step={1}
              value={depositMonths}
              onChange={(e) => setDepositMonths(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--pc-primary)]"
            />
          </div>

          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4">
            <p className="text-xs text-[var(--pc-text-secondary)]">Refundable Deposit</p>
            <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--pc-text)]">
              {formatMoney(calculation.depositMinor, currency, { style: 'full' })}
            </p>
            <p className="mt-1 tabular-nums text-xs text-[var(--pc-text-muted)]">
              Annual rent commitment:{' '}
              {formatMoney(calculation.annualRentMinor, currency, { style: 'full' })}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Interactive Mortgage and EMI Calculator"
      className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--pc-border)] pb-4">
        <div>
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
            Mortgage &amp; EMI Estimator
          </h2>
          <p className="mt-0.5 text-xs text-[var(--pc-text-secondary)]">
            Illustrative schedule anchored to the published listing price for {propertyTitle}.
          </p>
        </div>
        <span className="tabular-nums text-xs font-medium text-[var(--pc-text)]">
          Base Price: {formatMoney(priceMinor, currency, { style: 'compact' })}
        </span>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-12">
        <div className="space-y-5 md:col-span-6">
          <div>
            <label
              htmlFor="emi-down-payment"
              className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              <span>Down Payment</span>
              <span className="tabular-nums text-[var(--pc-text)]">
                {downPaymentPct}% ({formatMoney(calculation.downPaymentMinor, currency, { style: 'compact' })})
              </span>
            </label>
            <input
              id="emi-down-payment"
              type="range"
              min={10}
              max={60}
              step={5}
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--pc-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="emi-interest-rate"
              className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              <span>Annual Interest Rate</span>
              <span className="tabular-nums text-[var(--pc-text)]">{interestRate}% p.a.</span>
            </label>
            <input
              id="emi-interest-rate"
              type="range"
              min={7}
              max={11.5}
              step={0.25}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--pc-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="emi-tenure"
              className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              <span>Repayment Tenure</span>
              <span className="tabular-nums text-[var(--pc-text)]">{tenureYears} Years</span>
            </label>
            <input
              id="emi-tenure"
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--pc-primary)]"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-5 md:col-span-6">
          <div>
            <p className="text-xs font-medium text-[var(--pc-text-secondary)]">
              Estimated Monthly EMI
            </p>
            <p
              data-testid="emi-monthly-output"
              className="mt-1 tabular-nums text-3xl font-semibold tracking-tight text-[var(--pc-primary)]"
            >
              {formatMoney(calculation.monthlyEmiMinor, currency, { style: 'full', perMonth: true })}
            </p>
          </div>

          <div className="mt-5 space-y-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--pc-border-strong)]">
              <div
                className="h-full bg-[var(--pc-primary)]"
                style={{ width: `${calculation.principalSharePct}%` }}
              />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[var(--pc-text-muted)]">Loan Principal</dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-[var(--pc-text)]">
                  {formatMoney(calculation.principalMinor, currency, { style: 'compact' })}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--pc-text-muted)]">Total Interest</dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-[var(--pc-text)]">
                  {formatMoney(calculation.totalInterestMinor, currency, { style: 'compact' })}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
