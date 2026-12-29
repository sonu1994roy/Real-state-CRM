'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type {
  InventoryStatus,
  PublicHeroPriceRangeDto,
  PublicListingDto,
  PublicPropertyVariant,
} from '@propcrm/types';
import {
  Button,
  Drawer,
  EmptyState,
  INVENTORY_STATUS_META,
  StatusPill,
  formatArea,
  formatMoney,
} from '@propcrm/ui';
import { LayoutGrid, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { PropertyCard } from './PropertyCard';
import type { HeroSearchState } from './EditorialHeroSearch';

export interface CuratedListingsSectionProps {
  heading: string;
  lead: string;
  listings: PublicListingDto[];
  priceRanges: PublicHeroPriceRangeDto[];
  searchState: HeroSearchState;
  onChangeSearch: (next: HeroSearchState) => void;
  onResetAll: () => void;
  syncUrl?: boolean;
  stickyControls?: boolean;
}

const STATUS_OPTIONS: { value: 'all' | InventoryStatus; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'available', label: 'Available' },
  { value: 'held', label: 'Held 48h' },
  { value: 'under_offer', label: 'Under Offer' },
  { value: 'sold', label: 'Sold' },
  { value: 'rented', label: 'Rented' },
];

type SortMode = 'relevance' | 'newest' | 'price_asc' | 'price_desc';

