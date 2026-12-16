import { PublicHomeView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function PublicHomePage() {
  const bundle = await getPublicPortalBundle();
  return <PublicHomeView bundle={bundle} />;
}
