import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { StandaloneEmiView } from '@/components/CalculatorsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Home Loan EMI Calculator (INR) | Apex Horizon Residences',
  description: 'Calculate monthly Indian Rupee home loan EMIs, principal vs interest splits, and LTV down payments.',
};

export default async function EmiCalculatorPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Tools' }, { label: 'EMI Calculator' }]}
    >
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Home Loan EMI &amp; LTV Calculator
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Indicative ₹ installment calculator in Indian numbering format (Lakh / Crore).
          </p>
        </header>
        <StandaloneEmiView />
      </div>
    </PortalShell>
  );
}
