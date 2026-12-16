'use client';

import { useState } from 'react';
import type { PublicPortalBundleDto } from '@propcrm/types';
import type { HeroSearchState } from './EditorialHeroSearch';
import { CuratedListingsSection } from './CuratedListingsSection';

export function CityListingsShell({
  bundle,
  cityName,
  localityName,
}: {
  bundle: PublicPortalBundleDto;
  cityName: string;
  localityName?: string;
}) {
  const [searchState, setSearchState] = useState<HeroSearchState>({
    transaction: 'All',
    location: cityName,
    propertyType: 'all',
    priceRangeLabel: 'Any Budget',
  });

  const listings = localityName
    ? bundle.listings.filter(
        (l) =>
          l.city.toLowerCase() === cityName.toLowerCase() &&
          l.locality.toLowerCase().includes(localityName.toLowerCase()),
      )
    : bundle.listings;

  return (
    <CuratedListingsSection
      heading={localityName ? `${localityName} Portfolio` : `${cityName} Available Inventory`}
      lead="All active builder allocations, exclusive mandates, and commercial spaces."
      listings={listings}
      priceRanges={bundle.hero.priceRanges}
      searchState={searchState}
      onChangeSearch={setSearchState}
      stickyControls
      onResetAll={() =>
        setSearchState({
          transaction: 'All',
          location: cityName,
          propertyType: 'all',
          priceRangeLabel: 'Any Budget',
        })
      }
    />
  );
}
