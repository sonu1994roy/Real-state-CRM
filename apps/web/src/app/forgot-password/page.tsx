import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { CustomerAuthView } from '@/components/CustomerPortalViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Forgot Password | Apex Horizon Residences',
};

export default async function ForgotPasswordPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Forgot Password' }]}>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <CustomerAuthView mode="forgot" />
      </div>
    </PortalShell>
  );
}
