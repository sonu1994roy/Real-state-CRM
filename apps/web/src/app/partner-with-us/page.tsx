import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { PartnerWithUsFormView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Channel Partner Registration | Apex Horizon Residences',
  description: 'Apply for RERA-verified channel partner accreditation, lead protection windows, and automated payout statements.',
};

export default async function PartnerWithUsPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Partner With Us' }]}>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">RERA Channel Partner Network</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Broker &amp; Channel Partner Accreditation
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Onboard with KYC and State RERA registration to register protected client leads and track slab payouts.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            {[
              {
                title: '30-Day Lead Protection Window',
                body: 'Client registrations lock timestamp attribution across web, walk-in, and broker desks.',
              },
              {
                title: 'Transparent Slab Commissions',
                body: 'Tiered builder slabs plus TDS statement exports once token booking clears.',
              },
              {
                title: 'White-Label Collateral',
                body: 'Instant access to co-branded RERA floor plans and availability snapshots.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4"
              >
                <h2 className="text-sm font-semibold text-[var(--pc-text)]">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                  {item.body}
                </p>
              </div>
            ))}

            <div className="rounded-[4px] border border-[var(--pc-primary)]/40 bg-[var(--pc-primary-soft)]/35 p-4">
              <h2 className="text-sm font-semibold text-[var(--pc-text)]">
                Technology &amp; AI Platform RFPs
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                Are you a PropTech firm, AI developer, or enterprise CRM integrator responding to a Castle &amp; Nest tender?
              </p>
              <Link
                href="/rfp"
                className="mt-2.5 inline-block text-xs font-semibold text-[var(--pc-primary)] hover:underline"
              >
                View Open RFPs &amp; Submit Proposal →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <PartnerWithUsFormView bundle={bundle} />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
