import Link from 'next/link';
import { formatMoney } from '@propcrm/ui';
import { ArrowUpRight, Sparkles, TrendingUp } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { PropertyInquiryCard } from '@/components/PropertyInquiryCard';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function InvestmentsPage() {
  const bundle = await getPublicPortalBundle();
  const opportunities = [
    {
      title: 'Dubai Marina Waterfront Yield Allocation',
      listingSlug: 'marina-promenade-2br-waterfront-residence',
      city: 'Dubai',
      currency: 'AED',
      ticketMinor: 215000000,
      verifiedFacts: 'Trakheesi #71190442 · Comparable yearly rent AED 148K–162K · Ready title deed',
      aiEstimate: 'Est. 6.8% gross yield (5.9% net after service fees) · Low vacancy seasonal corridor',
      segment: 'Core Rental Yield',
    },
    {
      title: 'Dubai Hills Off-Plan 60/40 Capital Growth',
      listingSlug: 'dubai-hills-golfside-offplan-townhouse',
      city: 'Dubai',
      currency: 'AED',
      ticketMinor: 385000000,
      verifiedFacts: 'Trakheesi #71190903 · 60% construction / 40% handover milestone schedule',
      aiEstimate: 'Projected +14% to +18% capital appreciation upon Q4 2027 community handover',
      segment: 'Off-Plan Appreciation',
    },
    {
      title: 'Downtown Burj View Institutional Suite',
      listingSlug: 'boulevard-point-3br-burj-view-sky-suite',
      city: 'Dubai',
      currency: 'AED',
      ticketMinor: 495000000,
      verifiedFacts: 'Trakheesi #71190811 · Prime Dubai Mall bridge connectivity · Vacant on transfer',
      aiEstimate: 'Est. 5.6% net corporate executive yield · Prime sovereign tenant liquidity',
      segment: 'Family Office Trophy Asset',
    },
  ];

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Investments & Yields' }]}>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--pc-border)] pb-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pc-primary)]">
            <TrendingUp className="h-3.5 w-3.5" />
            AI Investor Intelligence &amp; Verified Yield Benchmarker
          </p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Structured Real Estate Investments
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            Side-by-side comparison of verified DLD / RERA asset data versus transparent AI-modeled rental yields and appreciation bands.
          </p>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {opportunities.map((opp) => (
              <article
                key={opp.listingSlug}
                className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--pc-primary)]">
                    {opp.segment} · {opp.city}
                  </span>
                  <span className="tabular-nums text-lg font-semibold text-[var(--pc-text)]">
                    {formatMoney(opp.ticketMinor, opp.currency, { style: 'compact' })}
                  </span>
                </div>
                <h2 className="mt-2 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                  {opp.title}
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--pc-success)]">
                      Verified Registry Facts
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                      {opp.verifiedFacts}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3">
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--pc-primary)]">
                      <Sparkles className="h-3 w-3" /> AI Estimate
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                      {opp.aiEstimate}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-end">
                  <Link
                    href={`/properties/${opp.listingSlug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pc-primary)] hover:underline"
                  >
                    Inspect Property &amp; 360° Tour <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="lg:col-span-4">
            <PropertyInquiryCard
              projectTitle="Institutional & Family Office Advisory"
              currency="AED"
              formKind="nri"
              headingOverride="Request Investment Dossier"
            />
          </div>
        </div>
      </section>
    </PortalShell>
  );
}
