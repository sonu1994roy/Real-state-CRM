import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { CareersListView } from '@/components/CareersListView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Careers | Apex Horizon Residences',
  description: 'Join our private client advisory, RERA compliance, and architectural marketing teams.',
};

export default async function CareersPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Careers' }]}>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Open Positions</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Build the Standard for Indian Real Estate
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Roles across private wealth real estate advisory, RERA compliance, and customer experience.
          </p>
        </header>
        <CareersListView roles={bundle.careers} />
      </div>
    </PortalShell>
  );
}
