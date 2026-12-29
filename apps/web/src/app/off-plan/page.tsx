import Link from 'next/link';
import { formatMoney } from '@propcrm/ui';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { PropertyCard } from '@/components/PropertyCard';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function OffPlanPage() {
  const bundle = await getPublicPortalBundle();
  const offPlanListings = bundle.listings.filter(
    (l) => l.isOffPlan || l.variant === 'builder_unit',
  );

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Off-Plan Developments' }]}>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--pc-border)] pb-6">
          <p className="text-xs font-medium text-[var(--pc-primary)]">
            Escrow-Protected Primary Market
          </p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Off-Plan &amp; Developer Launches
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            Authorised developer allocations with milestone payment plans, construction telemetry, and verified RERA / DLD escrow identifiers.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {offPlanListings.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>

        <div className="mt-12 border-t border-[var(--pc-border)] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
                Registered Project Masterplans
              </h2>
              <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">
                Explore quarterly build progress, brochure downloads, and floor plans.
              </p>
            </div>
            <Link
              href="/book-site-visit"
              className="text-sm font-medium text-[var(--pc-primary)] hover:underline"
            >
              Schedule Developer Briefing
            </Link>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {bundle.projects.map((proj) => (
              <article
                key={proj.id}
                className="flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--pc-primary)]">
                      {proj.launchStatus} · {proj.possessionDate}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--pc-text-muted)]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--pc-success)]" />
                      {proj.reraNumber}
                    </span>
                  </div>
                  <h3 className="mt-2 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                    {proj.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                    {proj.locality}, {proj.city} · {proj.availableUnits}/{proj.totalUnits} units open
                  </p>
                  <p className="mt-3 text-sm text-[var(--pc-text-secondary)]">{proj.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-sm">
                  <span className="tabular-nums font-semibold">
                    From{' '}
                    {formatMoney(proj.startingPriceMinor, proj.city === 'Dubai' ? 'AED' : 'INR', {
                      style: 'compact',
                    })}
                  </span>
                  <Link
                    href={`/projects/${proj.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pc-primary)] hover:underline"
                  >
                    Inspect Towers <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PortalShell>
  );
}
