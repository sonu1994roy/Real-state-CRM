import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { RfpDirectoryClient } from '@/components/RfpPortalClient';
import { getPublicPortalBundle, getPublicRfps } from '@/lib/publicApi';

export default async function PublicRfpIndexPage() {
  const [bundle, rfps] = await Promise.all([getPublicPortalBundle(), getPublicRfps()]);

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Partnerships & RFP Portal' }]}>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--pc-border)] pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
              Request for Proposals (RFP)
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
              Open real-estate leasing, warehousing, management, and PropTech tenders with direct vendor proposal intake.
            </p>
          </div>
          <Link
            href="/submit-requirement"
            className="inline-flex h-9 items-center justify-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-4 text-sm font-medium text-[var(--pc-text)] hover:bg-[var(--pc-bg)]"
          >
            Submit Your Property Requirement
          </Link>
        </div>

        <RfpDirectoryClient rfps={rfps} />
      </section>
    </PortalShell>
  );
}
