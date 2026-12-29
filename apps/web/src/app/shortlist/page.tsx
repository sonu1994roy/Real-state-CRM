import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { ShortlistView } from '@/components/CustomerPortalViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Saved Shortlist | Apex Horizon Residences',
  description: 'Review your shortlisted builder units, verified resale homes, rentals, and commercial spaces.',
};

export default async function ShortlistPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Saved Shortlist' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">Your Saved Shortlist</h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Saved residences persist locally for guests and sync when signed in.
          </p>
        </header>
        <ShortlistView bundle={bundle} />
      </div>
    </PortalShell>
  );
}
