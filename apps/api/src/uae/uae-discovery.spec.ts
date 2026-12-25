import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
