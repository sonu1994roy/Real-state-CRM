import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { CustomerAuthView } from '@/components/CustomerPortalViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Register Customer Account | Apex Horizon Residences',
};

export default async function RegisterPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Register' }]}>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <CustomerAuthView mode="register" />
      </div>
    </PortalShell>
  );
}
