'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type {
  PublicLocale,
  PublicPortalBundleDto,
  PublicPropertyVariant,
  PublicTransactionType,
} from '@propcrm/types';
import { formatMoney } from '@propcrm/ui';
import { ArrowRight } from 'lucide-react';
import { PortalShell } from './PortalShell';
import { AiPropertyDiscoveryBar } from './AiPropertyDiscoveryBar';
import {
  EditorialHeroSearch,
  type HeroSearchState,
} from './EditorialHeroSearch';
import { CuratedListingsSection } from './CuratedListingsSection';
import { EditorialContentSections } from './EditorialContentSections';

export interface PublicHomeViewProps {
  bundle: PublicPortalBundleDto;
  initialLocale?: PublicLocale;
}

const DEFAULT_SEARCH_STATE: HeroSearchState = {
  transaction: 'All',
  location: 'All Cities',
  propertyType: 'all',
  priceRangeLabel: 'Any Budget',
};

export function PublicHomeView({ bundle, initialLocale = 'en' }: PublicHomeViewProps) {
  const [searchState, setSearchState] = useState<HeroSearchState>(DEFAULT_SEARCH_STATE);

  const handleSubmitSearch = () => {
    const el = document.getElementById('listings');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PortalShell bundle={bundle} initialLocale={initialLocale}>
      <EditorialHeroSearch
        hero={bundle.hero}
        searchState={searchState}
        onChangeSearch={setSearchState}
        onSubmitSearch={handleSubmitSearch}
        onResetSearch={() => setSearchState(DEFAULT_SEARCH_STATE)}
      />

      <AiPropertyDiscoveryBar />

      <CuratedListingsSection
        heading={bundle.sections.listingsHeading}
        lead={bundle.sections.listingsLead}
        listings={bundle.listings}
        priceRanges={bundle.hero.priceRanges}
        searchState={searchState}
        onChangeSearch={setSearchState}
        onResetAll={() => setSearchState(DEFAULT_SEARCH_STATE)}
      />

      {/* Dynamic CMS-configured Homepage Sections (Popular Localities, Projects, Categories, Sell/Rent CTA, Testimonials, Journal, FAQs) */}
      {(bundle.homepageSections ?? [
        { id: 'hs-localities', key: 'localities', title: 'Popular City Localities', visible: true, order: 1 },
        { id: 'hs-projects', key: 'projects', title: bundle.sections.projectsHeading, visible: true, order: 2 },
        { id: 'hs-categories', key: 'categories', title: 'Explore by Property Category', visible: true, order: 3 },
        { id: 'hs-sell', key: 'sell_cta', title: 'Sell or Rent Your Property', visible: true, order: 4 },
        { id: 'hs-journal', key: 'journal', title: bundle.sections.journalHeading, visible: true, order: 5 },
      ])
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          if (section.key === 'localities') {
            return (
              <section key={section.id} className="border-t border-[var(--pc-border)] bg-[var(--pc-bg)] py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--pc-border)] pb-5">
                    <div>
                      <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)]">{section.title}</h2>
                      <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">
                        Key residential and commercial corridors with benchmark price per sq.ft.
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {bundle.cities.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/city/${c.slug}`}
                        className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4 transition-colors hover:border-[var(--pc-primary)]"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-lg font-semibold tracking-tight text-[var(--pc-text)]">{c.name}</h3>
                          <span className="tabular-nums text-xs font-medium text-[var(--pc-primary)]">
                            {formatMoney(c.avgPricePerSqFtMinor, c.slug === 'dubai' ? 'AED' : 'INR')}/sq.ft.
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">{c.tagline}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.key === 'categories') {
            return (
              <section key={section.id} className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)] py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)]">{section.title}</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: 'Buy Residences', href: '/buy', desc: 'Builder allocations & verified resale homes' },
                      { label: 'Rent / Corporate Lease', href: '/rent', desc: 'Managed luxury suites & family residences' },
                      { label: 'Commercial Grade-A', href: '/commercial', desc: 'Grade-A offices, retail & corporate suites' },
                      { label: 'Land & Plots', href: '/land-plots', desc: 'RERA-approved residential & villa plots' },
                    ].map((cat) => (
                      <Link
                        key={cat.href}
                        href={cat.href}
                        className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-5 transition-colors hover:border-[var(--pc-primary)]"
                      >
                        <h3 className="text-base font-semibold tracking-tight text-[var(--pc-text)]">{cat.label}</h3>
                        <p className="mt-1.5 text-xs text-[var(--pc-text-secondary)]">{cat.desc}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.key === 'sell_cta') {
            return (
              <section key={section.id} className="border-t border-[var(--pc-border)] bg-[var(--pc-surface-muted)] py-12">
                <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
                  <div className="max-w-2xl">
                    <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)]">{section.title}</h2>
                    <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
                      Submit residential, commercial, or plotted assets with OTP mobile verification and field inspection before going live to qualified buyers and corporate tenants.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/post-property"
                      className="inline-flex h-10 items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-5 text-xs font-semibold text-[var(--pc-primary-fg)] hover:bg-[var(--pc-primary-hover)]"
                    >
                      Submit Property for Review
                    </Link>
                    <Link
                      href="/track-submission"
                      className="inline-flex h-10 items-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-4 text-xs font-semibold text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
                    >
                      Track Submission Status
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          if (section.key === 'projects') {
            return (
              <section key={section.id} className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)] py-14">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--pc-border)] pb-6">
                    <div>
                      <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
                        {bundle.sections.projectsHeading}
                      </h2>
                      <p className="mt-1.5 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
                        {bundle.sections.projectsLead}
                      </p>
                    </div>
                    <Link
                      href="/projects"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--pc-primary)] hover:underline"
                    >
                      <span>Explore All Projects</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="mt-8 grid gap-6 md:grid-cols-3">
                    {bundle.projects.map((proj) => (
                      <article
                        key={proj.id}
                        className="flex flex-col overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)]"
                      >
                        <Link href={`/projects/${proj.slug}`} className="aspect-[16/10] overflow-hidden">
                          <img
                            src={proj.heroImageUrl}
                            alt={proj.heroImageAlt}
                            width={1200}
                            height={750}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-[var(--pc-text-muted)]">
                              <span className="font-medium text-[var(--pc-primary)]">
                                {proj.launchStatus}
                              </span>
                              <span className="font-mono text-[11px]">{proj.reraNumber}</span>
                            </div>
                            <h3 className="mt-2 text-lg font-semibold tracking-tight text-[var(--pc-text)]">
                              <Link href={`/projects/${proj.slug}`} className="hover:text-[var(--pc-primary)]">
                                {proj.name}
                              </Link>
                            </h3>
                            <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                              {proj.locality}, {proj.city} • {proj.possessionDate}
                            </p>
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-xs">
                            <span className="tabular-nums font-semibold text-[var(--pc-text)]">
                              From {formatMoney(proj.startingPriceMinor, proj.city === 'Dubai' ? 'AED' : 'INR', { style: 'compact' })}
                            </span>
                            <span className="tabular-nums text-[var(--pc-text-muted)]">
                              {proj.availableUnits}/{proj.totalUnits} available
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          return null;
        })}

      <EditorialContentSections
        journalHeading={bundle.sections.journalHeading}
        journalLead={bundle.sections.journalLead}
        blogPosts={bundle.blogPosts}
        faqsHeading={bundle.sections.faqsHeading}
        faqsLead={bundle.sections.faqsLead}
        faqs={bundle.faqs}
      />
    </PortalShell>
  );
}

export function ListingDirectoryView({
  bundle,
  title,
  subtitle,
  defaultTransaction = 'All',
  defaultVariant = 'all',
  defaultCity = 'All Cities',
  initialKeyword = '',
  breadcrumbs,
}: {
  bundle: PublicPortalBundleDto;
  title: string;
  subtitle: string;
  defaultTransaction?: 'All' | PublicTransactionType;
  defaultVariant?: 'all' | PublicPropertyVariant;
  defaultCity?: string;
  initialKeyword?: string;
  breadcrumbs: { label: string; href?: string }[];
}) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [searchState, setSearchState] = useState<HeroSearchState>({
    transaction: defaultTransaction,
    location: defaultCity,
    propertyType: defaultVariant,
    priceRangeLabel: 'Any Budget',
  });

  const matchingListings = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return bundle.listings;
    return bundle.listings.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.locality.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    );
  }, [bundle.listings, keyword]);

  return (
    <PortalShell bundle={bundle} breadcrumbs={breadcrumbs}>
      <section className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
                {subtitle}
              </p>
            </div>
            <div className="w-full md:w-80">
              <label htmlFor="dir-keyword" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Keyword Filter
              </label>
              <input
                id="dir-keyword"
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search locality, BHK, RERA..."
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 text-sm text-[var(--pc-text)]"
              />
            </div>
          </div>
        </div>
      </section>

      <CuratedListingsSection
        heading="Matching Residences & Estates"
        lead="Inspect floor plates, RERA records, and live availability."
        listings={matchingListings}
        priceRanges={bundle.hero.priceRanges}
        searchState={searchState}
        onChangeSearch={setSearchState}
        stickyControls
        onResetAll={() => {
          setKeyword('');
          setSearchState({
            transaction: defaultTransaction,
            location: defaultCity,
            propertyType: defaultVariant,
            priceRangeLabel: 'Any Budget',
          });
        }}
      />
    </PortalShell>
  );
}
