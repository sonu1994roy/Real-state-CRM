import type { UaeCatalogueListing, UaeDiscoveryInput, UaeDiscoveryResult } from '@propcrm/types';

const sampleDefaults = { permitNumber: null, madmounUrl: null, madmounQrUrl: null };
const sampleListings: UaeCatalogueListing[] = [
  {
    ...sampleDefaults,
    id: 'sample-marina',
    transaction: 'buy',
    propertyType: 'ready',
    title: 'Marina waterfront apartment',
    titleAr: 'شقة على الواجهة البحرية في المارينا',
    community: 'Dubai Marina',
    communityAr: 'دبي مارينا',
    description: 'An open living area, two ensuite bedrooms and a deep balcony.',
    descriptionAr: 'مساحة معيشة مفتوحة وغرفتا نوم بحمامين داخليين وشرفة واسعة.',
    priceAed: 2450000,
    bedrooms: 2,
    bathrooms: 3,
    areaSqFt: 1370,
    imageUrl: '/images/prop-facade-tower.png',
  },
  {
    ...sampleDefaults,
    id: 'sample-hills',
    transaction: 'buy',
    propertyType: 'off_plan',
    title: 'Dubai Hills garden residence',
    titleAr: 'منزل بحديقة في دبي هيلز',
    community: 'Dubai Hills Estate',
    communityAr: 'دبي هيلز استيت',
    description: 'A three-bedroom garden residence with generous indoor and outdoor living space.',
    descriptionAr: 'منزل بثلاث غرف نوم وحديقة ومساحات معيشة داخلية وخارجية واسعة.',
    priceAed: 3750000,
    bedrooms: 3,
    bathrooms: 4,
    areaSqFt: 2180,
    imageUrl: '/images/prop-courtyard-terrace.png',
  },
  {
    ...sampleDefaults,
    id: 'sample-downtown',
    transaction: 'rent',
    propertyType: 'ready',
    title: 'Downtown furnished studio',
    titleAr: 'استوديو مفروش في وسط دبي',
    community: 'Downtown Dubai',
    communityAr: 'وسط دبي',
    description: 'A furnished apartment with a compact layout and a full kitchen.',
    descriptionAr: 'شقة مفروشة بتصميم عملي ومطبخ متكامل.',
    priceAed: 95000,
    bedrooms: 0,
    bathrooms: 1,
    areaSqFt: 560,
    imageUrl: '/images/prop-interior-stone.png',
  },
];

export function previewDiscovery({
  query,
  page = 1,
  ...explicit
}: UaeDiscoveryInput): UaeDiscoveryResult {
  const text = query?.toLowerCase() ?? '';
  const selected =
    text &&
    sampleListings.find(
      ({ community, communityAr }) =>
        text.includes(community.toLowerCase()) || (communityAr && text.includes(communityAr)),
    );
  const filters = { ...(selected && { community: selected.community }), ...explicit };
  const items = sampleListings.filter(
    (item) =>
      (!filters.transaction || item.transaction === filters.transaction) &&
      (!filters.propertyType || item.propertyType === filters.propertyType) &&
      (filters.bedrooms == null || item.bedrooms === filters.bedrooms) &&
      (!filters.maxPriceAed || item.priceAed <= filters.maxPriceAed) &&
      (!filters.community ||
        [item.community, item.communityAr].some((community) =>
          community?.toLowerCase().includes(filters.community!.toLowerCase()),
        )),
  );
  return {
    items,
    filters,
    page,
    pageSize: 12,
    total: items.length,
    interpretation: query ? 'rules' : 'filters',
  };
}
