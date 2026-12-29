import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { GenericPublicFormView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact Our Offices | The Castle & Nest Properties',
  description: 'Reach our property advisory offices in Dubai and regional hubs.',
};

export default async function ContactPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Contact Us' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Regional Advisory Lounges
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            Visit any city desk for developer floor-plate models, mandate agreements, or escrow consultations.
          </p>
        </header>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {bundle.offices.map((office) => (
              <div
                key={`${office.city}-${office.name}`}
                className="flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5"
              >
                <div>
                  <p className="text-xs font-medium text-[var(--pc-primary)]">{office.city}</p>
                  <h2 className="mt-1 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">{office.name}</h2>
                  <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pc-primary)]" aria-hidden="true" />
                    <span>{office.address}</span>
                  </p>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-[var(--pc-border)] pt-3 text-xs text-[var(--pc-text)]">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[var(--pc-text-muted)]" aria-hidden="true" />
                    <span>{office.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[var(--pc-text-muted)]" aria-hidden="true" />
                    <span>{office.email}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[var(--pc-text-muted)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{office.hours}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <h2 className="mb-4 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
              Direct Concierge Desk
            </h2>
            <GenericPublicFormView
              formKind="contact"
              submitLabel="Send Message to Desk"
              cities={bundle.cities.map((c) => c.name)}
            />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
