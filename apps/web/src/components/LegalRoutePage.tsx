import { notFound } from 'next/navigation';
import type { PublicLegalPageDto } from '@propcrm/types';
import { PortalShell } from './PortalShell';
import { LegalDocumentView } from './EditorialContentViews';
import { getPublicLegalPage, getPublicPortalBundle } from '@/lib/publicApi';
import type { ReactNode } from 'react';

export async function LegalRoutePage({
  slug,
  childrenAfter,
}: {
  slug: PublicLegalPageDto['slug'];
  childrenAfter?: ReactNode;
}) {
  const [bundle, page] = await Promise.all([
    getPublicPortalBundle(),
    getPublicLegalPage(slug),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: page.title }]}>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <LegalDocumentView page={page} />
        {childrenAfter}
      </div>
    </PortalShell>
  );
}
