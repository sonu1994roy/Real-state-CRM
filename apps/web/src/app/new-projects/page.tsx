import { ListingDirectoryView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function NewProjectsDirectoryPage() {
  const bundle = await getPublicPortalBundle();
  return (
    <ListingDirectoryView
      bundle={bundle}
      title="New Launches & Developer Residences"
      subtitle="Direct-from-developer inventory synced live with tower availability and RERA possession schedules."
      defaultVariant="builder_unit"
      breadcrumbs={[{ label: 'New Projects' }]}
    />
  );
}
