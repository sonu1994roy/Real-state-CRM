import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { LoanEligibilityView } from '@/components/CalculatorsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Home Loan Eligibility Estimator | Apex Horizon Residences',
  description: 'Estimate borrowing eligibility in INR based on monthly income, existing obligations, and Indian FOIR norms.',
};

export default async function LoanEligibilityPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Tools' }, { label: 'Loan Eligibility' }]}
    >
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Loan Eligibility &amp; Property Budget Estimator
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Model indicative bank sanction capacity using 55% FOIR and 80% LTV benchmarks.
          </p>
        </header>
        <LoanEligibilityView />
      </div>
    </PortalShell>
  );
}
