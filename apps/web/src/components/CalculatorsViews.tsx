'use client';

import { useMemo, useState } from 'react';
import { formatINR } from '@propcrm/ui';
import { EmiCalculator } from './EmiCalculator';

export function StandaloneEmiView() {
  const [priceCr, setPriceCr] = useState(2.5);
  const priceMinor = Math.round(priceCr * 10_000_000 * 100);

  return (
    <div className="space-y-6">
      <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
        <label
          htmlFor="standalone-price-cr"
          className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
        >
          <span>Property Budget</span>
          <span className="tabular-nums text-sm font-semibold text-[var(--pc-text)]">
            {formatINR(priceMinor, { style: 'compact' })} ({formatINR(priceMinor, { style: 'full' })})
          </span>
        </label>
        <input
          id="standalone-price-cr"
          type="range"
          min={0.5}
          max={20}
          step={0.25}
          value={priceCr}
          onChange={(e) => setPriceCr(Number(e.target.value))}
          className="mt-3 w-full accent-[var(--pc-primary)]"
        />
      </div>

      <EmiCalculator
        priceMinor={priceMinor}
        isPerMonth={false}
        propertyTitle="Custom Budget Estimate"
      />
    </div>
  );
}

export function LoanEligibilityView() {
  const [monthlyIncomeMajor, setMonthlyIncomeMajor] = useState(450_000);
  const [existingEmisMajor, setExistingEmisMajor] = useState(35_000);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  const summary = useMemo(() => {
    const foirRatio = 0.55;
    const eligibleMonthlyEmi = Math.max(0, monthlyIncomeMajor * foirRatio - existingEmisMajor);
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    const factor = Math.pow(1 + r, n);
    const maxLoanMajor =
      r > 0 && n > 0 ? Math.round((eligibleMonthlyEmi * (factor - 1)) / (r * factor)) : 0;
    const recommendedBudgetMajor = Math.round(maxLoanMajor / 0.8);

    return {
      eligibleMonthlyEmiMinor: Math.round(eligibleMonthlyEmi * 100),
      maxLoanMinor: maxLoanMajor * 100,
      recommendedBudgetMinor: recommendedBudgetMajor * 100,
    };
  }, [existingEmisMajor, interestRate, monthlyIncomeMajor, tenureYears]);

  return (
    <div className="grid gap-8 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 md:grid-cols-12">
      <div className="space-y-5 md:col-span-6">
        <div>
          <label
            htmlFor="le-income"
            className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
          >
            <span>Net Monthly Household Income</span>
            <span className="tabular-nums font-semibold text-[var(--pc-text)]">
              {formatINR(monthlyIncomeMajor * 100)}
            </span>
          </label>
          <input
            id="le-income"
            type="range"
            min={75000}
            max={2500000}
            step={25000}
            value={monthlyIncomeMajor}
            onChange={(e) => setMonthlyIncomeMajor(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--pc-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="le-existing"
            className="flex items-center justify-between text-xs font-medium text-[var(--pc-text-secondary)]"
          >
            <span>Existing Monthly Obligations</span>
            <span className="tabular-nums font-semibold text-[var(--pc-text)]">
              {formatINR(existingEmisMajor * 100)}
            </span>
          </label>
          <input
            id="le-existing"
            type="range"
            min={0}
            max={500000}
            step={5000}
            value={existingEmisMajor}
            onChange={(e) => setExistingEmisMajor(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--pc-primary)]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="le-rate"
              className="block text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              Bank Rate (% p.a.)
            </label>
            <input
              id="le-rate"
              type="number"
              min={6}
              max={15}
              step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value) || 8.5)}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="le-tenure"
              className="block text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              Tenure (Years)
            </label>
            <input
              id="le-tenure"
              type="number"
              min={5}
              max={30}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value) || 20)}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-6 md:col-span-6">
        <div>
          <p className="text-xs text-[var(--pc-text-secondary)]">Estimated Sanction Capacity</p>
          <p className="mt-1 tabular-nums text-3xl font-semibold text-[var(--pc-primary)]">
            {formatINR(summary.maxLoanMinor, { style: 'compact' })}
          </p>
          <p className="mt-1 tabular-nums text-xs text-[var(--pc-text-muted)]">
            {formatINR(summary.maxLoanMinor, { style: 'full' })}
          </p>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--pc-border)] pt-4 text-xs">
          <div>
            <dt className="text-[var(--pc-text-muted)]">Max Eligible EMI (55% FOIR)</dt>
            <dd className="mt-1 tabular-nums font-semibold text-[var(--pc-text)]">
              {formatINR(summary.eligibleMonthlyEmiMinor, { perMonth: true })}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--pc-text-muted)]">Target Property Budget (20% Down)</dt>
            <dd className="mt-1 tabular-nums font-semibold text-[var(--pc-text)]">
              {formatINR(summary.recommendedBudgetMinor, { style: 'compact' })}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

type AreaUnit = 'sqft' | 'sqm' | 'sqyd' | 'bigha' | 'katha' | 'cent' | 'acre';

const SQFT_FACTORS: Record<AreaUnit, { label: string; factor: number }> = {
  sqft: { label: 'Square Feet (sq.ft.)', factor: 1 },
  sqm: { label: 'Square Meters (sq.m.)', factor: 10.7639104 },
  sqyd: { label: 'Square Yards (sq.yd. / Gaj)', factor: 9 },
  bigha: { label: 'Bigha (Standard Bengal/North 14,400 sq.ft.)', factor: 14400 },
  katha: { label: 'Katha (Standard 720 sq.ft.)', factor: 720 },
  cent: { label: 'Cent (South India 435.6 sq.ft.)', factor: 435.6 },
  acre: { label: 'Acre (43,560 sq.ft.)', factor: 43560 },
};

export function AreaConverterView() {
  const [value, setValue] = useState(2400);
  const [fromUnit, setFromUnit] = useState<AreaUnit>('sqft');

  const baseSqFt = value * SQFT_FACTORS[fromUnit].factor;

  return (
    <div className="space-y-6 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="area-value"
            className="block text-xs font-medium text-[var(--pc-text-secondary)]"
          >
            Enter Measurement
          </label>
          <input
            id="area-value"
            type="number"
            min={0}
            value={value}
            onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 h-10 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="area-unit"
            className="block text-xs font-medium text-[var(--pc-text-secondary)]"
          >
            Source Unit
          </label>
          <select
            id="area-unit"
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value as AreaUnit)}
            className="mt-1.5 h-10 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            {Object.entries(SQFT_FACTORS).map(([k, meta]) => (
              <option key={k} value={k}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.entries(SQFT_FACTORS) as [AreaUnit, { label: string; factor: number }][]).map(
          ([key, meta]) => {
            const converted = baseSqFt / meta.factor;
            return (
              <div
                key={key}
                className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4"
              >
                <dt className="text-xs text-[var(--pc-text-muted)]">{meta.label}</dt>
                <dd className="mt-1 tabular-nums text-xl font-semibold text-[var(--pc-text)]">
                  {converted.toLocaleString('en-IN', { maximumFractionDigits: 3 })}
                </dd>
              </div>
            );
          },
        )}
      </dl>
    </div>
  );
}
