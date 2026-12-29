import { PortalShell } from './PortalShell';
import { CustomerAccountView } from './CustomerPortalViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export async function AccountRoutePage({
  section,
  title,
}: {
  section:
    | 'overview'
    | 'enquiries'
    | 'visits'
    | 'shortlist'
    | 'searches'
    | 'documents'
    | 'payments'
    | 'profile';
  title: string;
}) {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={
        section === 'overview'
          ? [{ label: 'Account' }]
          : [{ label: 'Account', href: '/account' }, { label: title }]
      }
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-5">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">{title}</h1>
          <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">
            Customer Portal synced with PropCRM bookings, site visits, and DPDP consent ledger.
          </p>
        </header>
        <CustomerAccountView section={section} bundle={bundle} />
      </div>
    </PortalShell>
  );
}
