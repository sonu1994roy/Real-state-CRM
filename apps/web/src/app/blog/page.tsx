import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { BlogIndexView } from '@/components/EditorialContentViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Journal & Market Intelligence | Apex Horizon Residences',
  description: 'RERA legal guides, NRI capital structuring, micro-market dispatches, and architectural notes.',
};

export default async function BlogPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Journal & Insights' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Research &amp; Perspective</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            The Architectural &amp; Advisory Journal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            Every essay is authored, approved, and published from the PropCRM Website CMS.
          </p>
        </header>
        <BlogIndexView bundle={bundle} />
      </div>
    </PortalShell>
  );
}
