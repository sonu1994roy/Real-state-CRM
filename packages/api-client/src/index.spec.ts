import { describe, expect, it } from 'vitest';
import { createApiClient, leadQuickFormSchema, publicEnquiryFormSchema } from './index';

describe('@propcrm/api-client', () => {
  it('returns OpenAPI-shaped mock session context and module datasets', async () => {
    const client = createApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      useMock: true,
      mockDelayMs: 0,
    });

    const builderCtx = await client.getSessionContext({ tenantKey: 'builder', persona: 'manager' });
    expect(builderCtx.tenant.modules['module.builder']).toBe(true);
    expect(builderCtx.tenant.modules['module.brokerage']).toBe(false);

    const brokerageCtx = await client.getSessionContext({
      tenantKey: 'brokerage',
      persona: 'partner',
    });
    expect(brokerageCtx.tenant.modules['module.brokerage']).toBe(true);
    expect(brokerageCtx.user.dataScope).toBe('own');

    const leads = await client.getLeads();
    const projects = await client.getProjects();
    const pages = await client.getWebsitePages();
    expect(leads.length).toBeGreaterThanOrEqual(5);
    expect(projects.length).toBe(5);
    expect(pages.length).toBeGreaterThanOrEqual(2);
  });

  it('serves Public Portal DTOs covering builder, resale, rental, commercial without private CRM fields', async () => {
    const client = createApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      useMock: true,
      mockDelayMs: 0,
    });

    const bundle = await client.getPublicPortalContent();
    expect(bundle.hero.headline.length).toBeGreaterThan(10);
    expect(bundle.headerMenus.length).toBeGreaterThanOrEqual(4);
    expect(bundle.listings.length).toBeGreaterThanOrEqual(8);
    expect(bundle.blogPosts.length).toBeGreaterThanOrEqual(3);
    expect(bundle.faqs.length).toBeGreaterThanOrEqual(3);

    const variants = new Set(bundle.listings.map((item) => item.variant));
    expect(variants).toEqual(new Set(['builder_unit', 'resale', 'rental', 'commercial', 'land']));

    const statuses = new Set(bundle.listings.map((item) => item.status));
    expect(statuses.has('available')).toBe(true);
    expect(statuses.has('under_offer')).toBe(true);
    expect(statuses.has('sold')).toBe(true);
    expect(statuses.has('rented')).toBe(true);

    const serialized = JSON.stringify(bundle.listings);
    for (const privateKey of ['ownerPhone', 'costPrice', 'mandateStatus', 'commission']) {
      expect(serialized).not.toContain(privateKey);
    }

    const single = await client.getPublicListingById('PUB-01');
    expect(single?.id).toBe('PUB-01');
    const bySlug = await client.getPublicListingById('horizon-reserve-sky-villa-worli');
    expect(bySlug?.id).toBe('PUB-01');

    // Stateful enquiry -> CRM lead routing check + reset
    const beforeLeads = await client.getLeads();
    const receipt = await client.submitPublicEnquiry({
      propertyId: 'PUB-01',
      propertyTitle: 'Horizon Reserve Sky Villa',
      formKind: 'site_visit',
      name: 'Meera Iyer',
      phone: '+91 98209 11223',
      preferredDate: '2026-12-22',
      consentAccepted: true,
    });
    expect(receipt.routedLeadId).toBeTruthy();
    const afterLeads = await client.getLeads();
    expect(afterLeads.length).toBe(beforeLeads.length + 1);
    await client.resetDemoData();
    const resetLeads = await client.getLeads();
    expect(resetLeads.length).toBe(beforeLeads.length);
  });

  it('validates quick lead and public enquiry schemas with DPDP consent', () => {
    const invalid = leadQuickFormSchema.safeParse({
      name: 'R',
      phone: '123',
      source: '',
      consentAccepted: false,
    });
    expect(invalid.success).toBe(false);

    const valid = leadQuickFormSchema.safeParse({
      name: 'Rahul Menon',
      phone: '+971501234821',
      source: 'Website',
      consentAccepted: true,
    });
    expect(valid.success).toBe(true);

    const badEnquiry = publicEnquiryFormSchema.safeParse({
      name: 'A',
      phone: '123',
      consentAccepted: false,
    });
    expect(badEnquiry.success).toBe(false);

    const okEnquiry = publicEnquiryFormSchema.safeParse({
      name: 'Nandini Rao',
      phone: '+91 98201 44510',
      email: 'nandini@example.in',
      preferredDate: '2026-12-20',
      consentAccepted: true,
    });
    expect(okEnquiry.success).toBe(true);
  });

  it('supports RFP workflows, masked AI credentials, 3D/360 media, and Dubai NL discovery', async () => {
    const client = createApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      useMock: true,
      mockDelayMs: 0,
    });

    const rfps = await client.getPublicRfps();
    expect(rfps.some((r) => r.code === 'RFP-CN-2026-01')).toBe(true);

    const updatedAgent = await client.updateAiAgent('property_discovery', {
      apiKey: 'sk-test-enterprise-secret-9988',
    });
    expect(updatedAgent?.hasApiKey).toBe(true);
    expect(updatedAgent?.maskedApiKey).toBe('sk-t••••9988');
    expect(updatedAgent).not.toHaveProperty('apiKey');

    const aiRes = await client.aiDiscoverPublic({
      query: 'Find a 2-bedroom apartment in Dubai Marina under AED 2.5 million',
    });
    expect(aiRes.matches.length).toBeGreaterThan(0);
    expect(aiRes.matches[0]?.currency).toBe('AED');

    const media = await client.getPropertyMedia('PUB-DXB-01');
    expect(media.some((m) => m.kind === 'panorama_360')).toBe(true);
    expect(media.some((m) => m.kind === 'model_3d')).toBe(true);
    expect(media.some((m) => m.kind === 'floorplan_2d')).toBe(true);
  });
});
