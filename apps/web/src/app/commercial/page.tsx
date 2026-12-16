import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function CommercialListingsPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="Grade-A Commercial Floors & Studios"
      subtitle="Column-free corporate plates, family-office suites, and diplomatic workspaces across Mumbai and Delhi NCR."
      defaultVariant="commercial"
      breadcrumbs={[{ label: 'Commercial' }]}
    />
  );
}
