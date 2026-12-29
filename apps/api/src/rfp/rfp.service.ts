import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { EmailService } from '../mail/email.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AnswerRfpQuestionDto,
  AskRfpQuestionDto,
  CreateRfpContractDto,
  CreateRfpDto,
  EvaluateRfpProposalDto,
  InviteRfpVendorsDto,
  SubmitPropertyRequirementDto,
  SubmitRfpProposalDto,
  UpdateProposalStatusDto,
  UpdateRfpDto,
  UpsertRfpTemplateDto,
} from './rfp.dto';

const ALLOWED_RFP_TRANSITIONS: Record<string, string[]> = {
  draft: ['pending_approval', 'approved', 'cancelled'],
  pending_approval: ['approved', 'rejected', 'draft'],
  approved: ['published', 'invitation_sent', 'open', 'cancelled'],
  published: ['invitation_sent', 'open', 'under_evaluation', 'evaluation', 'shortlisted', 'cancelled', 'expired', 'closed'],
  invitation_sent: ['open', 'published', 'under_evaluation', 'cancelled', 'expired'],
  open: ['under_evaluation', 'evaluation', 'shortlisted', 'cancelled', 'expired'],
  evaluation: ['shortlisted', 'awarded', 'rejected', 'cancelled', 'closed'],
  under_evaluation: ['shortlisted', 'awarded', 'rejected', 'cancelled', 'closed'],
  shortlisted: ['awarded', 'rejected', 'cancelled'],
  awarded: ['closed'],
  rejected: ['draft', 'closed'],
  cancelled: ['draft', 'closed'],
  expired: ['open', 'draft', 'closed'],
  closed: [],
};

const PUBLIC_ACTIVE_STATUSES = [
  'published',
  'invitation_sent',
  'open',
  'evaluation',
  'under_evaluation',
  'shortlisted',
  'awarded',
];

function validateWeightsSum100(criteria: { weight: number }[]) {
  if (!Array.isArray(criteria) || criteria.length === 0) {
    throw new BadRequestException('At least one evaluation criterion is required');
  }
  const total = criteria.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  if (Math.abs(total - 100) > 0.01) {
    throw new BadRequestException(
      `Evaluation criteria weights must sum to exactly 100% (currently ${total}%)`,
    );
  }
}

function validateTimelineDates(input: {
  questionDeadline?: string;
  submissionDeadline?: string;
  evaluationStartDate?: string;
  expectedDecisionDate?: string;
}) {
  const q = input.questionDeadline ? new Date(input.questionDeadline).getTime() : null;
  const s = input.submissionDeadline ? new Date(input.submissionDeadline).getTime() : null;
  const e = input.evaluationStartDate ? new Date(input.evaluationStartDate).getTime() : null;
  const d = input.expectedDecisionDate ? new Date(input.expectedDecisionDate).getTime() : null;

  if (q && s && q > s) {
    throw new BadRequestException('Vendor question deadline must precede submission deadline');
  }
  if (s && e && e < s) {
    throw new BadRequestException('Evaluation start date cannot be earlier than submission deadline');
  }
  if (e && d && d < e) {
    throw new BadRequestException('Expected decision date cannot be earlier than evaluation start date');
  }
}