export function CuratedListingsSection({
  heading,
  lead,
  listings,
  priceRanges,
  searchState,
  onChangeSearch,
  onResetAll,
  syncUrl = true,
  stickyControls = false,
}: CuratedListingsSectionProps) {
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | InventoryStatus>('all');
  const [reraOnly, setReraOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minBhk, setMinBhk] = useState<number>(0);
  const [furnishingFilter, setFurnishingFilter] = useState('any');
  const [possessionFilter, setPossessionFilter] = useState('any');
  const [sortBy, setSortBy] = useState<SortMode>('relevance');
  const [page, setPage] = useState(1);
  const pageSize = 9;
  const [selectedPinId, setSelectedPinId] = useState<string>(listings[0]?.id ?? '');

  // Hydrate initial filters from URL parameters for shareable search & browser back support
  useEffect(() => {
    if (!syncUrl || typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const sortParam = sp.get('sort') as SortMode | null;
    const bhkParam = Number(sp.get('bhk') ?? '0');
    const pageParam = Number(sp.get('page') ?? '1');
    const furnParam = sp.get('furnishing');
    const possParam = sp.get('possession');
    if (sortParam && ['relevance', 'newest', 'price_asc', 'price_desc'].includes(sortParam)) {
      setSortBy(sortParam);
    }
    if (bhkParam > 0) setMinBhk(bhkParam);
    if (pageParam > 1) setPage(pageParam);
    if (furnParam) setFurnishingFilter(furnParam);
    if (possParam) setPossessionFilter(possParam);
    if (sp.get('rera') === '1') setReraOnly(true);
    if (sp.get('verified') === '1') setVerifiedOnly(true);
  }, [syncUrl]);

  // Reflect active filter state back into URL cleanly without full page reloads
  useEffect(() => {
    if (!syncUrl || typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    if (searchState.transaction !== 'All') sp.set('tx', searchState.transaction);
    else sp.delete('tx');
    if (searchState.location !== 'All Cities') sp.set('city', searchState.location);
    else sp.delete('city');
    if (searchState.propertyType !== 'all') sp.set('type', searchState.propertyType);
    else sp.delete('type');
    if (searchState.keyword) sp.set('q', searchState.keyword);
    else sp.delete('q');
    if (sortBy !== 'relevance') sp.set('sort', sortBy);
    else sp.delete('sort');
    if (minBhk > 0) sp.set('bhk', String(minBhk));
    else sp.delete('bhk');
    if (furnishingFilter !== 'any') sp.set('furnishing', furnishingFilter);
    else sp.delete('furnishing');
    if (possessionFilter !== 'any') sp.set('possession', possessionFilter);
    else sp.delete('possession');
    if (reraOnly) sp.set('rera', '1');
    else sp.delete('rera');
    if (verifiedOnly) sp.set('verified', '1');
    else sp.delete('verified');
    if (page > 1) sp.set('page', String(page));
    else sp.delete('page');

    const qs = sp.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [
    furnishingFilter,
    minBhk,
    page,
    possessionFilter,
    reraOnly,
    searchState,
    sortBy,
    syncUrl,
    verifiedOnly,
  ]);

  const filtered = useMemo(() => {
    const selectedRange = priceRanges.find(
      (r) => r.label === searchState.priceRangeLabel,
    );
    const kw = (searchState.keyword ?? '').trim().toLowerCase();

    const matched = listings.filter((item) => {
      if (
        searchState.transaction !== 'All' &&
        item.transaction !== searchState.transaction
      ) {
        return false;
      }
      if (
        searchState.location !== 'All Cities' &&
        item.city !== searchState.location
      ) {
        return false;
      }
      if (
        searchState.propertyType !== 'all' &&
        item.variant !== searchState.propertyType
      ) {
        return false;
      }
      if (selectedRange && !item.isPerMonth) {
        if (selectedRange.minMinor > 0 && item.priceMinor < selectedRange.minMinor) {
          return false;
        }
        if (selectedRange.maxMinor > 0 && item.priceMinor > selectedRange.maxMinor) {
          return false;
        }
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (reraOnly && !item.reraRegistered) {
        return false;
      }
      if (verifiedOnly && !item.verified) {
        return false;
      }
      if (minBhk > 0 && item.bedrooms < minBhk) {
        return false;
      }
      if (
        furnishingFilter !== 'any' &&
        !(item.furnishing ?? '').toLowerCase().includes(furnishingFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        possessionFilter !== 'any' &&
        !item.possessionLabel.toLowerCase().includes(possessionFilter.toLowerCase())
      ) {
        return false;
      }
      if (kw) {
        const hay = [
          item.title,
          item.locality,
          item.city,
          item.pincode ?? '',
          item.reraNumber ?? '',
          ...(item.amenities ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceMinor - b.priceMinor;
      if (sortBy === 'price_desc') return b.priceMinor - a.priceMinor;
      if (sortBy === 'newest') return (b.addedAt ?? b.id).localeCompare(a.addedAt ?? a.id);
      const scoreA = (a.isFeatured ? 2 : 0) + (a.status === 'available' ? 1 : 0);
      const scoreB = (b.isFeatured ? 2 : 0) + (b.status === 'available' ? 1 : 0);
      return scoreB - scoreA;
    });
  }, [
    furnishingFilter,
    listings,
    minBhk,
    possessionFilter,
    priceRanges,
    reraOnly,
    searchState,
    sortBy,
    statusFilter,
    verifiedOnly,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const activePinListing =
    filtered.find((item) => item.id === selectedPinId) ?? filtered[0] ?? null;

  const activeFilterChips: { key: string; label: string; clear: () => void }[] = [];
  if (searchState.transaction !== 'All') {
    activeFilterChips.push({
      key: 'tx',
      label: searchState.transaction,
      clear: () => onChangeSearch({ ...searchState, transaction: 'All' }),
    });
  }
  if (searchState.location !== 'All Cities') {
    activeFilterChips.push({
      key: 'loc',
      label: searchState.location,
      clear: () => onChangeSearch({ ...searchState, location: 'All Cities' }),
    });
  }
  if (searchState.propertyType !== 'all') {
    activeFilterChips.push({
      key: 'type',
      label: searchState.propertyType.replace('_', ' '),
      clear: () => onChangeSearch({ ...searchState, propertyType: 'all' }),
    });
  }
  if (searchState.keyword) {
    activeFilterChips.push({
      key: 'kw',
      label: `"${searchState.keyword}"`,
      clear: () => onChangeSearch({ ...searchState, keyword: '' }),
    });
  }
  if (minBhk > 0) {
    activeFilterChips.push({
      key: 'bhk',
      label: `${minBhk}+ BHK`,
      clear: () => setMinBhk(0),
    });
  }
  if (furnishingFilter !== 'any') {
    activeFilterChips.push({
      key: 'furn',
      label: furnishingFilter,
      clear: () => setFurnishingFilter('any'),
    });
  }
  if (possessionFilter !== 'any') {
    activeFilterChips.push({
      key: 'poss',
      label: possessionFilter,
      clear: () => setPossessionFilter('any'),
    });
  }
  if (statusFilter !== 'all') {
    activeFilterChips.push({
      key: 'status',
      label: `Status: ${statusFilter}`,
      clear: () => setStatusFilter('all'),
    });
  }
  if (reraOnly) {
    activeFilterChips.push({
      key: 'rera',
      label: 'RERA Registered',
      clear: () => setReraOnly(false),
    });
  }
  if (verifiedOnly) {
    activeFilterChips.push({
      key: 'ver',
      label: 'Verified Only',
      clear: () => setVerifiedOnly(false),
    });
  }

  const handleReset = () => {
    setStatusFilter('all');
    setReraOnly(false);
    setVerifiedOnly(false);
    setMinBhk(0);
    setFurnishingFilter('any');
    setPossessionFilter('any');
    setSortBy('relevance');
    setPage(1);
    onResetAll();
  };

  return (
    <section id="listings" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-14 sm:scroll-mt-36 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--pc-border)] pb-6 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
            {heading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            {lead}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <label htmlFor="listings-sort" className="text-xs text-[var(--pc-text-secondary)]">
              Sort:
            </label>
            <select
              id="listings-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortMode);
                setPage(1);
              }}
              className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs font-medium text-[var(--pc-text)]"
            >
              <option value="relevance">Relevance &amp; Featured</option>
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="Listings presentation view"
            className="inline-flex rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={
                viewMode === 'list'
                  ? 'inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--pc-primary)] px-3 text-xs font-medium text-[var(--pc-primary-fg)]'
                  : 'inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
              }
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={
                viewMode === 'map'
                  ? 'inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[var(--pc-primary)] px-3 text-xs font-medium text-[var(--pc-primary-fg)]'
                  : 'inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
              }
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Map View</span>
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setDrawerOpen(true)}
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Filters {activeFilterChips.length > 0 ? `(${activeFilterChips.length})` : ''}
          </Button>
        </div>
      </div>

      {/* Results count, active filter chips, and clear control */}
      <div
        className={
          stickyControls
            ? 'sticky top-16 z-20 -mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pc-border)] bg-[var(--pc-bg)]/95 px-4 py-2.5 text-xs text-[var(--pc-text-secondary)] backdrop-blur-sm sm:top-[68px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8'
            : 'mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--pc-text-secondary)]'
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <p>
            Showing{' '}
            <strong className="tabular-nums text-[var(--pc-text)]">{filtered.length}</strong> of{' '}
            <span className="tabular-nums">{listings.length}</span> published listings
          </p>
          {activeFilterChips.map((ch) => (
            <button
              key={ch.key}
              type="button"
              onClick={ch.clear}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
            >
              <span>{ch.label}</span>
              <X className="h-3 w-3 text-[var(--pc-text-muted)]" aria-hidden="true" />
            </button>
          ))}
        </div>
        {activeFilterChips.length > 0 ? (
          <button
            type="button"
            onClick={handleReset}
            className="font-medium text-[var(--pc-primary)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No matching residences"
            description="Adjust city, BHK, furnishing, or budget criteria to inspect the remaining portfolio."
            actionLabel="Reset All Filters"
            onAction={handleReset}
          />
        </div>
      ) : viewMode === 'list' ? (
        <>
          <div className="mt-7 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedItems.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>

          {totalPages > 1 ? (
            <nav
              aria-label="Search results pagination"
              className="mt-10 flex items-center justify-between border-t border-[var(--pc-border)] pt-6 text-xs"
            >
              <span className="text-[var(--pc-text-secondary)]">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          <div className="relative h-[420px] overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] lg:col-span-7">
            <div className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-2.5 text-xs font-medium text-[var(--pc-text-secondary)]">
              Architectural Micro-Market Pinboard — click a price marker to inspect
            </div>
            <div className="relative h-[calc(100%-37px)] w-full">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(to_right,var(--pc-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--pc-border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-40"
              />
              {filtered.map((item) => {
                const selected = activePinListing?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPinId(item.id)}
                    style={{ left: `${item.mapX}%`, top: `${item.mapY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] ${
                      selected
                        ? 'z-10 scale-105 border-[var(--pc-primary)] bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                        : 'border-[var(--pc-border-strong)] bg-[var(--pc-surface)] text-[var(--pc-text)] hover:border-[var(--pc-primary)]'
                    }`}
                  >
                    {formatMoney(item.priceMinor, item.currency ?? 'AED', {
                      style: 'compact',
                      perMonth: item.isPerMonth,
                    })}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            {activePinListing ? (
              <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
                <div className="flex flex-wrap gap-1.5">
                  <StatusPill meta={INVENTORY_STATUS_META[activePinListing.status]} />
                </div>
                <h3 className="mt-3 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                  {activePinListing.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                  {activePinListing.locality}, {activePinListing.city} ·{' '}
                  {formatArea(activePinListing.areaSqFt)}
                </p>
                <p className="mt-4 tabular-nums text-xl font-semibold text-[var(--pc-text)]">
                  {formatMoney(activePinListing.priceMinor, activePinListing.currency ?? 'AED', {
                    style: activePinListing.isPerMonth ? 'full' : 'compact',
                    perMonth: activePinListing.isPerMonth,
                  })}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                  {activePinListing.description}
                </p>
                <div className="mt-5">
                  <Link
                    href={`/properties/${activePinListing.slug}`}
                    className="inline-flex h-9 items-center justify-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-sm font-medium text-[var(--pc-primary-fg)] transition-colors hover:bg-[var(--pc-primary-hover)]"
                  >
                    Inspect Full Listing
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Interactive Filter Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Refine Portfolio Search"
        description="Filter verified residences by status, BHK, furnishing, possession, and RERA."
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Reset All
            </Button>
            <Button size="sm" onClick={() => setDrawerOpen(false)}>
              Show {filtered.length} Results
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <div>
            <p className="text-xs font-medium text-[var(--pc-text-secondary)]">
              Property Category
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'all', label: 'All Types' },
                  { value: 'builder_unit', label: 'Builder Project' },
                  { value: 'resale', label: 'Resale Home' },
                  { value: 'rental', label: 'Rental' },
                  { value: 'commercial', label: 'Commercial' },
                  { value: 'land', label: 'Land & Plots' },
                ] as { value: 'all' | PublicPropertyVariant; label: string }[]
              ).map((pt) => (
                <button
                  key={pt.value}
                  type="button"
                  onClick={() => {
                    onChangeSearch({ ...searchState, propertyType: pt.value });
                    setPage(1);
                  }}
                  className={`h-9 rounded-[var(--pc-radius-input)] border px-3 text-left text-xs font-medium transition-colors ${
                    searchState.propertyType === pt.value
                      ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]'
                      : 'border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]'
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="flt-bhk" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Minimum Bedrooms
              </label>
              <select
                id="flt-bhk"
                value={minBhk}
                onChange={(e) => setMinBhk(Number(e.target.value))}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs"
              >
                <option value={0}>Any BHK</option>
                <option value={2}>2+ BHK</option>
                <option value={3}>3+ BHK</option>
                <option value={4}>4+ BHK</option>
              </select>
            </div>
            <div>
              <label htmlFor="flt-furn" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Furnishing
              </label>
              <select
                id="flt-furn"
                value={furnishingFilter}
                onChange={(e) => setFurnishingFilter(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs"
              >
                <option value="any">Any Furnishing</option>
                <option value="Furnished">Furnished</option>
                <option value="Shell">Architectural / Bare Shell</option>
                <option value="Millwork">Custom Millwork</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="flt-poss" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Possession / Readiness
            </label>
            <select
              id="flt-poss"
              value={possessionFilter}
              onChange={(e) => setPossessionFilter(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs"
            >
              <option value="any">Any Timeline</option>
              <option value="Ready">Ready to Move</option>
              <option value="2027">2027 Possession</option>
              <option value="2028">2028 Possession</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--pc-text-secondary)]">
              Inventory State
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => setStatusFilter(st.value)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    statusFilter === st.value
                      ? 'border-[var(--pc-primary)] bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                      : 'border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text-secondary)]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--pc-border)] pt-4">
            <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--pc-text)]">
              <span>RERA Registered Projects Only</span>
              <input
                type="checkbox"
                checked={reraOnly}
                onChange={(e) => setReraOnly(e.target.checked)}
                className="h-4 w-4 accent-[var(--pc-primary)]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-sm text-[var(--pc-text)]">
              <span>Verified Properties Only</span>
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 accent-[var(--pc-primary)]"
              />
            </label>
          </div>
        </div>
      </Drawer>
    </section>
  );
}
