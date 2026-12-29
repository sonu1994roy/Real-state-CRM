import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { CompareView } from '@/components/CustomerPortalViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Compare Properties Side by Side | Apex Horizon Residences',
  description: 'Evaluate carpet area, pricing, possession dates, and RERA compliance across up to 3 residences.',
};

export default async function ComparePage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Compare Properties' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">Compare Residences</h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Side-by-side comparison of specifications, RERA status, and all-in ₹ pricing.
          </p>
        </header>
        <CompareView bundle={bundle} />
      </div>
    </PortalShell>
  );
}
