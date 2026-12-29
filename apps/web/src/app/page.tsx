import { PublicHomeView } from '@/components/PublicHomeView';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { redirect } from 'next/navigation';

export default async function PublicHomePage() {
  if (process.env.NEXT_PUBLIC_SITE_MARKET === 'uae') redirect('/en-ae');
  const bundle = await getPublicPortalBundle();
  return <PublicHomeView bundle={bundle} />;
}
