import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  INVENTORY_STATUS_META,
  StatusPill,
  TRUST_BADGE_META,
  formatArea,
  formatMoney,
} from '@propcrm/ui';
import { MapPin } from 'lucide-react';
import { getPublicListingById, getPublicPortalBundle } from '@/lib/publicApi';
import { PortalShell } from '@/components/PortalShell';
import { JsonLdScript, ShareButton } from '@/components/JsonLdScript';
import { PropertyMediaExperienceTabs } from '@/components/PropertyMediaExperienceTabs';
import { EmiCalculator } from '@/components/EmiCalculator';
import { PropertyInquiryCard } from '@/components/PropertyInquiryCard';

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [bundle, listing] = await Promise.all([
    getPublicPortalBundle(),
    getPublicListingById(id),
  ]);

  if (!listing) {
    notFound();
  }

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: listing.transaction, href: listing.transaction === 'Rent' ? '/rent' : '/buy' },
        ...(listing.citySlug
          ? [{ label: listing.city, href: `/city/${listing.citySlug}` }]
          : []),
        { label: listing.title },
      ]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: listing.title,
          description: listing.description,
          url: `${bundle.seo.canonicalUrl}/properties/${listing.slug}`,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: Math.round(listing.priceMinor / 100),
          },
        }}
      />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill meta={INVENTORY_STATUS_META[listing.status]} />
            {listing.reraRegistered ? (
              <StatusPill meta={TRUST_BADGE_META.rera_registered} />
            ) : null}
            {listing.verified ? <StatusPill meta={TRUST_BADGE_META.verified} /> : null}
          </div>
          <ShareButton title={listing.title} />
        </div>

        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[var(--pc-primary)]">
                {listing.variantLabel} • {listing.possessionLabel}
              </p>
              <h1 className="mt-2 font-semibold tracking-tight text-4xl leading-tight text-[var(--pc-text)] sm:text-5xl">
                {listing.title}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--pc-text-secondary)]">
                <MapPin className="h-4 w-4 text-[var(--pc-text-muted)]" aria-hidden="true" />
                {listing.citySlug && listing.localitySlug ? (
                  <Link
                    href={`/locality/${listing.citySlug}/${listing.localitySlug}`}
                    className="hover:text-[var(--pc-primary)] hover:underline"
                  >
                    {listing.locality}, {listing.city}
                  </Link>
                ) : (
                  <span>
                    {listing.locality}, {listing.city}
                  </span>
                )}
              </p>
            </div>

            <div className="md:text-right">
              <p className="tabular-nums text-3xl font-semibold tracking-tight text-[var(--pc-text)]">
                {formatMoney(listing.priceMinor, listing.currency ?? 'AED', {
                  style: listing.isPerMonth ? 'full' : 'compact',
                  perMonth: listing.isPerMonth,
                })}
              </p>
              <p className="mt-1 tabular-nums text-xs text-[var(--pc-text-muted)]">
                {formatArea(listing.areaSqFt)}
                {listing.pricePerSqFtMinor
                  ? ` • ${formatMoney(listing.pricePerSqFtMinor, listing.currency ?? 'AED', { style: 'full' })}/sq.ft.`
                  : ''}
              </p>
            </div>
          </div>
        </header>

        <PropertyMediaExperienceTabs listing={listing} />

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-8">
            <section>
              <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                Architectural Overview
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--pc-text-secondary)]">
                {listing.description}
              </p>
              {listing.projectSlug ? (
                <Link
                  href={`/projects/${listing.projectSlug}`}
                  className="mt-4 inline-block text-sm font-medium text-[var(--pc-primary)] underline"
                >
                  Inspect Full Project Development &amp; Floor Plans
                </Link>
              ) : null}
            </section>

            <section className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
              <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                Key Specifications
              </h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {listing.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="border-b border-[var(--pc-border)] pb-3 last:border-b-0 sm:last:border-b"
                  >
                    <dt className="text-xs text-[var(--pc-text-muted)]">{spec.label}</dt>
                    <dd className="mt-1 tabular-nums text-sm font-medium text-[var(--pc-text)]">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
              <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                Neighborhood &amp; Connectivity
              </h2>
              <div className="mt-4 divide-y divide-[var(--pc-border)]">
                {listing.neighborhoodHighlights.map((item) => (
                  <div
                    key={item.name}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <span className="text-xs font-medium text-[var(--pc-primary)]">
                        {item.category}
                      </span>
                      <p className="text-sm font-medium text-[var(--pc-text)]">{item.name}</p>
                    </div>
                    <span className="tabular-nums text-sm text-[var(--pc-text-secondary)]">
                      {item.distance}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <EmiCalculator
              priceMinor={listing.priceMinor}
              currency={listing.currency ?? 'AED'}
              isPerMonth={listing.isPerMonth}
              propertyTitle={listing.title}
            />
          </div>

          <div className="lg:col-span-4">
            <PropertyInquiryCard listing={listing} />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
