'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type {
  PublicHeroDto,
  PublicLocationSuggestionDto,
  PublicPropertyVariant,
  PublicTransactionType,
} from '@propcrm/types';
import { Button } from '@propcrm/ui';
import { ArrowRight, Building2, Clock, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { publicApiClient } from '@/lib/publicApi';

export interface HeroSearchState {
  transaction: 'All' | PublicTransactionType;
  location: string;
  propertyType: 'all' | PublicPropertyVariant;
  priceRangeLabel: string;
  keyword?: string;
}

export interface EditorialHeroSearchProps {
  hero: PublicHeroDto;
  searchState: HeroSearchState;
  onChangeSearch: (next: HeroSearchState) => void;
  onSubmitSearch: () => void;
  onResetSearch?: () => void;
}

const RECENT_SEARCHES_KEY = 'propcrm_recent_searches_v1';

export function EditorialHeroSearch({
  hero,
  searchState,
  onChangeSearch,
  onSubmitSearch,
  onResetSearch,
}: EditorialHeroSearchProps) {
  const [locQuery, setLocQuery] = useState(
    searchState.location === 'All Cities' ? '' : searchState.location,
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<PublicLocationSuggestionDto[]>([]);
  const [recentLocations, setRecentLocations] = useState<string[]>([]);
  const [isPinned, setIsPinned] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [placeholderHeight, setPlaceholderHeight] = useState<number>(108);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (searchState.location === 'All Cities' && !searchState.keyword) {
      setLocQuery('');
    }
  }, [searchState.location, searchState.keyword]);

  useEffect(() => {
    let rafId = 0;
    const evaluateScroll = () => {
      rafId = 0;
      const sentinel = sentinelRef.current;
      if (!sentinel) return;
      const headerHeight = window.innerWidth >= 640 ? 68 : 64;
      const rect = sentinel.getBoundingClientRect();
      const shouldPin = rect.top <= headerHeight - 8;
      if (!shouldPin && formRef.current) {
        const measured = formRef.current.offsetHeight;
        if (measured > 40) setPlaceholderHeight(measured);
      }
      setIsPinned(shouldPin);
    };
    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(evaluateScroll);
    };
    evaluateScroll();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  const hasActiveFilter =
    searchState.transaction !== 'All' ||
    searchState.location !== 'All Cities' ||
    searchState.propertyType !== 'all' ||
    searchState.priceRangeLabel !== 'Any Budget' ||
    Boolean(searchState.keyword);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]');
      if (Array.isArray(saved)) setRecentLocations(saved.slice(0, 4));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void publicApiClient.getLocationSuggestions(locQuery).then(setSuggestions);
    }, 180);
    return () => clearTimeout(t);
  }, [locQuery]);

  const applyLocationSelection = (cityName: string, keywordVal?: string) => {
    setLocQuery(keywordVal ?? (cityName === 'All Cities' ? '' : cityName));
    setDropdownOpen(false);
    if (cityName !== 'All Cities') {
      const nextRecent = [keywordVal ?? cityName, ...recentLocations.filter((r) => r !== (keywordVal ?? cityName))].slice(0, 4);
      setRecentLocations(nextRecent);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextRecent));
      } catch {
        // ignore
      }
    }
    onChangeSearch({
      ...searchState,
      location: cityName,
      keyword: keywordVal && keywordVal !== cityName ? keywordVal.split(',')[0] : '',
    });
  };

  return (
    <section className="border-b border-[var(--pc-border)] bg-[var(--pc-bg)] pb-12 pt-8 sm:pb-16 sm:pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <h1 className="font-editorial text-4xl leading-[1.12] tracking-normal text-[var(--pc-text)] sm:text-5xl lg:text-[54px]">
              {hero.headline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--pc-text-secondary)] sm:text-lg">
              {hero.subheadline}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              <Link
                href={hero.featuredPropertyHref}
                className="inline-flex items-center gap-2 border-b border-[var(--pc-primary)] pb-0.5 font-medium text-[var(--pc-primary)] transition-colors hover:text-[var(--pc-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
              >
                <span>{hero.featuredPropertyLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/post-property"
                className="inline-flex items-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--pc-text)] transition-colors hover:border-[var(--pc-primary)] hover:text-[var(--pc-primary)]"
              >
                <span>Sell or Rent Your Property</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/track-submission"
                className="text-xs font-medium text-[var(--pc-text-secondary)] underline underline-offset-4 hover:text-[var(--pc-primary)]"
              >
                Track Owner Submission
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]">
              <img
                src={hero.imageUrl}
                alt={hero.imageAlt}
                width={1400}
                height={960}
                fetchPriority="high"
                loading="eager"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Scroll sentinel preserves height so docking filter bar causes zero CLS */}
        <div ref={sentinelRef} aria-hidden="true" className="mt-8 h-px w-full" />
        {isPinned ? (
          <div aria-hidden="true" style={{ height: placeholderHeight }} />
        ) : null}

        {/* Floating architectural search bar — docks fixed below header on scroll */}
        <form
          ref={formRef}
          data-pinned={isPinned ? 'true' : 'false'}
          onSubmit={(e) => {
            e.preventDefault();
            setMobileFiltersOpen(false);
            onSubmitSearch();
          }}
          aria-label="Property portfolio search"
          className={
            isPinned
              ? 'fixed left-0 right-0 top-16 z-20 border-b border-[var(--pc-border)] bg-[var(--pc-surface)]/95 backdrop-blur-md shadow-[0_8px_20px_-8px_rgb(24_24_27_/_0.1)] sm:top-[68px]'
              : 'relative z-10 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4 shadow-[0_8px_24px_-8px_rgb(24_24_27_/_0.06)] sm:p-5'
          }
        >
          <div className={isPinned ? 'mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8' : ''}>
            <div className={isPinned ? 'grid gap-2.5 md:grid-cols-12 md:items-center' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end'}>
              <div className={isPinned ? 'flex items-center gap-2 md:col-span-3' : 'sm:col-span-2 lg:col-span-3'}>
                <div className="flex-1">
                  <span className={isPinned ? 'sr-only' : 'block text-xs font-medium text-[var(--pc-text-secondary)]'}>
                    Mode
                  </span>
                  <div
                    role="group"
                    aria-label="Buy or Rent filter"
                    className={
                      isPinned
                        ? 'grid grid-cols-3 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-0.5'
                        : 'mt-1.5 grid grid-cols-3 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-0.5'
                    }
                  >
                    {(['All', 'Buy', 'Rent'] as const).map((mode) => {
                      const active = searchState.transaction === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            onChangeSearch({ ...searchState, transaction: mode })
                          }
                          className={
                            active
                              ? 'h-8 rounded-[4px] bg-[var(--pc-primary)] text-xs font-medium text-[var(--pc-primary-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]'
                              : 'h-8 rounded-[4px] text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]'
                          }
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isPinned ? (
                  <div className="flex items-center gap-1.5 md:hidden">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-expanded={mobileFiltersOpen}
                      onClick={() => setMobileFiltersOpen((prev) => !prev)}
                      leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Filter
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Go
                    </Button>
                  </div>
                ) : null}
              </div>

              <div
                className={
                  isPinned && !mobileFiltersOpen
                    ? 'hidden md:contents'
                    : 'contents'
                }
              >
                <div className={isPinned ? 'relative md:col-span-3' : 'relative lg:col-span-3'}>
                  <label
                    htmlFor="hero-location"
                    className={isPinned ? 'md:sr-only block text-xs font-medium text-[var(--pc-text-secondary)]' : 'block text-xs font-medium text-[var(--pc-text-secondary)]'}
                  >
                    Location / Locality / Project
                  </label>
                  <input
                    id="hero-location"
                    type="search"
                    autoComplete="off"
                    placeholder="City, locality, project, or PIN..."
                    value={locQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLocQuery(v);
                      setDropdownOpen(true);
                      if (!v.trim()) {
                        onChangeSearch({ ...searchState, location: 'All Cities', keyword: '' });
                      } else {
                        onChangeSearch({ ...searchState, location: 'All Cities', keyword: v });
                      }
                    }}
                    className={
                      isPinned
                        ? 'mt-1 md:mt-0 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                        : 'mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                    }
                  />

                  {dropdownOpen ? (
                    <div
                      role="listbox"
                      aria-label="Location suggestions"
                      className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-72 overflow-y-auto rounded-[4px] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] p-2 shadow-[var(--pc-shadow-overlay)]"
                    >
                      <button
                        type="button"
                        onMouseDown={() => applyLocationSelection('All Cities', '')}
                        className="flex w-full items-center justify-between rounded-[4px] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--pc-primary)] hover:bg-[var(--pc-surface-muted)]"
                      >
                        <span>All Indian Cities</span>
                        <span className="text-[11px] text-[var(--pc-text-muted)]">Reset</span>
                      </button>

                      {recentLocations.length > 0 && !locQuery ? (
                        <div className="mt-1.5 border-t border-[var(--pc-border)] pt-1.5">
                          <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--pc-text-muted)]">
                            Recent Searches
                          </p>
                          {recentLocations.map((rec) => (
                            <button
                              key={rec}
                              type="button"
                              onMouseDown={() => applyLocationSelection('All Cities', rec)}
                              className="flex w-full items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-xs text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]"
                            >
                              <Clock className="h-3 w-3 text-[var(--pc-text-muted)]" aria-hidden="true" />
                              <span>{rec}</span>
                            </button>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-1.5 border-t border-[var(--pc-border)] pt-1.5">
                        <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--pc-text-muted)]">
                          Popular Markets &amp; Projects
                        </p>
                        {suggestions.map((sug) => (
                          <button
                            key={sug.id}
                            type="button"
                            onMouseDown={() =>
                              applyLocationSelection(
                                sug.city,
                                sug.kind === 'city' ? sug.city : sug.label,
                              )
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left hover:bg-[var(--pc-surface-muted)]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {sug.kind === 'project' ? (
                                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--pc-primary)]" aria-hidden="true" />
                              ) : (
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--pc-primary)]" aria-hidden="true" />
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-[var(--pc-text)]">
                                  {sug.label}
                                </p>
                                <p className="truncate text-[11px] text-[var(--pc-text-muted)]">
                                  {sug.sublabel}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 tabular-nums text-[11px] text-[var(--pc-text-secondary)]">
                              {sug.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className={isPinned ? 'md:col-span-2' : 'lg:col-span-2'}>
                  <label
                    htmlFor="hero-property-type"
                    className={isPinned ? 'md:sr-only block text-xs font-medium text-[var(--pc-text-secondary)]' : 'block text-xs font-medium text-[var(--pc-text-secondary)]'}
                  >
                    Property Type
                  </label>
                  <select
                    id="hero-property-type"
                    value={searchState.propertyType}
                    onChange={(e) =>
                      onChangeSearch({
                        ...searchState,
                        propertyType: e.target.value as HeroSearchState['propertyType'],
                      })
                    }
                    className={
                      isPinned
                        ? 'mt-1 md:mt-0 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                        : 'mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                    }
                  >
                    {hero.propertyTypes.map((pt) => (
                      <option key={pt.value} value={pt.value}>
                        {pt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={isPinned ? 'md:col-span-2' : 'lg:col-span-2'}>
                  <label
                    htmlFor="hero-price-range"
                    className={isPinned ? 'md:sr-only block text-xs font-medium text-[var(--pc-text-secondary)]' : 'block text-xs font-medium text-[var(--pc-text-secondary)]'}
                  >
                    Price Range
                  </label>
                  <select
                    id="hero-price-range"
                    value={searchState.priceRangeLabel}
                    onChange={(e) =>
                      onChangeSearch({ ...searchState, priceRangeLabel: e.target.value })
                    }
                    className={
                      isPinned
                        ? 'mt-1 md:mt-0 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                        : 'mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20'
                    }
                  >
                    {hero.priceRanges.map((range) => (
                      <option key={range.label} value={range.label}>
                        {range.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={isPinned ? 'hidden md:flex md:col-span-2 items-center gap-1.5' : 'sm:col-span-2 lg:col-span-2 flex items-center gap-1.5'}>
                  {isPinned && hasActiveFilter && onResetSearch ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Reset search filters"
                      title="Reset filters"
                      onClick={() => {
                        setLocQuery('');
                        onResetSearch();
                      }}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    className="w-full"
                    leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                  >
                    Explore
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