function mapRfp(
  row: {
    id: string;
    slug: string;
    code: string;
    rfpType: string;
    category: string;
    title: string;
    issuingOrg: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    summary: string;
    businessObjective: string;
    descriptionHtml: string;
    scopeItemsJson: Prisma.JsonValue;
    eligibilityCriteriaJson: Prisma.JsonValue;
    evaluationCriteriaJson: Prisma.JsonValue;
    propertyRequirementsJson: Prisma.JsonValue;
    commercialRequirementsJson: Prisma.JsonValue;
    documentsJson: Prisma.JsonValue;
    statusHistoryJson: Prisma.JsonValue;
    status: string;
    isPublicVisible: boolean;
    approvalRequired: boolean;
    templateId: string | null;
    currency: string;
    budgetCapMinor: bigint | null;
    questionDeadline: Date | null;
    submissionDeadline: Date;
    evaluationStartDate: Date | null;
    expectedDecisionDate: Date | null;
    validityDays: number;
    approvalNote: string | null;
    approvedBy: string | null;
    approvedAt: Date | null;
    publishedAt: Date | null;
    closedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    _count?: { proposals: number; questions?: number; invitations?: number };
  },
  options: { publicSanitized?: boolean } = {},
) {
  const docs = Array.isArray(row.documentsJson)
    ? (row.documentsJson as Array<{ id: string; name: string; category: string; url: string; visibility: string }>)
    : [];

  return {
    id: row.id,
    slug: row.slug,
    code: row.code,
    rfpType: row.rfpType as 'RFI' | 'RFP' | 'RFQ',
    category: row.category,
    title: row.title,
    issuingOrg: row.issuingOrg,
    contactName: options.publicSanitized ? 'Procurement Desk' : row.contactName,
    contactEmail: options.publicSanitized ? 'tenders@castlenest.ae' : row.contactEmail,
    contactPhone: options.publicSanitized ? '+971 4 489 1100' : row.contactPhone,
    summary: row.summary,
    businessObjective: row.businessObjective,
    descriptionHtml: row.descriptionHtml,
    scopeItems: Array.isArray(row.scopeItemsJson) ? (row.scopeItemsJson as string[]) : [],
    eligibilityCriteria: Array.isArray(row.eligibilityCriteriaJson)
      ? (row.eligibilityCriteriaJson as string[])
      : [],
    evaluationCriteria: options.publicSanitized
      ? []
      : Array.isArray(row.evaluationCriteriaJson)
        ? row.evaluationCriteriaJson
        : [],
    propertyRequirements:
      row.propertyRequirementsJson && typeof row.propertyRequirementsJson === 'object'
        ? row.propertyRequirementsJson
        : {},
    commercialRequirements: options.publicSanitized
      ? {
          pricingFormat: (row.commercialRequirementsJson as Record<string, unknown>)?.pricingFormat,
          contractDurationMonths: (row.commercialRequirementsJson as Record<string, unknown>)
            ?.contractDurationMonths,
        }
      : row.commercialRequirementsJson && typeof row.commercialRequirementsJson === 'object'
        ? row.commercialRequirementsJson
        : {},
    documents: options.publicSanitized ? docs.filter((d) => d.visibility === 'public') : docs,
    statusHistory: options.publicSanitized
      ? []
      : Array.isArray(row.statusHistoryJson)
        ? row.statusHistoryJson
        : [],
    status: row.status,
    isPublicVisible: row.isPublicVisible,
    approvalRequired: row.approvalRequired,
    templateId: row.templateId,
    currency: row.currency,
    budgetCapMinor: row.budgetCapMinor !== null ? Number(row.budgetCapMinor) : null,
    questionDeadline: row.questionDeadline?.toISOString() ?? null,
    submissionDeadline: row.submissionDeadline.toISOString(),
    evaluationStartDate: row.evaluationStartDate?.toISOString() ?? null,
    expectedDecisionDate: row.expectedDecisionDate?.toISOString() ?? null,
    validityDays: row.validityDays,
    approvalNote: options.publicSanitized ? null : row.approvalNote,
    approvedBy: options.publicSanitized ? null : row.approvedBy,
    approvedAt: options.publicSanitized ? null : row.approvedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    closedAt: row.closedAt?.toISOString() ?? null,
    proposalsCount: row._count?.proposals ?? 0,
    questionsCount: row._count?.questions ?? 0,
    invitationsCount: row._count?.invitations ?? 0,
    createdBy: options.publicSanitized ? 'Procurement Desk' : row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapProposal(
  row: {
    id: string;
    rfpId: string;
    trackingCode: string;
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    websiteUrl: string | null;
    licenseNumber: string | null;
    experienceYears: number;
    companyProfile: string;
    executiveSummary: string;
    technicalProposalNotes: string;
    commercialProposalNotes: string;
    proposedOptionsJson: Prisma.JsonValue;
    implementationBudgetMinor: bigint;
    recurringCostMinor: bigint;
    deliveryTimelineWeeks: number;
    capabilitiesJson: Prisma.JsonValue;
    documentUrlsJson: Prisma.JsonValue;
    status: string;
    weightedScore: number;
    reviewerNotes: string;
    submittedByUserId: string | null;
    revisionNumber: number;
    lastModifiedBy: string | null;
    submittedAt: Date;
    updatedAt: Date;
    rfp?: { title: string };
    evaluations?: {
      id: string;
      rfpId: string;
      proposalId: string;
      evaluatorName: string;
      criteriaScoresJson: Prisma.JsonValue;
      totalScore: number;
      comments: string;
      recommendation: string;
      createdAt: Date;
    }[];
    revisions?: {
      id: string;
      proposalId: string;
      version: number;
      changeNote: string;
      createdBy: string;
      createdAt: Date;
    }[];
  },
  options: { hideConfidentialReviews?: boolean } = {},
) {
  return {
    id: row.id,
    rfpId: row.rfpId,
    rfpTitle: row.rfp?.title,
    trackingCode: row.trackingCode,
    companyName: row.companyName,
    contactName: row.contactName,
    email: row.email,
    phone: row.phone,
    websiteUrl: row.websiteUrl,
    licenseNumber: row.licenseNumber,
    experienceYears: row.experienceYears,
    companyProfile: row.companyProfile,
    executiveSummary: row.executiveSummary,
    technicalProposalNotes: row.technicalProposalNotes,
    commercialProposalNotes: row.commercialProposalNotes,
    proposedOptions: Array.isArray(row.proposedOptionsJson) ? row.proposedOptionsJson : [],
    implementationBudgetMinor: Number(row.implementationBudgetMinor),
    recurringCostMinor: Number(row.recurringCostMinor),
    deliveryTimelineWeeks: row.deliveryTimelineWeeks,
    capabilities: Array.isArray(row.capabilitiesJson) ? (row.capabilitiesJson as string[]) : [],
    documentUrls: Array.isArray(row.documentUrlsJson) ? (row.documentUrlsJson as string[]) : [],
    status: row.status,
    weightedScore: options.hideConfidentialReviews ? 0 : row.weightedScore,
    reviewerNotes: options.hideConfidentialReviews ? '' : row.reviewerNotes,
    submittedByUserId: row.submittedByUserId,
    revisionNumber: row.revisionNumber,
    lastModifiedBy: row.lastModifiedBy,
    submittedAt: row.submittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.evaluations &&
      !options.hideConfidentialReviews && {
        evaluations: row.evaluations.map((ev) => ({
          id: ev.id,
          rfpId: ev.rfpId,
          proposalId: ev.proposalId,
          evaluatorName: ev.evaluatorName,
          criteriaScores: (ev.criteriaScoresJson ?? {}) as Record<string, number>,
          totalScore: ev.totalScore,
          comments: ev.comments,
          recommendation: ev.recommendation,
          createdAt: ev.createdAt.toISOString(),
        })),
      }),
    ...(row.revisions && {
      revisions: row.revisions.map((rev) => ({
        id: rev.id,
        proposalId: rev.proposalId,
        version: rev.version,
        changeNote: rev.changeNote,
        createdBy: rev.createdBy,
        createdAt: rev.createdAt.toISOString(),
      })),
    }),
  };
}

@Injectable()
export class RfpService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly mail?: EmailService,
  ) {}

  private async notify(to: string, subject: string, body: string) {
    if (!this.mail || !to) return;
    try {
      await this.mail.sendEmail({ to, subject, text: body, html: `<p>${body}</p>` });
    } catch {
      // Dev/test mail safety: never fail lifecycle transition on SMTP timeout
    }
  }

  async ensureInitialData(tenantId: string) {
    const existingRfps = await this.prisma.rfp.count({ where: { tenantId } });
    const existingTemplates = await this.prisma.rfpTemplate.count({ where: { tenantId } });

    if (existingTemplates === 0) {
      const templateSeeds = [
        {
          name: 'Commercial Office Leasing RFP',
          rfpType: 'RFP',
          category: 'office_space',
          defaultSchemaJson: { showLeaseFields: true, showSaleFields: false, requiredFields: ['preferredCommunities', 'minAreaSqFt', 'leaseDurationMonths'] },
          defaultCriteriaJson: [
            { key: 'suitability', label: 'Property Suitability & Grade', weight: 30 },
            { key: 'location', label: 'Location & Transit Access', weight: 20 },
            { key: 'commercials', label: 'Rent, Deposit & Fit-Out Terms', weight: 25 },
            { key: 'experience', label: 'Landlord / Broker Track Record', weight: 15 },
            { key: 'availability', label: 'Handover & Availability Speed', weight: 10 },
          ],
          requiredDocumentsJson: ['Floor Plan CAD/PDF', 'DLD Title / Oqood Copy', 'Commercial Offer Sheet'],
        },
        {
          name: 'Industrial Warehouse & Logistics RFQ',
          rfpType: 'RFQ',
          category: 'warehouse',
          defaultSchemaJson: { showLeaseFields: true, showSaleFields: false, requiredFields: ['minAreaSqFt', 'specsNotes'] },
          defaultCriteriaJson: [
            { key: 'specs', label: 'Power, Ceiling Height & Loading Bays', weight: 35 },
            { key: 'commercials', label: 'Annual Rent & Service Charges', weight: 35 },
            { key: 'location', label: 'Port / Highway Proximity', weight: 20 },
            { key: 'availability', label: 'Immediate Availability', weight: 10 },
          ],
          requiredDocumentsJson: ['Civil Defense Compliance Cert', 'Floor Plate Layout'],
        },
        {
          name: 'Retail Space Leasing RFP',
          rfpType: 'RFP',
          category: 'retail',
          defaultSchemaJson: { showLeaseFields: true, showSaleFields: false },
          defaultCriteriaJson: [
            { key: 'footfall', label: 'Frontage & Footfall Visibility', weight: 35 },
            { key: 'commercials', label: 'Base Rent & Turnover Clause', weight: 30 },
            { key: 'fitout', label: 'Fit-Out Period & Signage Rights', weight: 20 },
            { key: 'parking', label: 'Customer Parking Ratio', weight: 15 },
          ],
          requiredDocumentsJson: ['Store Front Elevation', 'Mall Guidelines'],
        },
        {
          name: 'Portfolio Brokerage Marketing RFP',
          rfpType: 'RFP',
          category: 'portfolio_marketing',
          defaultSchemaJson: { showSaleFields: true, showLeaseFields: false },
          defaultCriteriaJson: [
            { key: 'reach', label: 'International Buyer Distribution', weight: 35 },
            { key: 'strategy', label: 'Omnichannel Marketing Plan', weight: 25 },
            { key: 'commission', label: 'Commission Fee Structure', weight: 25 },
            { key: 'rera', label: 'DLD / RERA Brokerage Credentials', weight: 15 },
          ],
          requiredDocumentsJson: ['Agency BRN/ORN License', 'Marketing Proposal Deck'],
        },
        {
          name: 'Property & Facility Management RFP',
          rfpType: 'RFP',
          category: 'property_management',
          defaultSchemaJson: { showManagementFields: true },
          defaultCriteriaJson: [
            { key: 'sla', label: 'Facility & Tenant Care SLAs', weight: 35 },
            { key: 'fee', label: 'Management Fee & OPEX Budget', weight: 30 },
            { key: 'compliance', label: 'RERA Escrow & Owners Assoc. Exp', weight: 20 },
            { key: 'tech', label: 'Tenant Portal & Reporting', weight: 15 },
          ],
          requiredDocumentsJson: ['ISO/RERA Certification', 'Sample Monthly Owner Report'],
        },
        {
          name: 'Developer Joint-Venture / Investment RFI',
          rfpType: 'RFI',
          category: 'developer_investment',
          defaultSchemaJson: { showSaleFields: true },
          defaultCriteriaJson: [
            { key: 'irr', label: 'Projected IRR & Yield Viability', weight: 35 },
            { key: 'track', label: 'Developer Delivery History', weight: 30 },
            { key: 'escrow', label: 'Payment Plan & Escrow Structure', weight: 20 },
            { key: 'location', label: 'Masterplan Micro-Market Growth', weight: 15 },
          ],
          requiredDocumentsJson: ['Development Feasibility Summary', 'Masterplan Concept'],
        },
        {
          name: 'Commercial Fit-Out & Interior RFQ',
          rfpType: 'RFQ',
          category: 'construction_interior',
          defaultSchemaJson: { showManagementFields: true },
          defaultCriteriaJson: [
            { key: 'cost', label: 'Itemised BOQ Competitiveness', weight: 40 },
            { key: 'schedule', label: 'Turnkey Fit-Out Timeline', weight: 30 },
            { key: 'warranty', label: 'MEP Quality & Defects Warranty', weight: 30 },
          ],
          requiredDocumentsJson: ['Bill of Quantities (BOQ)', 'DM Fit-Out Approval Plan'],
        },
        {
          name: 'Commercial Portfolio Leasing RFP',
          rfpType: 'RFP',
          category: 'commercial_leasing',
          defaultSchemaJson: { showLeaseFields: true, showSaleFields: false },
          defaultCriteriaJson: [
            { key: 'suitability', label: 'Property Suitability', weight: 30 },
            { key: 'location', label: 'Location', weight: 20 },
            { key: 'commercials', label: 'Commercial Terms', weight: 25 },
            { key: 'experience', label: 'Broker Experience', weight: 15 },
            { key: 'delivery', label: 'Availability', weight: 10 },
          ],
          requiredDocumentsJson: ['Property Brochure', 'Floor Plan', 'Agency Profile'],
        },
      ];
      for (const tpl of templateSeeds) {
        await this.prisma.rfpTemplate.upsert({
          where: {
            tenantId_category_rfpType: {
              tenantId,
              category: tpl.category,
              rfpType: tpl.rfpType,
            },
          },
          update: {},
          create: { tenantId, ...tpl },
        });
      }
    }

    if (existingRfps === 0) {
      const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
      const qDeadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const sDeadline = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
      const evalStart = new Date(Date.now() + 47 * 24 * 60 * 60 * 1000);
      const decisionDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

      const corpRfp = await this.prisma.rfp.create({
        data: {
          tenantId,
          slug: 'difc-business-bay-hq-office-leasing-rfp',
          code: 'RFP-DXB-CORP-01',
          rfpType: 'RFP',
          category: 'office_space',
          title: 'Grade-A Regional HQ Office Space Leasing (12,000–16,000 sq.ft.) – DIFC / Business Bay',
          issuingOrg: 'The Castle & Nest Properties LLC (Corporate Advisory Desk)',
          contactName: 'Priya Nair',
          contactEmail: 'corporate.rfp@castlenest.ae',
          contactPhone: '+971 4 489 1100',
          summary:
            'Seeking RERA-registered commercial brokers and landlords to propose column-free Grade-A corporate floors in DIFC, One Central, or Business Bay for a 5-year multi-department headquarters lease.',
          businessObjective:
            'Consolidate regional brokerage, investor advisory, and executive briefing lounges into one high-visibility Grade-A floorplate with flexible fit-out terms.',
          descriptionHtml:
            '<h3>Commercial Office Mandate</h3><p>Submit up to three Grade-A fitted or Shell &amp; Core commercial suites between 12,000 and 16,000 sq.ft. in DIFC, Trade Centre, or Business Bay Metro corridor.</p>',
          scopeItemsJson: [
            '12,000–16,000 sq.ft. contiguous Grade-A floorplate',
            'Minimum 1 parking bay per 500 sq.ft. plus VIP visitor allocation',
            'Chiller-free or capped district cooling SLA disclosure',
            '90–120 day rent-free fit-out window with DEWA & Civil Defense approvals',
          ],
          eligibilityCriteriaJson: [
            'Active Dubai RERA ORN / Commercial Landlord Ownership Proof',
            'Clear Makani Number & verified service-charge schedule',
          ],
          evaluationCriteriaJson: [
            { key: 'suitability', label: 'Property Suitability & Floorplate', weight: 30 },
            { key: 'location', label: 'Location & Metro Connectivity', weight: 20 },
            { key: 'commercials', label: 'Rent, Deposit & Fit-Out Terms', weight: 25 },
            { key: 'experience', label: 'Landlord / Broker Credentials', weight: 15 },
            { key: 'availability', label: 'Handover Timeline', weight: 10 },
          ],
          propertyRequirementsJson: {
            propertyType: 'Office',
            transactionType: 'Lease',
            preferredCommunities: ['DIFC', 'Business Bay', 'One Central'],
            minAreaSqFt: 12000,
            maxAreaSqFt: 16000,
            requiredUnits: 1,
            leaseDurationMonths: 60,
            serviceChargePolicy: 'Cap AED 35/sq.ft.',
            fitOutAllowance: '4 months rent-free + landlord MEP base',
            depositTerms: '5% refundable security deposit',
            lockInMonths: 36,
            parkingCount: 28,
            amenities: ['Metro Direct Access', '24/7 Chiller', 'LEED Gold'],
          },
          commercialRequirementsJson: {
            pricingFormat: 'AED per sq.ft. per annum + service charge itemized',
            commissionTerms: '5% of Year-1 Base Rent (Standard Dubai RERA Commercial)',
            depositRequirements: '5% Unfitted / 10% Fitted',
            paymentTerms: '4 cheques quarterly',
            contractDurationMonths: 60,
          },
          documentsJson: [
            {
              id: 'doc-1',
              name: 'Corporate HQ Office Space Brief.pdf',
              category: 'Requirement Brief',
              url: '/media/sample-floorplan.svg',
              visibility: 'public',
            },
          ],
          statusHistoryJson: [
            { status: 'draft', actor: 'Priya Nair', timestamp: new Date().toISOString(), note: 'Initial corporate requirement' },
            { status: 'approved', actor: 'Vikramaditya Sen', timestamp: new Date().toISOString(), note: 'Executive sign-off' },
            { status: 'open', actor: 'Vikramaditya Sen', timestamp: new Date().toISOString(), note: 'Opened for broker proposals' },
          ],
          status: 'open',
          isPublicVisible: true,
          approvalRequired: true,
          currency: 'AED',
          budgetCapMinor: 3200000n * 100n,
          questionDeadline: qDeadline,
          submissionDeadline: sDeadline,
          evaluationStartDate: evalStart,
          expectedDecisionDate: decisionDate,
          validityDays: 90,
          publishedAt: new Date(),
          approvedBy: 'Vikramaditya Sen',
          approvedAt: new Date(),
          createdBy: 'Priya Nair',
        },
      });

      await this.prisma.rfp.create({
        data: {
          tenantId,
          slug: 'castle-nest-ai-real-estate-platform-rfp',
          code: 'RFP-DXB-2026-01',
          rfpType: 'RFP',
          category: 'platform_technology',
          title: 'AI-Powered Real Estate Platform – Dubai, UAE',
          issuingOrg: 'The Castle & Nest Properties LLC',
          contactName: 'Vikramaditya Sen',
          contactEmail: 'rfp@castlenest.ae',
          contactPhone: '+971 4 489 1100',
          summary:
            'Invitation for PropTech, AI engineering, and CRM integration partners to deliver an integrated multilingual website, centralised Dubai inventory, AI buyer & investor agents, and WhatsApp governance.',
          businessObjective: 'Deliver unified enterprise CRM + AI Buyer & Investor Intelligence portal.',
          descriptionHtml:
            'The Castle & Nest Properties LLC invites qualified implementation partners to deliver a unified AI-powered real estate platform covering multilingual discovery, Property Finder/Bayut/developer feeds, AI buyer qualification, AI investor intelligence, 360/3D property walkthroughs, and WhatsApp Business CRM workflows.',
          scopeItemsJson: [
            'Multilingual Website & Natural-Language AI Discovery',
            'Centralised Developer & Secondary Property Inventory Sync',
            'Real Estate CRM & UAE Ecosystem Integrations (PropSpace / HubSpot)',
            'AI Buyer Acquisition & Viewing Coordination Agent',
            'AI Investor Intelligence & Yield Analytics Agent',
          ],
          eligibilityCriteriaJson: [
            'Proven PropTech or enterprise real-estate CRM delivery portfolio',
            'Integration capability with UAE portals and RERA/Madmoun compliance',
          ],
          evaluationCriteriaJson: [
            { key: 'architecture', label: 'Platform Architecture & Scalability', weight: 30 },
            { key: 'ai_depth', label: 'AI Agent & Matching Accuracy', weight: 25 },
            { key: 'uae_fit', label: 'UAE Inventory & CRM Integration Fit', weight: 25 },
            { key: 'commercials', label: 'Implementation & TCO Competitiveness', weight: 20 },
          ],
          propertyRequirementsJson: { propertyType: 'Commercial', transactionType: 'Property Management' },
          commercialRequirementsJson: { pricingFormat: 'Fixed milestone + recurring SaaS license' },
          statusHistoryJson: [{ status: 'published', actor: 'Vikramaditya Sen', timestamp: new Date().toISOString() }],
          status: 'published',
          isPublicVisible: true,
          approvalRequired: true,
          currency: tenant?.currency ?? 'AED',
          budgetCapMinor: 850000n * 100n,
          questionDeadline: qDeadline,
          submissionDeadline: sDeadline,
          evaluationStartDate: evalStart,
          expectedDecisionDate: decisionDate,
          publishedAt: new Date(),
          approvedBy: 'Vikramaditya Sen',
          approvedAt: new Date(),
          createdBy: 'System Procurement Lead',
        },
      });

      await this.prisma.rfpQuestion.create({
        data: {
          tenantId,
          rfpId: corpRfp.id,
          askedByName: 'Arjun Malhotra',
          askedByCompany: 'Bridge Capital Commercial Brokers',
          askedByEmail: 'arjun@bridgecapital.demo',
          question: 'Will a dual-floor configuration (e.g., two adjacent 7,500 sq.ft. floors connected internally) be acceptable in Business Bay?',
          answer: 'Yes, stacked floors with approved internal staircase provision and 28+ dedicated parking bays will be evaluated positively.',
          answeredBy: 'Priya Nair',
          isPublicToAll: true,
          status: 'answered',
          answeredAt: new Date(),
        },
      });

      await this.prisma.rfpProposal.create({
        data: {
          tenantId,
          rfpId: corpRfp.id,
          trackingCode: 'RFP-DXB-2041',
          companyName: 'Bridge Capital Commercial Brokers',
          contactName: 'Arjun Malhotra',
          email: 'arjun@bridgecapital.demo',
          phone: '+971 50 982 1104',
          licenseNumber: 'ORN-29411 / BRN-55820',
          experienceYears: 11,
          companyProfile: 'RERA-licensed Grade-A DIFC & Business Bay corporate leasing advisory.',
          executiveSummary: 'Proposing two Grade-A contiguous options in Bay Square & DIFC Index Tower with immediate DEWA readiness and 120-day rent-free fit-out.',
          technicalProposalNotes: 'Includes LEED Gold MEP specs and dedicated executive elevator bank.',
          commercialProposalNotes: 'AED 210/sq.ft. headline rent fixed 36 months, 4-cheque quarterly schedule.',
          proposedOptionsJson: [
            {
              id: 'opt-1',
              propertyListingId: 'PUB-DXB-04',
              title: 'Index Tower Whole Floor 14,200 sq.ft. (DIFC)',
              location: 'DIFC, Dubai',
              areaSqFt: 14200,
              availabilityDate: '2027-02-01',
              proposedPriceMinor: 0,
              proposedRentMinor: 298200000,
              depositTerms: '5% Security Deposit',
              commissionPct: 5,
              leaseOrHandoverTerms: '5-year lease · 4 months rent-free fit-out',
            },
          ],
          implementationBudgetMinor: 298200000n,
          recurringCostMinor: 42600000n,
          deliveryTimelineWeeks: 4,
          capabilitiesJson: ['DIFC Commercial Leasing', 'Oqood & Ejari Advisory'],
          documentUrlsJson: ['/media/sample-floorplan.svg'],
          status: 'under_review',
          submittedByUserId: 'usr_partner_01',
          revisionNumber: 1,
          lastModifiedBy: 'Arjun Malhotra',
        },
      });

      await this.prisma.propertyRequirement.create({
        data: {
          tenantId,
          referenceCode: 'REQ-2026-0101',
          customerName: 'Nadia Al-Suwaidi',
          companyName: 'Emirates Horizon Logistics LLC',
          email: 'nadia.suwaidi@emirateslogistics.ae',
          phone: '+971 52 601 8840',
          customerType: 'corporate',
          requirementType: 'Warehouse & Distribution Lease',
          propertyType: 'Warehouse',
          transactionType: 'Lease',
          preferredLocation: 'Jebel Ali Free Zone (JAFZA)',
          areaSqFt: 28000,
          budgetMinor: 165000000n,
          currency: 'AED',
          details: 'Temperature-controlled logistics facility (min 10m clear eaves height, 4 dock levelers, 600 kW power).',
          status: 'qualified',
        },
      });
    }
  }

  async listPublicRfps(filters?: {
    tenantSlug?: string;
    rfpType?: string;
    category?: string;
    transactionType?: string;
    location?: string;
    q?: string;
  }) {
    const tenant = filters?.tenantSlug
      ? await this.prisma.tenant.findUnique({ where: { slug: filters.tenantSlug } })
      : await this.prisma.tenant.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!tenant) return [];
    await this.ensureInitialData(tenant.id);

    const rows = await this.prisma.rfp.findMany({
      where: {
        tenantId: tenant.id,
        isPublicVisible: true,
        status: { in: PUBLIC_ACTIVE_STATUSES },
        ...(filters?.rfpType && filters.rfpType !== 'all' ? { rfpType: filters.rfpType } : {}),
        ...(filters?.category && filters.category !== 'all' ? { category: filters.category } : {}),
      },
      include: { _count: { select: { proposals: true, questions: true } } },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    const mapped = rows.map((r) => mapRfp(r, { publicSanitized: true }));
    return mapped.filter((r) => {
      if (filters?.transactionType && filters.transactionType !== 'all') {
        const tx = String((r.propertyRequirements as Record<string, unknown>)?.transactionType ?? '').toLowerCase();
        if (!tx.includes(filters.transactionType.toLowerCase())) return false;
      }
      if (filters?.location?.trim()) {
        const loc = filters.location.trim().toLowerCase();
        const comms = ((r.propertyRequirements as Record<string, unknown>)?.preferredCommunities as string[] | undefined) ?? [];
        if (!comms.some((c) => c.toLowerCase().includes(loc)) && !r.title.toLowerCase().includes(loc)) {
          return false;
        }
      }
      if (filters?.q?.trim()) {
        const q = filters.q.trim().toLowerCase();
        if (!`${r.title} ${r.summary} ${r.code}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  async getPublicRfp(slug: string) {
    const rfp = await this.prisma.rfp.findFirst({
      where: { slug, isPublicVisible: true, status: { in: PUBLIC_ACTIVE_STATUSES } },
      include: {
        _count: { select: { proposals: true, questions: true } },
        questions: {
          where: { isPublicToAll: true, status: 'answered' },
          orderBy: { answeredAt: 'desc' },
        },
      },
    });
    if (!rfp) throw new NotFoundException('Published RFP not found');
    return {
      ...mapRfp(rfp, { publicSanitized: true }),
      publicQuestions: rfp.questions.map((q) => ({
        id: q.id,
        rfpId: q.rfpId,
        askedByName: q.askedByName,
        askedByCompany: q.askedByCompany,
        askedByEmail: '',
        question: q.question,
        answer: q.answer,
        answeredBy: q.answeredBy,
        isPublicToAll: q.isPublicToAll,
        status: q.status,
        createdAt: q.createdAt.toISOString(),
        answeredAt: q.answeredAt?.toISOString() ?? null,
      })),
    };
  }

  async askPublicQuestion(slug: string, dto: AskRfpQuestionDto) {
    const rfp = await this.prisma.rfp.findFirst({
      where: { slug, isPublicVisible: true, status: { in: PUBLIC_ACTIVE_STATUSES } },
    });
    if (!rfp) throw new NotFoundException('Open RFP not found');
    if (rfp.questionDeadline && rfp.questionDeadline.getTime() < Date.now()) {
      throw new BadRequestException('The clarification question deadline has passed');
    }
    const q = await this.prisma.rfpQuestion.create({
      data: {
        tenantId: rfp.tenantId,
        rfpId: rfp.id,
        askedByName: dto.askedByName.trim(),
        askedByCompany: dto.askedByCompany.trim(),
        askedByEmail: dto.askedByEmail.trim().toLowerCase(),
        question: dto.question.trim(),
        isPublicToAll: dto.isPublicToAll ?? true,
        status: 'open',
      },
    });
    await this.notify(
      rfp.contactEmail,
      `New clarification question on ${rfp.code}`,
      `${dto.askedByCompany} asked: ${dto.question}`,
    );
    return {
      id: q.id,
      rfpId: q.rfpId,
      askedByName: q.askedByName,
      askedByCompany: q.askedByCompany,
      askedByEmail: q.askedByEmail,
      question: q.question,
      isPublicToAll: q.isPublicToAll,
      status: q.status,
      createdAt: q.createdAt.toISOString(),
    };
  }

  async submitPublicProposal(slug: string, input: SubmitRfpProposalDto, actor?: AuthenticatedActor) {
    const rfp = await this.prisma.rfp.findFirst({
      where: {
        slug,
        status: { in: ['published', 'invitation_sent', 'open', 'evaluation', 'under_evaluation'] },
      },
    });
    if (!rfp) throw new NotFoundException('Open RFP not found for proposal submission');
    if (!rfp.isPublicVisible && !actor) {
      throw new ForbiddenException('This RFP is private and requires an authenticated invited partner');
    }
    if (!input.asDraft && rfp.submissionDeadline.getTime() < Date.now()) {
      throw new BadRequestException('The submission deadline for this RFP has passed');
    }

    const trackingCode = `RFP-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const status = input.asDraft ? 'draft' : 'submitted';
    const proposal = await this.prisma.rfpProposal.create({
      data: {
        tenantId: rfp.tenantId,
        rfpId: rfp.id,
        trackingCode,
        companyName: input.companyName.trim(),
        contactName: input.contactName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        websiteUrl: input.websiteUrl?.trim() ?? null,
        licenseNumber: input.licenseNumber?.trim() ?? null,
        experienceYears: input.experienceYears ?? 0,
        companyProfile: input.companyProfile.trim(),
        executiveSummary: input.executiveSummary.trim(),
        technicalProposalNotes: input.technicalProposalNotes?.trim() ?? '',
        commercialProposalNotes: input.commercialProposalNotes?.trim() ?? '',
        proposedOptionsJson: (input.proposedOptions ?? []) as unknown as Prisma.InputJsonValue,
        implementationBudgetMinor: BigInt(input.implementationBudgetMinor),
        recurringCostMinor: BigInt(input.recurringCostMinor),
        deliveryTimelineWeeks: input.deliveryTimelineWeeks,
        capabilitiesJson: (input.capabilities ?? []) as Prisma.InputJsonValue,
        documentUrlsJson: (input.documentUrls ?? []) as Prisma.InputJsonValue,
        status,
        submittedByUserId: actor?.userId ?? null,
        revisionNumber: 1,
        lastModifiedBy: input.contactName.trim(),
      },
      include: { rfp: { select: { title: true } } },
    });

    await this.prisma.rfpProposalRevision.create({
      data: {
        proposalId: proposal.id,
        version: 1,
        snapshotJson: { executiveSummary: proposal.executiveSummary, proposedOptions: input.proposedOptions ?? [] } as unknown as Prisma.InputJsonValue,
        changeNote: input.asDraft ? 'Saved draft proposal' : 'Initial formal proposal submitted',
        createdBy: input.contactName.trim(),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: rfp.tenantId,
        actor: input.companyName.trim(),
        action: input.asDraft ? 'RFP proposal draft saved' : 'RFP proposal submitted',
        entity: proposal.id,
        details: `${rfp.code} · ${trackingCode} (${(input.proposedOptions ?? []).length} options)`,
      },
    });

    if (!input.asDraft) {
      await this.notify(
        rfp.contactEmail,
        `Proposal submitted for ${rfp.code}: ${trackingCode}`,
        `${input.companyName} submitted a proposal with tracking code ${trackingCode}.`,
      );
    }

    return mapProposal(proposal, { hideConfidentialReviews: true });
  }

  async trackProposal(trackingCode: string) {
    const proposal = await this.prisma.rfpProposal.findUnique({
      where: { trackingCode: trackingCode.trim() },
      include: { rfp: { select: { title: true } } },
    });
    if (!proposal) throw new NotFoundException('No proposal matches this tracking code');
    return {
      trackingCode: proposal.trackingCode,
      rfpTitle: proposal.rfp.title,
      companyName: proposal.companyName,
      status: proposal.status,
      revisionNumber: proposal.revisionNumber,
      submittedAt: proposal.submittedAt.toISOString(),
    };
  }

  async submitPropertyRequirement(input: SubmitPropertyRequirementDto, tenantSlug?: string) {
    if (!input.consentAccepted) {
      throw new BadRequestException('Consent must be accepted before submitting a property requirement');
    }
    const tenant = tenantSlug
      ? await this.prisma.tenant.findUnique({ where: { slug: tenantSlug } })
      : await this.prisma.tenant.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!tenant) throw new NotFoundException('Active tenant workspace not found');

    const contact = await this.prisma.contact.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone: input.phone.trim() } },
      update: { name: input.customerName.trim(), email: input.email.trim().toLowerCase() },
      create: {
        tenantId: tenant.id,
        name: input.customerName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim().toLowerCase(),
        city: input.preferredLocation.trim(),
        organization: input.companyName?.trim() || null,
        roles: [input.customerType === 'investor' ? 'investor' : 'buyer'],
      },
    });

    const lead = await this.prisma.lead.create({
      data: {
        tenantId: tenant.id,
        contactId: contact.id,
        name: input.customerName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim().toLowerCase(),
        source: 'Website Requirement',
        projectName: `${input.propertyType} · ${input.preferredLocation}`,
        unitType: input.requirementType,
        budgetMinor: BigInt(input.budgetMinor ?? 0),
        ownerName: 'Priya Nair',
        tags: ['Property Requirement', input.customerType],
      },
    });

    const referenceCode = `REQ-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    const reqRow = await this.prisma.propertyRequirement.create({
      data: {
        tenantId: tenant.id,
        referenceCode,
        customerName: input.customerName.trim(),
        companyName: input.companyName?.trim() || null,
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        customerType: input.customerType,
        requirementType: input.requirementType,
        propertyType: input.propertyType,
        transactionType: input.transactionType,
        preferredLocation: input.preferredLocation.trim(),
        areaSqFt: input.areaSqFt ?? null,
        budgetMinor: input.budgetMinor !== undefined ? BigInt(input.budgetMinor) : null,
        currency: input.currency ?? tenant.currency ?? 'AED',
        details: input.details.trim(),
        attachmentsJson: (input.attachments ?? []) as Prisma.InputJsonValue,
        consentAccepted: input.consentAccepted,
        linkedLeadId: lead.id,
        status: 'new',
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: tenant.id,
        actor: input.customerName.trim(),
        action: 'Public property requirement submitted',
        entity: reqRow.id,
        details: `${referenceCode} -> Lead ${lead.id}`,
      },
    });

    return {
      id: reqRow.id,
      referenceCode: reqRow.referenceCode,
      customerName: reqRow.customerName,
      companyName: reqRow.companyName,
      email: reqRow.email,
      phone: reqRow.phone,
      customerType: reqRow.customerType,
      requirementType: reqRow.requirementType,
      propertyType: reqRow.propertyType,
      transactionType: reqRow.transactionType,
      preferredLocation: reqRow.preferredLocation,
      areaSqFt: reqRow.areaSqFt,
      budgetMinor: reqRow.budgetMinor !== null ? Number(reqRow.budgetMinor) : null,
      currency: reqRow.currency,
      details: reqRow.details,
      attachments: Array.isArray(reqRow.attachmentsJson) ? reqRow.attachmentsJson : [],
      consentAccepted: reqRow.consentAccepted,
      linkedLeadId: reqRow.linkedLeadId,
      linkedRfpId: reqRow.linkedRfpId,
      status: reqRow.status,
      createdAt: reqRow.createdAt.toISOString(),
    };
  }

  async listAdminRfps(actor: AuthenticatedActor) {
    await this.ensureInitialData(actor.tenantId);
    const rows = await this.prisma.rfp.findMany({
      where: { tenantId: actor.tenantId },
      include: { _count: { select: { proposals: true, questions: true, invitations: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const isPartner = actor.persona === 'partner';
    return rows
      .filter((r) => !isPartner || PUBLIC_ACTIVE_STATUSES.includes(r.status))
      .map((r) => mapRfp(r, { publicSanitized: isPartner }));
  }

  async getRfpDetail(actor: AuthenticatedActor, id: string) {
    const rfp = await this.prisma.rfp.findFirst({
      where: { id, tenantId: actor.tenantId },
      include: {
        _count: { select: { proposals: true, questions: true, invitations: true } },
        questions: { orderBy: { createdAt: 'desc' } },
        invitations: { orderBy: { invitedAt: 'desc' } },
      },
    });
    if (!rfp) throw new NotFoundException('RFP not found');
    const isPartner = actor.persona === 'partner';
    return {
      ...mapRfp(rfp, { publicSanitized: isPartner }),
      questions: rfp.questions
        .filter((q) => !isPartner || q.isPublicToAll || q.askedByEmail === actor.email)
        .map((q) => ({
          id: q.id,
          rfpId: q.rfpId,
          askedByName: q.askedByName,
          askedByCompany: q.askedByCompany,
          askedByEmail: q.askedByEmail,
          question: q.question,
          answer: q.answer,
          answeredBy: q.answeredBy,
          isPublicToAll: q.isPublicToAll,
          status: q.status,
          createdAt: q.createdAt.toISOString(),
          answeredAt: q.answeredAt?.toISOString() ?? null,
        })),
      invitations: isPartner
        ? []
        : rfp.invitations.map((inv) => ({
            id: inv.id,
            rfpId: inv.rfpId,
            partnerId: inv.partnerId,
            companyName: inv.companyName,
            email: inv.email,
            status: inv.status,
            invitedBy: inv.invitedBy,
            invitedAt: inv.invitedAt.toISOString(),
          })),
    };
  }

  async createRfp(actor: AuthenticatedActor, input: CreateRfpDto) {
    validateWeightsSum100(input.evaluationCriteria);
    validateTimelineDates(input);

    const slug = (input.slug || input.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 90);
    const code = input.code?.trim() || `${input.rfpType ?? 'RFP'}-${Date.now().toString().slice(-6)}`;
    const existing = await this.prisma.rfp.findFirst({
      where: { tenantId: actor.tenantId, OR: [{ slug }, { code }] },
    });
    if (existing) throw new ConflictException('RFP slug or code already exists');

    const created = await this.prisma.rfp.create({
      data: {
        tenantId: actor.tenantId,
        slug,
        code,
        rfpType: input.rfpType ?? 'RFP',
        category: input.category ?? 'commercial_leasing',
        title: input.title.trim(),
        issuingOrg: input.issuingOrg?.trim() || 'The Castle & Nest Properties LLC',
        contactName: input.contactName?.trim() || actor.name,
        contactEmail: input.contactEmail?.trim() || actor.email,
        contactPhone: input.contactPhone?.trim() || '+971 4 489 1100',
        summary: input.summary.trim(),
        businessObjective: input.businessObjective?.trim() || '',
        descriptionHtml: input.descriptionHtml.trim(),
        scopeItemsJson: input.scopeItems as Prisma.InputJsonValue,
        eligibilityCriteriaJson: input.eligibilityCriteria as Prisma.InputJsonValue,
        evaluationCriteriaJson: input.evaluationCriteria as unknown as Prisma.InputJsonValue,
        propertyRequirementsJson: (input.propertyRequirements ?? {}) as Prisma.InputJsonValue,
        commercialRequirementsJson: (input.commercialRequirements ?? {}) as Prisma.InputJsonValue,
        documentsJson: (input.documents ?? []) as unknown as Prisma.InputJsonValue,
        statusHistoryJson: [
          { status: 'draft', actor: actor.name, timestamp: new Date().toISOString(), note: 'Created RFP draft' },
        ] as unknown as Prisma.InputJsonValue,
        status: 'draft',
        isPublicVisible: input.isPublicVisible ?? true,
        approvalRequired: input.approvalRequired ?? true,
        templateId: input.templateId ?? null,
        currency: input.currency?.trim() || 'AED',
        budgetCapMinor: input.budgetCapMinor !== undefined ? BigInt(input.budgetCapMinor) : null,
        questionDeadline: input.questionDeadline ? new Date(input.questionDeadline) : null,
        submissionDeadline: new Date(input.submissionDeadline),
        evaluationStartDate: input.evaluationStartDate ? new Date(input.evaluationStartDate) : null,
        expectedDecisionDate: input.expectedDecisionDate ? new Date(input.expectedDecisionDate) : null,
        validityDays: input.validityDays ?? 60,
        createdBy: actor.name,
      },
      include: { _count: { select: { proposals: true } } },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: 'Create RFP',
        entity: created.id,
        details: `${created.rfpType} · ${created.code} · ${created.title}`,
      },
    });
    return mapRfp(created);
  }

  async updateRfp(actor: AuthenticatedActor, id: string, input: UpdateRfpDto) {
    const rfp = await this.prisma.rfp.findFirst({ where: { id, tenantId: actor.tenantId } });
    if (!rfp) throw new NotFoundException('RFP not found');
    if (input.evaluationCriteria) validateWeightsSum100(input.evaluationCriteria);
    validateTimelineDates({
      questionDeadline: input.questionDeadline ?? rfp.questionDeadline?.toISOString(),
      submissionDeadline: input.submissionDeadline ?? rfp.submissionDeadline.toISOString(),
      evaluationStartDate: input.evaluationStartDate ?? rfp.evaluationStartDate?.toISOString(),
      expectedDecisionDate: input.expectedDecisionDate ?? rfp.expectedDecisionDate?.toISOString(),
    });

    const updated = await this.prisma.rfp.update({
      where: { id },
      data: {
        ...(input.rfpType !== undefined && { rfpType: input.rfpType }),
        ...(input.category !== undefined && { category: input.category }),
        ...(input.title !== undefined && { title: input.title.trim() }),
        ...(input.summary !== undefined && { summary: input.summary.trim() }),
        ...(input.businessObjective !== undefined && { businessObjective: input.businessObjective.trim() }),
        ...(input.descriptionHtml !== undefined && { descriptionHtml: input.descriptionHtml.trim() }),
        ...(input.scopeItems !== undefined && { scopeItemsJson: input.scopeItems as Prisma.InputJsonValue }),
        ...(input.eligibilityCriteria !== undefined && { eligibilityCriteriaJson: input.eligibilityCriteria as Prisma.InputJsonValue }),
        ...(input.evaluationCriteria !== undefined && { evaluationCriteriaJson: input.evaluationCriteria as unknown as Prisma.InputJsonValue }),
        ...(input.propertyRequirements !== undefined && { propertyRequirementsJson: input.propertyRequirements as Prisma.InputJsonValue }),
        ...(input.commercialRequirements !== undefined && { commercialRequirementsJson: input.commercialRequirements as Prisma.InputJsonValue }),
        ...(input.documents !== undefined && { documentsJson: input.documents as unknown as Prisma.InputJsonValue }),
        ...(input.isPublicVisible !== undefined && { isPublicVisible: input.isPublicVisible }),
        ...(input.approvalRequired !== undefined && { approvalRequired: input.approvalRequired }),
        ...(input.budgetCapMinor !== undefined && { budgetCapMinor: BigInt(input.budgetCapMinor) }),
        ...(input.questionDeadline !== undefined && { questionDeadline: new Date(input.questionDeadline) }),
        ...(input.submissionDeadline !== undefined && { submissionDeadline: new Date(input.submissionDeadline) }),
        ...(input.evaluationStartDate !== undefined && { evaluationStartDate: new Date(input.evaluationStartDate) }),
        ...(input.expectedDecisionDate !== undefined && { expectedDecisionDate: new Date(input.expectedDecisionDate) }),
      },
      include: { _count: { select: { proposals: true } } },
    });
    return mapRfp(updated);
  }

  async transitionStatus(actor: AuthenticatedActor, id: string, targetStatus: string, note?: string) {
    const rfp = await this.prisma.rfp.findFirst({ where: { id, tenantId: actor.tenantId } });
    if (!rfp) throw new NotFoundException('RFP not found');

    const allowed = ALLOWED_RFP_TRANSITIONS[rfp.status] ?? [];
    if (!allowed.includes(targetStatus)) {
      throw new BadRequestException(`Invalid lifecycle transition from "${rfp.status}" to "${targetStatus}"`);
    }

    const perms = new Set(actor.permissions);
    const hasApprovePerm = perms.has('*:*') || perms.has('rfp:approve');
    if (
      (targetStatus === 'approved' || targetStatus === 'rejected') &&
      rfp.status === 'pending_approval' &&
      !hasApprovePerm
    ) {
      throw new ForbiddenException('Requires rfp:approve permission');
    }
    if (rfp.approvalRequired && rfp.status === 'draft' && targetStatus === 'approved' && !hasApprovePerm) {
      throw new ForbiddenException('Draft must go through pending_approval or require rfp:approve permission');
    }

    const history = Array.isArray(rfp.statusHistoryJson)
      ? (rfp.statusHistoryJson as Array<Record<string, unknown>>)
      : [];
    const nextHistory = [
      ...history,
      { status: targetStatus, actor: actor.name, note: note?.trim(), timestamp: new Date().toISOString() },
    ];

    const updated = await this.prisma.rfp.update({
      where: { id },
      data: {
        status: targetStatus,
        statusHistoryJson: nextHistory as unknown as Prisma.InputJsonValue,
        ...(targetStatus === 'approved' && {
          approvedBy: actor.name,
          approvedAt: new Date(),
          approvalNote: note?.trim() ?? null,
        }),
        ...((targetStatus === 'published' || targetStatus === 'open') && {
          publishedAt: rfp.publishedAt ?? new Date(),
        }),
        ...(targetStatus === 'closed' && { closedAt: new Date() }),
      },
      include: { _count: { select: { proposals: true } } },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: `RFP transition -> ${targetStatus}`,
        entity: id,
        details: `${updated.code}${note ? ` · ${note}` : ''}`,
      },
    });
    return mapRfp(updated);
  }

  async setPublish(actor: AuthenticatedActor, id: string, publish: boolean) {
    const rfp = await this.prisma.rfp.findFirst({ where: { id, tenantId: actor.tenantId } });
    if (!rfp) throw new NotFoundException('RFP not found');
    const perms = new Set(actor.permissions);
    if (publish && rfp.approvalRequired && rfp.status === 'draft' && !perms.has('*:*') && !perms.has('rfp:approve')) {
      throw new ForbiddenException('RFP requires internal approval before publishing');
    }
    const nextStatus = publish ? 'published' : 'draft';
    const history = Array.isArray(rfp.statusHistoryJson) ? (rfp.statusHistoryJson as Array<Record<string, unknown>>) : [];
    const updated = await this.prisma.rfp.update({
      where: { id },
      data: {
        status: nextStatus,
        publishedAt: publish ? rfp.publishedAt ?? new Date() : null,
        statusHistoryJson: [
          ...history,
          { status: nextStatus, actor: actor.name, timestamp: new Date().toISOString() },
        ] as unknown as Prisma.InputJsonValue,
      },
      include: { _count: { select: { proposals: true } } },
    });
    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: publish ? 'Publish RFP' : 'Unpublish RFP',
        entity: id,
        details: updated.code,
      },
    });
    return mapRfp(updated);
  }

  async inviteVendors(actor: AuthenticatedActor, rfpId: string, dto: InviteRfpVendorsDto) {
    const rfp = await this.prisma.rfp.findFirst({ where: { id: rfpId, tenantId: actor.tenantId } });
    if (!rfp) throw new NotFoundException('RFP not found');
    const created = [];
    for (const inv of dto.invitations) {
      const row = await this.prisma.rfpInvitation.create({
        data: {
          tenantId: actor.tenantId,
          rfpId,
          partnerId: inv.partnerId ?? null,
          companyName: inv.companyName.trim(),
          email: inv.email.trim().toLowerCase(),
          status: 'invited',
          invitedBy: actor.name,
        },
      });
      created.push({
        id: row.id,
        rfpId: row.rfpId,
        partnerId: row.partnerId,
        companyName: row.companyName,
        email: row.email,
        status: row.status,
        invitedBy: row.invitedBy,
        invitedAt: row.invitedAt.toISOString(),
      });
      await this.notify(
        inv.email,
        `Invitation to submit proposal: ${rfp.code} — ${rfp.title}`,
        `You are invited by ${rfp.issuingOrg} to respond before ${rfp.submissionDeadline.toISOString().slice(0, 10)}.`,
      );
    }
    if (rfp.status === 'published' || rfp.status === 'approved') {
      await this.prisma.rfp.update({ where: { id: rfpId }, data: { status: 'invitation_sent' } });
    }
    return created;
  }

  async answerQuestion(actor: AuthenticatedActor, questionId: string, dto: AnswerRfpQuestionDto) {
    const q = await this.prisma.rfpQuestion.findFirst({
      where: { id: questionId, tenantId: actor.tenantId },
      include: { rfp: true },
    });
    if (!q) throw new NotFoundException('Clarification question not found');
    const updated = await this.prisma.rfpQuestion.update({
      where: { id: questionId },
      data: {
        answer: dto.answer.trim(),
        answeredBy: actor.name,
        isPublicToAll: dto.isPublicToAll ?? q.isPublicToAll,
        status: 'answered',
        answeredAt: new Date(),
      },
    });
    await this.notify(q.askedByEmail, `Answer to your question on ${q.rfp.code}`, dto.answer.trim());
    return {
      id: updated.id,
      rfpId: updated.rfpId,
      askedByName: updated.askedByName,
      askedByCompany: updated.askedByCompany,
      askedByEmail: updated.askedByEmail,
      question: updated.question,
      answer: updated.answer,
      answeredBy: updated.answeredBy,
      isPublicToAll: updated.isPublicToAll,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
      answeredAt: updated.answeredAt?.toISOString() ?? null,
    };
  }

  async listProposals(actor: AuthenticatedActor, rfpId?: string, mineOnly = false) {
    const perms = new Set(actor.permissions);
    const isPartnerOrRestricted =
      mineOnly ||
      actor.persona === 'partner' ||
      (!perms.has('*:*') && !perms.has('proposal:review') && !perms.has('rfp:evaluate'));

    const rows = await this.prisma.rfpProposal.findMany({
      where: {
        tenantId: actor.tenantId,
        ...(rfpId && { rfpId }),
        ...(isPartnerOrRestricted && {
          OR: [{ submittedByUserId: actor.userId }, { email: actor.email }],
        }),
      },
      include: {
        rfp: { select: { title: true } },
        evaluations: { orderBy: { createdAt: 'desc' } },
        revisions: { orderBy: { version: 'desc' } },
      },
      orderBy: [{ weightedScore: 'desc' }, { submittedAt: 'desc' }],
    });
    return rows.map((r) => mapProposal(r, { hideConfidentialReviews: isPartnerOrRestricted }));
  }

  async submitOrRevisePartnerProposal(
    actor: AuthenticatedActor,
    rfpId: string,
    input: SubmitRfpProposalDto,
    existingProposalId?: string,
  ) {
    const rfp = await this.prisma.rfp.findFirst({ where: { id: rfpId, tenantId: actor.tenantId } });
    if (!rfp) throw new NotFoundException('RFP not found');
    if (!input.asDraft && rfp.submissionDeadline.getTime() < Date.now()) {
      throw new BadRequestException('Proposal submission deadline has passed');
    }

    if (existingProposalId) {
      const existing = await this.prisma.rfpProposal.findFirst({
        where: { id: existingProposalId, rfpId, tenantId: actor.tenantId },
      });
      if (!existing) throw new NotFoundException('Proposal not found');
      if (
        actor.persona === 'partner' &&
        existing.submittedByUserId !== actor.userId &&
        existing.email !== actor.email
      ) {
        throw new ForbiddenException('Cannot modify another vendor proposal');
      }
      const nextVersion = existing.revisionNumber + 1;
      const nextStatus = input.asDraft ? 'draft' : existing.status === 'draft' ? 'submitted' : 'revised';
      const updated = await this.prisma.rfpProposal.update({
        where: { id: existing.id },
        data: {
          executiveSummary: input.executiveSummary.trim(),
          technicalProposalNotes: input.technicalProposalNotes?.trim() ?? existing.technicalProposalNotes,
          commercialProposalNotes: input.commercialProposalNotes?.trim() ?? existing.commercialProposalNotes,
          proposedOptionsJson: (input.proposedOptions ?? existing.proposedOptionsJson) as unknown as Prisma.InputJsonValue,
          implementationBudgetMinor: BigInt(input.implementationBudgetMinor),
          recurringCostMinor: BigInt(input.recurringCostMinor),
          deliveryTimelineWeeks: input.deliveryTimelineWeeks,
          documentUrlsJson: (input.documentUrls ?? existing.documentUrlsJson) as Prisma.InputJsonValue,
          status: nextStatus,
          revisionNumber: nextVersion,
          lastModifiedBy: actor.name,
        },
        include: { rfp: { select: { title: true } }, revisions: { orderBy: { version: 'desc' } } },
      });
      await this.prisma.rfpProposalRevision.create({
        data: {
          proposalId: updated.id,
          version: nextVersion,
          snapshotJson: { executiveSummary: updated.executiveSummary, proposedOptions: input.proposedOptions ?? [] } as unknown as Prisma.InputJsonValue,
          changeNote: input.changeNote?.trim() || `Revision v${nextVersion}`,
          createdBy: actor.name,
        },
      });
      return mapProposal(updated, { hideConfidentialReviews: actor.persona === 'partner' });
    }

    return this.submitPublicProposal(rfp.slug, input, actor);
  }

  async updateProposalStatus(
    actor: AuthenticatedActor,
    proposalId: string,
    dto: UpdateProposalStatusDto,
  ) {
    const existing = await this.prisma.rfpProposal.findFirst({
      where: { id: proposalId, tenantId: actor.tenantId },
      include: { rfp: true },
    });
    if (!existing) throw new NotFoundException('Proposal not found');

    if (dto.status === 'withdrawn') {
      const isOwner = existing.submittedByUserId === actor.userId || existing.email === actor.email;
      const perms = new Set(actor.permissions);
      if (!isOwner && !perms.has('*:*') && !perms.has('proposal:review')) {
        throw new ForbiddenException('Only proposal owner or procurement reviewer can withdraw');
      }
    }

    const updated = await this.prisma.rfpProposal.update({
      where: { id: proposalId },
      data: {
        status: dto.status,
        ...(dto.reviewerNotes !== undefined && { reviewerNotes: dto.reviewerNotes.trim() }),
      },
      include: { rfp: { select: { title: true } }, evaluations: true },
    });

    await this.notify(
      existing.email,
      `Proposal ${existing.trackingCode} status: ${dto.status}`,
      dto.reviewerNotes || `Your proposal for ${existing.rfp.code} is now ${dto.status}.`,
    );

    return mapProposal(updated);
  }

  async evaluateProposal(
    actor: AuthenticatedActor,
    rfpId: string,
    proposalId: string,
    input: EvaluateRfpProposalDto,
  ) {
    const proposal = await this.prisma.rfpProposal.findFirst({
      where: { id: proposalId, rfpId, tenantId: actor.tenantId },
      include: { rfp: true },
    });
    if (!proposal) throw new NotFoundException('Vendor proposal not found');
    if (proposal.rfp.status === 'awarded' || proposal.rfp.status === 'closed') {
      throw new BadRequestException('Cannot alter scores after final RFP decision');
    }

    const criteria = Array.isArray(proposal.rfp.evaluationCriteriaJson)
      ? (proposal.rfp.evaluationCriteriaJson as { key: string; weight: number }[])
      : [];
    const totalWeight = criteria.reduce((sum, c) => sum + (Number(c.weight) || 0), 0) || 100;
    const weighted = criteria.reduce((sum, c) => {
      const raw = Number(input.criteriaScores[c.key] ?? 0);
      const bounded = Math.max(0, Math.min(100, raw));
      return sum + (bounded * (Number(c.weight) || 0)) / totalWeight;
    }, 0);
    const totalScore = Math.round(weighted * 10) / 10;

    await this.prisma.rfpEvaluation.create({
      data: {
        rfpId,
        proposalId,
        evaluatorId: actor.userId,
        evaluatorName: actor.name,
        criteriaScoresJson: input.criteriaScores as Prisma.InputJsonValue,
        totalScore,
        comments: input.comments.trim(),
        recommendation: input.recommendation,
      },
    });

    const nextStatus =
      input.nextStatus ??
      (input.recommendation === 'shortlist'
        ? 'shortlisted'
        : input.recommendation === 'reject'
          ? 'rejected'
          : 'under_review');

    const updated = await this.prisma.rfpProposal.update({
      where: { id: proposalId },
      data: {
        weightedScore: totalScore,
        status: nextStatus,
        reviewerNotes: input.comments.trim(),
      },
      include: {
        rfp: { select: { title: true } },
        evaluations: { orderBy: { createdAt: 'desc' } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: 'Evaluate vendor proposal',
        entity: proposalId,
        details: `${proposal.companyName} scored ${totalScore}/100 (${nextStatus})`,
      },
    });
    return mapProposal(updated);
  }

  async createContract(actor: AuthenticatedActor, rfpId: string, input: CreateRfpContractDto) {
    const proposal = await this.prisma.rfpProposal.findFirst({
      where: { id: input.proposalId, rfpId, tenantId: actor.tenantId },
      include: { rfp: true },
    });
    if (!proposal) throw new NotFoundException('RFP proposal not found');

    const [contract] = await this.prisma.$transaction([
      this.prisma.rfpContract.create({
        data: {
          tenantId: actor.tenantId,
          rfpId,
          proposalId: proposal.id,
          partnerCompany: proposal.companyName,
          contractValueMinor: BigInt(input.contractValueMinor),
          recurringAnnualMinor: BigInt(input.recurringAnnualMinor),
          startDate: input.startDate,
          endDate: input.endDate,
          status: 'draft', // Indicative award engagement until formal legal execution
          milestonesJson: (input.milestones ?? []) as Prisma.InputJsonValue,
          signedAt: null,
        },
        include: { rfp: { select: { title: true } } },
      }),
      this.prisma.rfpProposal.update({
        where: { id: proposal.id },
        data: { status: 'accepted' },
      }),
      this.prisma.rfp.update({
        where: { id: rfpId },
        data: { status: 'awarded' },
      }),
    ]);

    await this.notify(
      proposal.email,
      `RFP Indicative Award Notice: ${proposal.rfp.code}`,
      `Congratulations ${proposal.companyName}, your proposal ${proposal.trackingCode} has been selected for indicative contract award subject to formal legal execution.`,
    );

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: 'Award RFP contract',
        entity: contract.id,
        details: `${proposal.companyName} for ${proposal.rfp.code}`,
      },
    });
    return {
      id: contract.id,
      rfpId: contract.rfpId,
      rfpTitle: contract.rfp.title,
      proposalId: contract.proposalId,
      partnerCompany: contract.partnerCompany,
      contractValueMinor: Number(contract.contractValueMinor),
      recurringAnnualMinor: Number(contract.recurringAnnualMinor),
      startDate: contract.startDate,
      endDate: contract.endDate,
      status: contract.status,
      milestones: Array.isArray(contract.milestonesJson) ? contract.milestonesJson : [],
      signedAt: contract.signedAt?.toISOString() ?? null,
    };
  }

  async listContracts(actor: AuthenticatedActor) {
    const rows = await this.prisma.rfpContract.findMany({
      where: { tenantId: actor.tenantId },
      include: { rfp: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((contract) => ({
      id: contract.id,
      rfpId: contract.rfpId,
      rfpTitle: contract.rfp.title,
      proposalId: contract.proposalId,
      partnerCompany: contract.partnerCompany,
      contractValueMinor: Number(contract.contractValueMinor),
      recurringAnnualMinor: Number(contract.recurringAnnualMinor),
      startDate: contract.startDate,
      endDate: contract.endDate,
      status: contract.status,
      milestones: Array.isArray(contract.milestonesJson) ? contract.milestonesJson : [],
      signedAt: contract.signedAt?.toISOString() ?? null,
    }));
  }

  async listTemplates(actor: AuthenticatedActor) {
    await this.ensureInitialData(actor.tenantId);
    const rows = await this.prisma.rfpTemplate.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { name: 'asc' },
    });
    return rows.map((t) => ({
      id: t.id,
      name: t.name,
      rfpType: t.rfpType,
      category: t.category,
      defaultSchema: t.defaultSchemaJson,
      defaultCriteria: Array.isArray(t.defaultCriteriaJson) ? t.defaultCriteriaJson : [],
      requiredDocuments: Array.isArray(t.requiredDocumentsJson) ? t.requiredDocumentsJson : [],
      approvalRequired: t.approvalRequired,
      defaultValidityDays: t.defaultValidityDays,
      active: t.active,
    }));
  }

  async upsertTemplate(actor: AuthenticatedActor, dto: UpsertRfpTemplateDto) {
    validateWeightsSum100(dto.defaultCriteria);
    const row = await this.prisma.rfpTemplate.upsert({
      where: {
        tenantId_category_rfpType: {
          tenantId: actor.tenantId,
          category: dto.category,
          rfpType: dto.rfpType,
        },
      },
      update: {
        name: dto.name.trim(),
        defaultSchemaJson: dto.defaultSchema as Prisma.InputJsonValue,
        defaultCriteriaJson: dto.defaultCriteria as unknown as Prisma.InputJsonValue,
        requiredDocumentsJson: dto.requiredDocuments as Prisma.InputJsonValue,
        approvalRequired: dto.approvalRequired,
        defaultValidityDays: dto.defaultValidityDays,
      },
      create: {
        tenantId: actor.tenantId,
        name: dto.name.trim(),
        rfpType: dto.rfpType,
        category: dto.category,
        defaultSchemaJson: dto.defaultSchema as Prisma.InputJsonValue,
        defaultCriteriaJson: dto.defaultCriteria as unknown as Prisma.InputJsonValue,
        requiredDocumentsJson: dto.requiredDocuments as Prisma.InputJsonValue,
        approvalRequired: dto.approvalRequired,
        defaultValidityDays: dto.defaultValidityDays,
      },
    });
    return {
      id: row.id,
      name: row.name,
      rfpType: row.rfpType,
      category: row.category,
      defaultSchema: row.defaultSchemaJson,
      defaultCriteria: row.defaultCriteriaJson,
      requiredDocuments: row.requiredDocumentsJson,
      approvalRequired: row.approvalRequired,
      defaultValidityDays: row.defaultValidityDays,
      active: row.active,
    };
  }

  async listRequirements(actor: AuthenticatedActor) {
    await this.ensureInitialData(actor.tenantId);
    const rows = await this.prisma.propertyRequirement.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      customerName: r.customerName,
      companyName: r.companyName,
      email: r.email,
      phone: r.phone,
      customerType: r.customerType,
      requirementType: r.requirementType,
      propertyType: r.propertyType,
      transactionType: r.transactionType,
      preferredLocation: r.preferredLocation,
      areaSqFt: r.areaSqFt,
      budgetMinor: r.budgetMinor !== null ? Number(r.budgetMinor) : null,
      currency: r.currency,
      details: r.details,
      attachments: Array.isArray(r.attachmentsJson) ? r.attachmentsJson : [],
      consentAccepted: r.consentAccepted,
      linkedLeadId: r.linkedLeadId,
      linkedRfpId: r.linkedRfpId,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async convertRequirementToRfp(actor: AuthenticatedActor, reqId: string) {
    const reqRow = await this.prisma.propertyRequirement.findFirst({
      where: { id: reqId, tenantId: actor.tenantId },
    });
    if (!reqRow) throw new NotFoundException('Property requirement not found');

    const createdRfp = await this.createRfp(actor, {
      rfpType: reqRow.customerType === 'corporate' ? 'RFP' : 'RFQ',
      category: reqRow.propertyType.toLowerCase().includes('warehouse') ? 'warehouse' : 'commercial_leasing',
      title: `${reqRow.transactionType}: ${reqRow.propertyType} in ${reqRow.preferredLocation} (${reqRow.referenceCode})`,
      issuingOrg: reqRow.companyName || reqRow.customerName,
      contactName: actor.name,
      contactEmail: actor.email,
      summary: reqRow.details.slice(0, 280),
      descriptionHtml: `<p>${reqRow.details}</p>`,
      scopeItems: [`${reqRow.propertyType} · ${reqRow.preferredLocation}`, reqRow.requirementType],
      eligibilityCriteria: ['Active RERA / DLD Broker License'],
      evaluationCriteria: [
        { key: 'suitability', label: 'Property Suitability', weight: 30 },
        { key: 'location', label: 'Location', weight: 20 },
        { key: 'commercials', label: 'Commercial Terms', weight: 25 },
        { key: 'experience', label: 'Experience', weight: 15 },
        { key: 'availability', label: 'Availability', weight: 10 },
      ],
      propertyRequirements: {
        propertyType: reqRow.propertyType,
        transactionType: reqRow.transactionType,
        preferredCommunities: [reqRow.preferredLocation],
        minAreaSqFt: reqRow.areaSqFt ?? undefined,
      },
      budgetCapMinor: reqRow.budgetMinor ? Number(reqRow.budgetMinor) : undefined,
      currency: reqRow.currency,
      submissionDeadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
    });

    await this.prisma.propertyRequirement.update({
      where: { id: reqId },
      data: { status: 'converted_to_rfp', linkedRfpId: createdRfp.id },
    });

    return createdRfp;
  }
}
