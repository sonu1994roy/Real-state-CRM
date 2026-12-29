import { afterEach, describe, expect, it, vi } from 'vitest';
import { scoreAndMatchStock } from './uae-agent.service';
import { normalizeExternalFeedItems } from './uae-connectors.service';
import { parseBuyerPreferences, UaeDiscoveryInterpreter } from './uae-discovery';
import { qualifyBuyer } from './uae-buyers.service';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Dubai discovery', () => {
  it('interprets Arabic digits and keeps a UAE rental budget annual', () => {
    expect(
      parseBuyerPreferences('إيجار غرفتي نوم في دبي مارينا حتى ٩٬٠٠٠ درهم شهريًا', ['دبي مارينا']),
    ).toEqual({ transaction: 'rent', community: 'دبي مارينا', bedrooms: 2, maxPriceAed: 108000 });
  });

  it('finds English bedroom words and preserves studio qualification', () => {
    expect(
      parseBuyerPreferences('Buy a two-bedroom home in Dubai Marina under AED 2.5m', [
        'Dubai Marina',
      ]),
    ).toEqual({ transaction: 'buy', community: 'Dubai Marina', bedrooms: 2, maxPriceAed: 2500000 });
    expect(qualifyBuyer({ requirements: { bedrooms: 0 } })).toMatchObject({ points: 20 });
    expect(parseBuyerPreferences('Buy a studio under USD 250k', [])).toEqual({
      transaction: 'buy',
      bedrooms: 0,
    });
  });

  it('rejects malformed model filters and omits contact fields from the request', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-provider-key');
    vi.stubEnv('UAE_OPENAI_MODEL', 'test-structured-model');
    const provider = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        output: [{ type: 'message', content: [{ type: 'output_text', text: '{"bedrooms": -2}' }] }],
      }),
    );
    vi.stubGlobal('fetch', provider);

    expect(
      await new UaeDiscoveryInterpreter().fromModel(
        'Rent a studio. Call +971 50 123 4567 or a@example.com.',
      ),
    ).toBeUndefined();
    const body = JSON.parse(String(provider.mock.calls[0]?.[1]?.body));
    expect(body.store).toBe(false);
    expect(body.input).toContain('Rent a studio');
    expect(body.input).not.toContain('a@example.com');
    expect(body.input).not.toContain('+971');
  });

  it('ranks matching Dubai inventory accurately for AI buyer & investor matching', () => {
    const fakeListings = [
      {
        id: 'lst-marina',
        title: 'Marina Crest 2BR Sea View',
        titleAr: 'مارينا كريست',
        locality: 'Dubai Marina',
        localityAr: 'دبي مارينا',
        description: 'Ready 2BR',
        descriptionAr: null,
        transaction: 'Buy',
        variant: 'ready',
        priceMinor: 210000000n,
        bedrooms: 2,
        bathrooms: 2,
        areaSqFt: 1320,
        images: [],
        permitNumber: '71190011',
        madmounUrl: 'https://dubailand.gov.ae/verify/1',
        madmounQrUrl: 'https://dubailand.gov.ae/qr/1.png',
      },
      {
        id: 'lst-jvc',
        title: 'JVC Studio',
        titleAr: null,
        locality: 'JVC',
        localityAr: null,
        description: 'Studio',
        descriptionAr: null,
        transaction: 'Buy',
        variant: 'off_plan',
        priceMinor: 75000000n,
        bedrooms: 0,
        bathrooms: 1,
        areaSqFt: 480,
        images: [],
        permitNumber: '71190022',
        madmounUrl: 'https://dubailand.gov.ae/verify/2',
        madmounQrUrl: 'https://dubailand.gov.ae/qr/2.png',
      },
    ] as never[];

    const ranked = scoreAndMatchStock(fakeListings, {
      transaction: 'buy',
      community: 'Dubai Marina',
      bedrooms: 2,
      maxPriceAed: 2500000,
    });
    expect(ranked[0]?.id).toBe('lst-marina');
    expect(ranked[0]?.fitScore).toBeGreaterThan(ranked[1]?.fitScore ?? 0);
  });

  it('normalizes Property Finder and Bayut feed schemas cleanly', () => {
    const pf = normalizeExternalFeedItems('property_finder', [
      {
        reference_number: 'PF-881',
        title_en: 'Downtown Sky Residence',
        community_name: 'Downtown Dubai',
        offering_type: 'RS',
        completion_status: 'off_plan',
        price_aed: 3450000,
        bedrooms_count: 2,
        bathrooms_count: 3,
        size_sqft: 1450,
        trakheesi_permit: '712000991',
      },
    ]);
    expect(pf[0]).toMatchObject({
      externalId: 'PF-881',
      transaction: 'buy',
      propertyType: 'off_plan',
      community: 'Downtown Dubai',
      priceAed: 3450000,
      permitNumber: '712000991',
    });

    const bayut = normalizeExternalFeedItems('bayut', [
      {
        externalID: 'BYT-402',
        title: 'Marina Gate Yearly Rental',
        location: 'Dubai Marina',
        purpose: 'for-rent',
        price: 195000,
        rooms: 2,
        baths: 2,
        area: 1200,
      },
    ]);
    expect(bayut[0]).toMatchObject({
      externalId: 'BYT-402',
      transaction: 'rent',
      priceAed: 195000,
      bedrooms: 2,
    });
  });
});
