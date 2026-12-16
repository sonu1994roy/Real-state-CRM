import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function BuyListingsPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="Residences & Estates for Sale"
      subtitle="RERA-registered builder allocations and verified resale mandates priced transparently in ₹."
      defaultTransaction="Buy"
      breadcrumbs={[{ label: 'Buy' }]}
    />
  );
}
