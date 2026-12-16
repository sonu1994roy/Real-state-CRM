import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function RentListingsPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="Executive Leases & Rental Homes"
      subtitle="Curated furnished residences and commercial lease suites with transparent monthly rents and deposit terms."
      defaultTransaction="Rent"
      breadcrumbs={[{ label: 'Rent' }]}
    />
  );
}
