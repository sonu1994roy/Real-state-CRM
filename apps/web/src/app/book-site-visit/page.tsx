import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { BookSiteVisitView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Book a Private Site Visit | Apex Horizon Residences',
  description: 'Reserve a private chauffeur-assisted viewing or live NRI video tour with an assigned advisor.',
};

export default async function BookSiteVisitPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Book Site Visit' }]}>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Private Viewings</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Schedule an In-Person or Virtual Site Visit
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Select your preferred project or mandated residence and time slot. An advisor confirms immediately in the CRM calendar.
          </p>
        </header>
        <BookSiteVisitView bundle={bundle} />
      </div>
    </PortalShell>
  );
}
