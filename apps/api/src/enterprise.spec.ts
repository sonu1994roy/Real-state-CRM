import 'reflect-metadata';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JwtService } from '@nestjs/jwt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuthService } from './auth/auth.service';
import type { AuthenticatedActor } from './common/guards/rbac.guard';
import { AiPlatformService, encryptCredential } from './ai/ai.service';
import { PrismaService } from './prisma/prisma.service';
import { PublicController } from './public/public.controller';
import { RfpService } from './rfp/rfp.service';
import { UaeDiscoveryInterpreter } from './uae/uae-discovery';

const envPath = resolve(__dirname, '../.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(?:"([^"]*)"|(.*))$/);
    const key = m?.[1];
    if (key && !process.env[key]) {
      process.env[key] = (m[2] ?? m[3] ?? '').trim();
    }
  }
}

describe('Enterprise Platform (RFP, Encrypted AI Config, Media & Public Discovery)', () => {
  const prisma = new PrismaService();
  const jwt = new JwtService({
    secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
  });
  const authService = new AuthService(prisma, jwt);
  const rfpService = new RfpService(prisma);
  const aiService = new AiPlatformService(prisma, new UaeDiscoveryInterpreter());
  const publicController = new PublicController(prisma, authService);

  let adminActor: AuthenticatedActor;
  let createdRfpId: string | undefined;

  beforeAll(async () => {
    await prisma.$connect();
    const login = (await authService.login({
      email: 'admin@apexhorizon.in',
      password: 'PropCrm@2026',
    })) as { accessToken: string };
    adminActor = await jwt.verifyAsync<AuthenticatedActor>(login.accessToken, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
    });
  });

  afterAll(async () => {
    if (createdRfpId) {
      await prisma.rfpProposal.deleteMany({ where: { rfpId: createdRfpId } });
      await prisma.rfp.deleteMany({ where: { id: createdRfpId } });
    }
    await prisma.$disconnect();
  });

  it('encrypts AI provider credentials cleanly and masks output', () => {
    const raw = 'sk-propcrm-super-secret-998877wxyz';
    const { encrypted, masked } = encryptCredential(raw);
    expect(encrypted.split(':')).toHaveLength(3);
    expect(encrypted).not.toContain('propcrm-super-secret');
    expect(masked).toBe('sk-p••••wxyz');
  });

  it('manages configurable RFPs, hides drafts from public API, and computes weighted vendor scores', async () => {
    const existing = await rfpService.listAdminRfps(adminActor);
    expect(existing.some((r) => r.slug.includes('castle-nest-ai-real-estate-platform-rfp'))).toBe(
      true,
    );

    const draft = await rfpService.createRfp(adminActor, {
      title: 'Test Draft CRM Telephony Connector RFP',
      summary: 'Draft specification not yet public.',
      descriptionHtml: '<p>Draft body</p>',
      scopeItems: ['SIP Trunk Integration'],
      eligibilityCriteria: ['UAE TDRA compliant'],
      evaluationCriteria: [
        { key: 'arch', label: 'Architecture', weight: 60 },
        { key: 'cost', label: 'Cost', weight: 40 },
      ],
      budgetCapMinor: 15000000,
      submissionDeadline: new Date(Date.now() + 14 * 86400_000).toISOString(),
    });
    createdRfpId = draft.id;

    // Draft RFP must NOT appear in public listing
    const publicBefore = await rfpService.listPublicRfps();
    expect(publicBefore.some((r) => r.id === draft.id)).toBe(false);

    // Publish RFP, submit proposal, and run weighted evaluation (80*0.6 + 90*0.4 = 84)
    const published = await rfpService.setPublish(adminActor, draft.id, true);
    expect(published.status).toBe('published');

    const submitted = await rfpService.submitPublicProposal(published.slug, {
      companyName: 'Emirates PropTech Labs LLC',
      contactName: 'Zayed Al Nahyan',
      email: 'bids@emiratesproptech.ae',
      phone: '+971501112233',
      companyProfile: 'Enterprise UAE PropTech integrator.',
      executiveSummary: 'Full SIP + WhatsApp + AI stack.',
      implementationBudgetMinor: 12000000,
      recurringCostMinor: 1500000,
      deliveryTimelineWeeks: 10,
      capabilities: ['UAE Real Estate', 'WhatsApp Cloud API'],
      documentUrls: ['https://example.com/proposal.pdf'],
    });

    const evaluated = await rfpService.evaluateProposal(
      adminActor,
      draft.id,
      submitted.id,
      {
        criteriaScores: { arch: 80, cost: 90 },
        comments: 'Strong technical fit.',
        recommendation: 'shortlist',
      },
    );
    expect(evaluated.weightedScore).toBe(84);
    expect(evaluated.status).toBe('shortlisted');
  });

  it('provisions 5 AI agents, masks API secrets, scores leads, and serves public AI discovery', async () => {
    const agents = await aiService.listAgents(adminActor);
    expect(agents.length).toBeGreaterThanOrEqual(5);

    const updated = await aiService.updateAgent(adminActor, 'property_discovery', {
      apiKey: 'sk-test-vault-alpha-4422',
      temperature: 0.2,
    });
    expect(updated.hasApiKey).toBe(true);
    expect(updated.maskedApiKey).toBe('sk-t••••4422');
    expect(updated).not.toHaveProperty('apiKey');
    expect(updated).not.toHaveProperty('encryptedApiKey');

    const scoring = await aiService.getLeadScoringInsights(adminActor);
    expect(Array.isArray(scoring)).toBe(true);

    const discovery = await aiService.publicDiscover({
      query: 'Find a 2-bedroom apartment in Dubai Marina under AED 2.5 million',
    });
    expect(discovery.interpretedFilters).toBeTruthy();
    expect(Array.isArray(discovery.matches)).toBe(true);
  });

  it('projects mediaAssets and zero private owner fields on /public/listings', async () => {
    const listings = await publicController.getListings();
    expect(listings.length).toBeGreaterThan(0);
    for (const item of listings) {
      expect(item).toHaveProperty('mediaAssets');
      expect(item).toHaveProperty('currency');
      expect(item).not.toHaveProperty('ownerName');
      expect(item).not.toHaveProperty('ownerPhone');
      expect(item).not.toHaveProperty('costPrice');
    }
  });
});
