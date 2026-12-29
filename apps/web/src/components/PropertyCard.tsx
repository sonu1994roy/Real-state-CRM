'use client';

import Link from 'next/link';
import type { PublicListingDto } from '@propcrm/types';
import {
  INVENTORY_STATUS_META,
  StatusPill,
  TRUST_BADGE_META,
  formatArea,
  formatMoney,
} from '@propcrm/ui';
import { ArrowUpRight, Heart, MapPin, Scale } from 'lucide-react';
import { usePortalContext } from '@/lib/portalContext';

export interface PropertyCardProps {
  listing: PublicListingDto;
}

export function PropertyCard({ listing }: PropertyCardProps) {
  const isCommercial = listing.variant === 'commercial';
  const isLand = listing.variant === 'land';
  const { shortlistIds, toggleShortlist, compareIds, toggleCompare } = usePortalContext();
  const isShortlisted = shortlistIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);
  const detailHref = `/properties/${listing.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] transition-colors hover:border-[var(--pc-border-strong)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--pc-surface-muted)]">
        <Link
          href={detailHref}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
        >
          <img
            src={listing.heroImageUrl}
            alt={listing.heroImageAlt}
            width={1200}
            height={800}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        <div className="pointer-events-none absolute left-3 right-24 top-3 flex flex-wrap gap-1.5">
          <StatusPill meta={INVENTORY_STATUS_META[listing.status]} />
          {listing.isOffPlan ? (
            <span className="inline-flex h-[22px] items-center rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)]/95 px-2 text-[11px] font-semibold text-[var(--pc-primary)]">
              Off-Plan
            </span>
          ) : null}
          {listing.mediaAssets?.some((m) => m.kind === 'panorama_360' || m.kind === 'model_3d') ? (
            <span className="inline-flex h-[22px] items-center rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)]/95 px-2 text-[11px] font-medium text-[var(--pc-text)]">
              360° / 3D
            </span>
          ) : null}
          {listing.reraRegistered ? (
            <StatusPill meta={TRUST_BADGE_META.rera_registered} />
          ) : null}
          {listing.verified ? <StatusPill meta={TRUST_BADGE_META.verified} /> : null}
        </div>

        <div className="absolute right-3 top-3 z-10 flex gap-1.5">
          <button
            type="button"
            onClick={() => toggleShortlist(listing.id)}
            aria-pressed={isShortlisted}
            aria-label={isShortlisted ? `Remove ${listing.title} from shortlist` : `Save ${listing.title} to shortlist`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)]/95 text-[var(--pc-text)] transition-colors hover:border-[var(--pc-primary)]"
          >
            <Heart
              className={`h-3.5 w-3.5 ${isShortlisted ? 'fill-[var(--pc-primary)] text-[var(--pc-primary)]' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(listing.id)}
            aria-pressed={isCompared}
            aria-label={isCompared ? `Remove ${listing.title} from comparison` : `Compare ${listing.title}`}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
              isCompared
                ? 'border-[var(--pc-primary)] bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                : 'border-[var(--pc-border)] bg-[var(--pc-surface)]/95 text-[var(--pc-text)] hover:border-[var(--pc-primary)]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--pc-text-secondary)]">
            <span className="font-medium text-[var(--pc-primary)]">{listing.variantLabel}</span>
            {listing.reraNumber ? (
              <span className="truncate font-mono text-[11px] text-[var(--pc-text-muted)]">
                {listing.reraNumber}
              </span>
            ) : (
              <span className="text-[11px] text-[var(--pc-text-muted)]">{listing.transaction}</span>
            )}
          </div>

          <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight text-[var(--pc-text)]">
            <Link
              href={detailHref}
              className="rounded-[2px] transition-colors hover:text-[var(--pc-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
            >
              {listing.title}
            </Link>
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--pc-text-secondary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--pc-text-muted)]" aria-hidden="true" />
            <span className="truncate">
              {listing.locality}, {listing.city}
            </span>
          </p>

          <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-[var(--pc-border)] pt-3">
            <p className="tabular-nums text-xl font-semibold tracking-tight text-[var(--pc-text)]">
              {formatMoney(listing.priceMinor, listing.currency ?? 'AED', {
                style: listing.isPerMonth ? 'full' : 'compact',
                perMonth: listing.isPerMonth,
              })}
            </p>
            {listing.pricePerSqFtMinor ? (
              <span className="tabular-nums text-xs text-[var(--pc-text-muted)]">
                {formatMoney(listing.pricePerSqFtMinor, listing.currency ?? 'AED', { style: 'full' })}/sq.ft.
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          <dl className="grid grid-cols-3 border-y border-[var(--pc-border)] py-2.5 text-xs">
            <div className="border-r border-[var(--pc-border)] pr-2">
              <dt className="text-[var(--pc-text-muted)]">
                {isCommercial ? 'Asset' : isLand ? 'Parcel' : 'Beds'}
              </dt>
              <dd className="mt-0.5 tabular-nums font-medium text-[var(--pc-text)]">
                {isCommercial ? 'Grade-A' : isLand ? 'NA Plot' : `${listing.bedrooms} BHK`}
              </dd>
            </div>
            <div className="border-r border-[var(--pc-border)] px-2.5">
              <dt className="text-[var(--pc-text-muted)]">
                {isCommercial ? 'Washrooms' : isLand ? 'Status' : 'Baths'}
              </dt>
              <dd className="mt-0.5 tabular-nums font-medium text-[var(--pc-text)]">
                {isLand ? 'Approved' : listing.bathrooms}
              </dd>
            </div>
            <div className="pl-2.5">
              <dt className="text-[var(--pc-text-muted)]">{isLand ? 'Plot Area' : 'Carpet'}</dt>
              <dd className="mt-0.5 tabular-nums font-medium text-[var(--pc-text)]">
                {formatArea(listing.areaSqFt)}
              </dd>
            </div>
          </dl>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--pc-text-secondary)]">{listing.possessionLabel}</span>
            <Link
              href={detailHref}
              className="inline-flex items-center gap-1 font-medium text-[var(--pc-primary)] hover:text-[var(--pc-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
