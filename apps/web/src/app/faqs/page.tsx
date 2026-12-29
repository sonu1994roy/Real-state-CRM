import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { FaqsDirectoryView } from '@/components/EditorialContentViews';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | Apex Horizon Residences',
  description: 'RERA escrow verification, NRI FEMA guidance, booking cancellation terms, and DPDP consent answers.',
};

export default async function FaqsPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'FAQs' }]}>
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: bundle.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }}
      />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Clear, RERA-aligned answers maintained by our Compliance and Advisory teams.
          </p>
        </header>
        <FaqsDirectoryView faqs={bundle.faqs} />
      </div>
    </PortalShell>
  );
}
