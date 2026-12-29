import { PortalShell } from '@/components/PortalShell';
import { SubmitRequirementClient } from '@/components/SubmitRequirementClient';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function SubmitRequirementPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string }>;
}) {
  const [bundle, resolved] = await Promise.all([
    getPublicPortalBundle(),
    searchParams ?? Promise.resolve({} as { category?: string }),
  ]);

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: 'Corporate Services', href: '/corporate-services' },
        { label: 'Submit Property Requirement' },
      ]}
    >
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 border-b border-[var(--pc-border)] pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
            Submit Property Requirement / Request a Proposal
          </h1>
          <p className="mt-1.5 text-sm text-[var(--pc-text-secondary)]">
            Share your commercial leasing, warehouse, investment, or portfolio tender brief. Your request creates a tracked CRM record immediately.
          </p>
        </div>

        <SubmitRequirementClient defaultCategory={resolved?.category} />
      </section>
    </PortalShell>
  );
}
