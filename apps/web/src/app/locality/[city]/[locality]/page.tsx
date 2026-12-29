import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { CityListingsShell } from '@/components/CityListingsShell';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { formatINR } from '@propcrm/ui';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; locality: string }>;
}): Promise<Metadata> {
  const { city, locality } = await params;
  const bundle = await getPublicPortalBundle();
  const cityObj = bundle.cities.find((c) => c.slug === city);
  const locObj = cityObj?.topLocalities.find((l) => l.slug === locality);
  return {
    title: locObj && cityObj ? `${locObj.name}, ${cityObj.name} Properties | ${bundle.siteName}` : 'Locality Guide',
    description: locObj?.highlight,
  };
}

export default async function LocalityPage({
  params,
}: {
  params: Promise<{ city: string; locality: string }>;
}) {
  const { city, locality } = await params;
  const bundle = await getPublicPortalBundle();
  const cityObj = bundle.cities.find((c) => c.slug === city);
  const locObj = cityObj?.topLocalities.find((l) => l.slug === locality);

  if (!cityObj || !locObj) {
    notFound();
  }

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: cityObj.name, href: `/city/${cityObj.slug}` },
        { label: locObj.name },
      ]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'Place',
          name: `${locObj.name}, ${cityObj.name}`,
          description: locObj.highlight,
        }}
      />

      <section className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Micro-Market Dossier</p>
          <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
                {locObj.name}, {cityObj.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                {locObj.highlight}
              </p>
            </div>
            <div className="border border-[var(--pc-border)] bg-[var(--pc-bg)] px-5 py-3 text-sm">
              <p className="text-xs text-[var(--pc-text-muted)]">City Benchmark Rate / sq.ft.</p>
              <p className="tabular-nums text-lg font-semibold text-[var(--pc-text)]">
                {formatINR(cityObj.avgPricePerSqFtMinor)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4">
            <p className="text-sm text-[var(--pc-text-secondary)]">
              Compare builder allocations vs verified resale mandates in {locObj.name} with our regional director.
            </p>
            <Link
              href="/book-site-visit"
              className="inline-flex items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
            >
              Schedule {locObj.name} Tour
            </Link>
          </div>
        </div>
      </section>

      <CityListingsShell bundle={bundle} cityName={cityObj.name} localityName={locObj.name} />
    </PortalShell>
  );
}
