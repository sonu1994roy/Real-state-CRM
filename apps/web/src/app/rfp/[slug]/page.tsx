import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { RfpDetailSubmitClient } from '@/components/RfpPortalClient';
import { getPublicPortalBundle, getPublicRfpBySlug } from '@/lib/publicApi';

export default async function PublicRfpDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [bundle, rfp] = await Promise.all([
    getPublicPortalBundle(),
    getPublicRfpBySlug(slug),
  ]);

  if (!rfp) {
    notFound();
  }

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: 'RFPs', href: '/rfp' },
        { label: rfp.code },
      ]}
    >
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="font-mono text-xs font-semibold text-[var(--pc-primary)]">
            {rfp.code} · Deadline {rfp.submissionDeadline.slice(0, 10)}
          </p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            {rfp.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-[var(--pc-text-secondary)]">
            {rfp.summary}
          </p>
        </header>

        <RfpDetailSubmitClient rfp={rfp} />
      </section>
    </PortalShell>
  );
}
