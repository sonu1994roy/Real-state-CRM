import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { CityListingsShell } from '@/components/CityListingsShell';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { formatMoney } from '@propcrm/ui';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const bundle = await getPublicPortalBundle();
  const match = bundle.cities.find((c) => c.slug === city);
  return {
    title: match ? `${match.name} Luxury Residences & New Launches | ${bundle.siteName}` : 'City Guide',
    description: match?.tagline,
  };
}

export default async function CityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const bundle = await getPublicPortalBundle();
  const citySummary = bundle.cities.find((c) => c.slug === city);

  if (!citySummary) {
    notFound();
  }

  const cityListingsCount = bundle.listings.filter(
    (l) => l.citySlug === citySummary.slug,
  ).length;

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Cities', href: '/buy' }, { label: citySummary.name }]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${citySummary.name} Portfolio`,
          description: citySummary.tagline,
        }}
      />

      <section className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[var(--pc-primary)]">City Market Intelligence</p>
          <div className="mt-2 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
                {citySummary.name} Residences &amp; Estates
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                {citySummary.tagline}
              </p>
            </div>
            <div className="flex flex-wrap gap-6 border border-[var(--pc-border)] bg-[var(--pc-bg)] px-5 py-3 text-sm">
              <div>
                <p className="text-xs text-[var(--pc-text-muted)]">Avg Rate / sq.ft.</p>
                <p dir="ltr" className="tabular-nums font-semibold text-[var(--pc-text)]">
                  {formatMoney(citySummary.avgPricePerSqFtMinor, citySummary.slug === 'dubai' ? 'AED' : 'INR')}
                </p>
              </div>
              <div className="border-l border-[var(--pc-border)] pl-6">
                <p className="text-xs text-[var(--pc-text-muted)]">Published Portfolio</p>
                <p className="tabular-nums font-semibold text-[var(--pc-text)]">
                  {cityListingsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-semibold text-[var(--pc-text)]">
              Prime {citySummary.name} Localities
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {citySummary.topLocalities.map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/locality/${citySummary.slug}/${loc.slug}`}
                  className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4 transition-colors hover:border-[var(--pc-primary)]"
                >
                  <h3 className="font-semibold tracking-tight text-xl text-[var(--pc-text)]">{loc.name}</h3>
                  <p className="mt-1.5 text-xs text-[var(--pc-text-secondary)]">{loc.highlight}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CityListingsShell bundle={bundle} cityName={citySummary.name} />
    </PortalShell>
  );
}
