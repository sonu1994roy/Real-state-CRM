import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { RfpService } from './rfp.service';

const adminActor: AuthenticatedActor = {
  userId: 'usr_admin_01',
  tenantId: 'ten_builder_01',
  email: 'vikram@apexhorizon.in',
  name: 'Vikramaditya Sen',
  persona: 'admin',
  dataScope: 'tenant',
  teamName: 'HQ',
  permissions: ['*:*'],
  modules: { 'module.builder': true, 'module.website': true },
};

const managerActor: AuthenticatedActor = {
  userId: 'usr_mgr_01',
  tenantId: 'ten_builder_01',
  email: 'priya@apexhorizon.in',
  name: 'Priya Nair',
  persona: 'manager',
  dataScope: 'team',
  teamName: 'South Luxury',
  permissions: ['rfp:view', 'rfp:create', 'rfp:edit', 'proposal:view', 'proposal:score'],
  modules: { 'module.builder': true },
};

const partnerActorA: AuthenticatedActor = {
  userId: 'usr_partner_01',
  tenantId: 'ten_builder_01',
  email: 'arjun@bridgecapital.demo',
  name: 'Arjun Malhotra',
  persona: 'partner',
  dataScope: 'own',
  teamName: 'Partners',
  permissions: ['rfp:view', 'proposal:view', 'proposal:submit', 'proposal:edit'],
  modules: { 'module.partners': true },
};

const partnerActorB: AuthenticatedActor = {
  userId: 'usr_partner_02',
  tenantId: 'ten_builder_01',
  email: 'competitor@rivalbrokers.ae',
  name: 'Rival Broker',
  persona: 'partner',
  dataScope: 'own',
  teamName: 'Partners',
  permissions: ['rfp:view', 'proposal:view', 'proposal:submit'],
  modules: { 'module.partners': true },
};

