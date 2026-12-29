import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { GenericPublicFormView } from '@/components/PublicFormsViews';
import { PropertyCard } from '@/components/PropertyCard';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'NRI Private Desk & Assisted Purchase | Apex Horizon Residences',
  description: 'Virtual tours across timezones, FEMA/NRE repatriation guidance, Power of Attorney structuring, and RERA escrow.',
};

export default async function NriPage() {
  const bundle = await getPublicPortalBundle();
  const nriFeatured = bundle.listings.slice(0, 3);

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'NRI Desk' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <header className="border-b border-[var(--pc-border)] pb-6">
              <p className="text-xs font-medium text-[var(--pc-primary)]">
                Global Indian Private Client Desk
              </p>
              <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
                Seamless Indian Real Estate Ownership from Abroad
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                Live architectural walk-throughs tailored to UK, UAE, Singapore, and US timezones, supported by FEMA compliance checklists and RERA escrow protection.
              </p>
            </header>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: '1. Timezone-Synced Live Video Tours',
                  detail: 'Walk through the exact floor plate and view corridor with an advisor on-site.',
                },
                {
                  title: '2. NRE / NRO Payment & Repatriation',
                  detail: 'Dedicated banking coordination for FEMA-compliant booking and allotment.',
                },
                {
                  title: '3. Power of Attorney Structuring',
                  detail: 'Pre-vetted POA templates for consulate attestation without travel delays.',
                },
                {
                  title: '4. Post-Handover Leasing Management',
                  detail: 'Corporate tenant placement and quarterly yield statements inside Customer Portal.',
                },
              ].map((step) => (
                <div
                  key={step.title}
                  className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5"
                >
                  <h2 className="font-semibold text-[var(--pc-text)]">{step.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>

            <section>
              <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                NRI-Preferred Blue-Chip Residences
              </h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-3">
                {nriFeatured.map((item) => (
                  <PropertyCard key={item.id} listing={item} />
                ))}
              </div>
            </section>
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-4">
              <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                Book an Overseas Virtual Consultation
              </h2>
              <GenericPublicFormView
                formKind="nri"
                submitLabel="Request NRI Desk Callback"
                cities={bundle.cities.map((c) => c.name)}
                requestOptions={[
                  'Singapore / APAC (SGT)',
                  'Dubai / MENA (GST)',
                  'London / Europe (GMT)',
                  'New York / US East (EST)',
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
