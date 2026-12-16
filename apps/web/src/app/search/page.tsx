import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function GlobalSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string }>;
}) {
  const sp = await searchParams;
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="Search Portfolio"
      subtitle="Filter across verified residences, developer launches, commercial suites, and sanctioned land parcels."
      defaultCity={sp.city ?? 'All Cities'}
      initialKeyword={sp.q ?? ''}
      breadcrumbs={[{ label: 'Search' }]}
    />
  );
}