describe('Real Estate RFP Lifecycle, Approval, Competitor Isolation & Requirements', () => {
  it('enforces 100% evaluation criteria weights, timeline validity, and strict approval state transitions', async () => {
    const prisma = new PrismaService();
    const rfpService = new RfpService(prisma);

    // 1. Criteria weights != 100% rejected
    await expect(
      rfpService.createRfp(managerActor, {
        rfpType: 'RFP',
        category: 'office_space',
        title: 'Invalid Weight Test Office RFP',
        summary: 'Summary for weight validation test.',
        descriptionHtml: '<p>Full technical & commercial scope for HQ leasing.</p>',
        scopeItems: ['10,000 sq.ft. office'],
        eligibilityCriteria: ['DLD Broker'],
        evaluationCriteria: [
          { key: 'suitability', label: 'Suitability', weight: 60 },
          { key: 'price', label: 'Price', weight: 20 },
        ],
        submissionDeadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      }),
    ).rejects.toThrow(BadRequestException);

    // 2. Invalid timeline (questionDeadline after submissionDeadline) rejected
    await expect(
      rfpService.createRfp(managerActor, {
        rfpType: 'RFQ',
        category: 'warehouse',
        title: 'Invalid Timeline Test RFQ',
        summary: 'Summary for timeline validation test.',
        descriptionHtml: '<p>Warehouse specs in JAFZA with dock levelers.</p>',
        scopeItems: ['25,000 sq.ft. warehouse'],
        eligibilityCriteria: ['Warehouse Operator'],
        evaluationCriteria: [{ key: 'price', label: 'Price', weight: 100 }],
        questionDeadline: new Date(Date.now() + 40 * 86400000).toISOString(),
        submissionDeadline: new Date(Date.now() + 10 * 86400000).toISOString(),
      }),
    ).rejects.toThrow(BadRequestException);

    // 3. Valid RFP -> Manager cannot jump draft directly to awarded or self-approve
    const uniqueSuffix = Date.now().toString().slice(-5);
    const created = await rfpService.createRfp(managerActor, {
      rfpType: 'RFP',
      category: 'office_space',
      title: `DIFC Corporate Suite Search ${uniqueSuffix}`,
      slug: `difc-corp-search-${uniqueSuffix}`,
      code: `RFP-TST-${uniqueSuffix}`,
      summary: 'Multi-floor Grade-A commercial space request in DIFC Gate Village.',
      descriptionHtml: '<p>Grade-A corporate suite requirement with parking allocation.</p>',
      scopeItems: ['15,000 sq.ft. fitted office'],
      eligibilityCriteria: ['RERA ORN Registered'],
      evaluationCriteria: [
        { key: 'suitability', label: 'Suitability', weight: 50 },
        { key: 'commercials', label: 'Commercial Terms', weight: 50 },
      ],
      approvalRequired: true,
      submissionDeadline: new Date(Date.now() + 20 * 86400000).toISOString(),
    });

    await expect(rfpService.transitionStatus(managerActor, created.id, 'awarded')).rejects.toThrow(
      BadRequestException,
    );
    await rfpService.transitionStatus(managerActor, created.id, 'pending_approval', 'Ready for review');
    await expect(rfpService.transitionStatus(managerActor, created.id, 'approved')).rejects.toThrow(
      ForbiddenException,
    );

    const approved = await rfpService.transitionStatus(adminActor, created.id, 'approved', 'Approved by HQ');
    expect(approved.status).toBe('approved');
    const published = await rfpService.transitionStatus(adminActor, created.id, 'open', 'Opened to brokers');
    expect(published.status).toBe('open');

    // 4. Partner A submits multi-option proposal; Rival Partner B MUST NOT see it
    const propA = await rfpService.submitOrRevisePartnerProposal(partnerActorA, created.id, {
      companyName: 'Bridge Capital Commercial Brokers',
      contactName: 'Arjun Malhotra',
      email: partnerActorA.email,
      phone: '+971 50 982 1104',
      licenseNumber: 'ORN-29411',
      experienceYears: 11,
      companyProfile: 'Tier-1 DIFC commercial advisory.',
      executiveSummary: 'Proposing Gate Village Building 4 whole floor.',
      implementationBudgetMinor: 310000000,
      recurringCostMinor: 45000000,
      deliveryTimelineWeeks: 4,
      proposedOptions: [
        {
          id: 'opt-gv4',
          propertyListingId: 'PUB-DXB-04',
          title: 'Gate Village 04 Full Floor',
          location: 'DIFC, Dubai',
          areaSqFt: 15200,
          availabilityDate: '2027-02-01',
          proposedPriceMinor: 0,
          proposedRentMinor: 310000000,
          depositTerms: '5% refundable',
          commissionPct: 5,
          leaseOrHandoverTerms: '5-year lease',
        },
      ],
    });
    expect(propA.proposedOptions.length).toBe(1);

    const visibleToRival = await rfpService.listProposals(partnerActorB, created.id);
    expect(visibleToRival.some((p) => p.id === propA.id)).toBe(false);

    // Cleanup test RFP
    await prisma.rfp.delete({ where: { id: created.id } });
    await prisma.$disconnect();
  });

  it('creates PropertyRequirement linked to CRM Lead & Contact on public intake', async () => {
    const prisma = new PrismaService();
    const rfpService = new RfpService(prisma);

    const req = await rfpService.submitPropertyRequirement({
      customerName: 'Salma Al-Harthi',
      companyName: 'Al-Harthi Family Office',
      email: `salma.${Date.now()}@alharthi.ae`,
      phone: `+971 55 811 ${Date.now().toString().slice(-4)}`,
      customerType: 'corporate',
      requirementType: 'Commercial Leasing',
      propertyType: 'Office',
      transactionType: 'Lease',
      preferredLocation: 'Downtown Dubai',
      areaSqFt: 8500,
      budgetMinor: 195000000,
      currency: 'AED',
      details: 'Need turnkey executive offices near DIFC/Downtown Metro.',
      consentAccepted: true,
    });

    expect(req.referenceCode).toMatch(/^REQ-/);
    expect(req.linkedLeadId).toBeTruthy();

    await prisma.propertyRequirement.delete({ where: { id: req.id } });
    if (req.linkedLeadId) await prisma.lead.delete({ where: { id: req.linkedLeadId } }).catch(() => undefined);
    await prisma.$disconnect();
  });
});
