import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function LandPlotsPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="NA-Sanctioned Land & Bungalow Plots"
      subtitle="Title-verified residential estate plots with demarcated FSI and underground utility corridors."
      defaultVariant="land"
      breadcrumbs={[{ label: 'Land & Plots' }]}
    />
  );
}
