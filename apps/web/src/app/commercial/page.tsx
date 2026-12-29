import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function CommercialListingsPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="Commercial Real Estate"
      subtitle="Grade-A offices, corporate suites, and retail investments across Dubai and key business hubs."
      defaultVariant="commercial"
      breadcrumbs={[{ label: 'Commercial' }]}
    />
  );
}
