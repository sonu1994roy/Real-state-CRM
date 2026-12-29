import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { TrackSubmissionView } from '@/components/TrackSubmissionView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Track Owner Property Submission | Apex Horizon Residences',
  description: 'Monitor verification progress, field inspection, correction requests, and publication status.',
};

export default async function TrackSubmissionPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Post Property', href: '/post-property' }, { label: 'Track Submission' }]}
    >
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Owner Verification Portal</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Track Your Property Verification Status
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Properties enter verification before becoming public verified inventory. Track every milestone here.
          </p>
        </header>
        <TrackSubmissionView initialCode={sp.code ?? ''} />
      </div>
    </PortalShell>
  );
}
