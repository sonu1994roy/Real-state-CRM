import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { getPublicPortalBundle, getPublicRfps } from '@/lib/publicApi';
import { Building2, ClipboardCheck, FileText, Handshake, ShieldCheck, Warehouse } from 'lucide-react';

export default async function CorporateServicesPage() {
  const [bundle, rfps] = await Promise.all([getPublicPortalBundle(), getPublicRfps()]);

  const streams = [
    {
      icon: Building2,
      title: 'Commercial & HQ Office Leasing RFPs',
      summary: 'Source fitted Grade-A DIFC, Business Bay, and Downtown floor plates with transparent cap-ex and service charge terms.',
      href: '/submit-requirement?category=office_space',
      cta: 'Request Office Proposals',
    },
    {
      icon: Warehouse,
      title: 'Industrial, Cold-Chain & Retail Expansion',
      summary: 'Issue structured RFQs across JAFZA, Al Quoz, and DIP for high-eave logistics hubs or flagship retail sites.',
      href: '/submit-requirement?category=warehouse',
      cta: 'Submit Warehouse / Retail Brief',
    },
    {
      icon: Handshake,
      title: 'Portfolio Marketing & Property Management',
      summary: 'Invite RERA-licensed brokerages and facility operators to tender on exclusive asset management mandates.',
      href: '/rfp',
      cta: 'View Open Tenders',
    },
    {
      icon: ShieldCheck,
      title: 'Developer Joint Ventures & Tech RFPs',
      summary: 'Evaluate capital partnerships, turnkey fit-out contractors, and enterprise PropTech vendors against weighted rubrics.',
      href: '/rfp',
      cta: 'Explore Technology & Dev RFPs',
    },
  ];

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Corporate Services & RFPs' }]}>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--pc-border)] pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
              Corporate Real Estate &amp; Procurement Desk
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
              Structured RFI, RFP, and RFQ sourcing connecting corporate tenants, landlords, developers, and RERA-licensed brokerages.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/submit-requirement"
              className="inline-flex h-10 items-center justify-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-sm font-medium text-[var(--pc-primary-fg)] hover:bg-[var(--pc-primary-hover)]"
            >
              Submit Property Requirement
            </Link>
            <Link
              href="/rfp"
              className="inline-flex h-10 items-center justify-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-4 text-sm font-medium text-[var(--pc-text)] hover:bg-[var(--pc-bg)]"
            >
              Browse Open RFPs ({rfps.length})
            </Link>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {streams.map((stream) => {
            const Icon = stream.icon;
            return (
              <div
                key={stream.title}
                className="flex flex-col justify-between rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--pc-primary-soft)] text-[var(--pc-primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[var(--pc-text)]">{stream.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                    {stream.summary}
                  </p>
                </div>
                <div className="mt-5 pt-3">
                  <Link
                    href={stream.href}
                    className="text-sm font-medium text-[var(--pc-primary)] hover:underline"
                  >
                    {stream.cta} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ClipboardCheck className="mt-0.5 h-5 w-5 text-[var(--pc-success)]" />
              <div>
                <h2 className="text-base font-semibold text-[var(--pc-text)]">
                  Submit Once, Compare Standardized Bids
                </h2>
                <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">
                  Every requirement receives a verifiable reference code, direct CRM advisor assignment, and optional promotion into a weighted public or invited RFP.
                </p>
              </div>
            </div>
            <Link
              href="/submit-requirement"
              className="inline-flex h-9 items-center gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-4 text-sm font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface)]"
            >
              <FileText className="h-4 w-4 text-[var(--pc-primary)]" />
              Start Requirement Form
            </Link>
          </div>
        </div>
      </section>
    </PortalShell>
  );
}
