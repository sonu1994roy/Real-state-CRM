import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { PostPropertyFormView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'List or Mandate Your Property | Apex Horizon Residences',
  description: 'Submit residential, commercial, or plotted properties for verification and RERA-compliant publication.',
};

export default async function PostPropertyPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Post Property' }]}>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Owner &amp; Mandate Intake</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Submit Property for Verification
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Submissions route directly to our Property Verification queue with an automatic mandate draft in the CRM.
          </p>
        </header>
        <PostPropertyFormView bundle={bundle} />
      </div>
    </PortalShell>
  );
}
