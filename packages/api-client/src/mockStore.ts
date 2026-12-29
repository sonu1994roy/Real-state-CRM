import type {
  AiAgentConfigDto,
  AiEvaluationApprovalDto,
  AiKnowledgeSourceDto,
  AiUsageLogDto,
  InventoryStatus,
  OwnerPropertySubmissionDto,
  OwnerSubmissionStatus,
  PipelineStageKey,
  PropertyMediaAssetDto,
  PropertyPriceHistoryDto,
  PropertyRequirementDto,
  PublicBlogPostDto,
  PublicBrokerApplicationPayloadDto,
  PublicCustomerAccountDto,
  PublicEnquiryPayloadDto,
  PublicEnquiryReceiptDto,
  PublicLegalPageDto,
  PublicListingDto,
  PublicListingSearchQueryDto,
  PublicListingSearchResultDto,
  PublicLocationSuggestionDto,
  PublicPortalBundleDto,
  PublicPostPropertyPayloadDto,
  PublicProjectDto,
  RfpContractDto,
  RfpDto,
  RfpInvitationDto,
  RfpProposalDto,
  RfpQuestionDto,
  RfpTemplateDto,
} from '@propcrm/types';
import {
  MOCK_AI_AGENTS,
  MOCK_AI_APPROVALS,
  MOCK_AI_KNOWLEDGE,
  MOCK_AI_USAGE,
  MOCK_PROPERTY_MEDIA,
  MOCK_PROPERTY_PRICE_HISTORY,
  MOCK_PROPERTY_REQUIREMENTS,
  MOCK_RFPS,
  MOCK_RFP_CONTRACTS,
  MOCK_RFP_INVITATIONS,
  MOCK_RFP_PROPOSALS,
  MOCK_RFP_QUESTIONS,
  MOCK_RFP_TEMPLATES,
} from './data/enterpriseData';
import {
  MOCK_ACTIVITIES,
  MOCK_CONTACTS,
  MOCK_CONVERSATIONS,
  MOCK_LEADS,
  MOCK_SITE_VISITS,
  MOCK_TASKS,
  MOCK_USERS,
  type CrmActivityRecord,
  type CrmContactRecord,
  type CrmConversationRecord,
  type CrmLeadRecord,
  type CrmSiteVisitRecord,
  type CrmTaskRecord,
  type CrmUserRecord,
} from './data/crmData';
import {
  MOCK_BOOKINGS,
  MOCK_COLLECTIONS,
  MOCK_COST_SHEETS,
  MOCK_HANDOVERS,
  MOCK_LISTINGS,
  MOCK_MANDATES,
  MOCK_OWNERS,
  MOCK_OWNER_SUBMISSIONS,
  MOCK_PROJECTS,
  MOCK_PAYMENT_TRANSACTIONS,
  MOCK_REFUNDS,
  MOCK_RENTAL_LEASES,
  MOCK_RENT_INVOICES,
  MOCK_SUPPORT_TICKETS,
  MOCK_UNITS,
  MOCK_VERIFICATIONS,
  type BookingRecord,
  type CollectionRecord,
  type CostSheetRecord,
  type HandoverRecord,
  type MandateRecord,
  type OwnerRecord,
  type PaymentTransactionRecord,
  type ProjectRecord,
  type PropertyListingRecord,
  type RefundRecord,
  type RentInvoiceRecord,
  type RentalLeaseRecord,
  type SupportTicketRecord,
  type UnitRecord,
  type VerificationRecord,
} from './data/propertiesSalesData';
import {
  MOCK_AUDIT_LOGS,
  MOCK_AUTOMATIONS,
  MOCK_BLOG_FAQS,
  MOCK_CAMPAIGNS,
  MOCK_COMMISSIONS,
  MOCK_COMPLIANCE,
  MOCK_FORM_SUBMISSIONS,
  MOCK_INTEGRATIONS,
  MOCK_MEDIA_ASSETS,
  MOCK_PARTNERS,
  MOCK_PARTNER_LEADS,
  MOCK_PAYOUTS,
  MOCK_ROLES_MATRIX,
  MOCK_SEO_REDIRECTS,
  MOCK_SOURCES,
  MOCK_TEMPLATES,
  MOCK_WEBSITE_MENUS,
  MOCK_WEBSITE_PAGES,
  type AuditLogRecord,
  type AutomationSequenceRecord,
  type BlogFaqRecord,
  type CampaignRecord,
  type CommissionRecord,
  type ComplianceItemRecord,
  type FormSubmissionRecord,
  type IntegrationRecord,
  type MediaAssetRecord,
  type MessageTemplateRecord,
  type PartnerLeadRecord,
  type PartnerRecord,
  type PayoutRecord,
  type RoleMatrixRow,
  type SeoRedirectRecord,
  type SourceRecord,
  type WebsiteMenuRecord,
  type WebsitePageRecord,
} from './data/partnersMarketingCmsData';
import {
  MOCK_CUSTOMER_ACCOUNT_DEFAULT,
  MOCK_PUBLIC_PORTAL_BUNDLE,
} from './data/publicPortalData';

export interface MockCallLogRecord {
  id: string;
  leadId: string;
  leadName: string;
  direction: 'Outbound' | 'Inbound';
  durationLabel: string;
  outcome: 'Connected' | 'No Answer' | 'Callback Requested' | 'Site Visit Fixed';
  notes: string;
  loggedBy: string;
  loggedAt: string;
}

export interface MockDbState {
  version: number;
  leads: CrmLeadRecord[];
  contacts: CrmContactRecord[];
  activities: CrmActivityRecord[];
  tasks: CrmTaskRecord[];
  siteVisits: CrmSiteVisitRecord[];
  calls: MockCallLogRecord[];
  conversations: CrmConversationRecord[];
  listings: PropertyListingRecord[];
  ownerSubmissions: OwnerPropertySubmissionDto[];
  otpChallenges: Record<string, string>;
  owners: OwnerRecord[];
  mandates: MandateRecord[];
  projects: ProjectRecord[];
  units: UnitRecord[];
  verifications: VerificationRecord[];
  bookings: BookingRecord[];
  collections: CollectionRecord[];
  costSheets: CostSheetRecord[];
  refunds: RefundRecord[];
  handovers: HandoverRecord[];
  supportTickets: SupportTicketRecord[];
  rentalLeases: RentalLeaseRecord[];
  rentInvoices: RentInvoiceRecord[];
  paymentTransactions: PaymentTransactionRecord[];
  partners: PartnerRecord[];
  partnerLeads: PartnerLeadRecord[];
  commissions: CommissionRecord[];
  payouts: PayoutRecord[];
  campaigns: CampaignRecord[];
  sources: SourceRecord[];
  automations: AutomationSequenceRecord[];
  templates: MessageTemplateRecord[];
  websitePages: WebsitePageRecord[];
  mediaAssets: MediaAssetRecord[];
  websiteMenus: WebsiteMenuRecord[];
  blogFaqs: BlogFaqRecord[];
  seoRedirects: SeoRedirectRecord[];
  formSubmissions: FormSubmissionRecord[];
  users: CrmUserRecord[];
  rolesMatrix: RoleMatrixRow[];
  integrations: IntegrationRecord[];
  compliance: ComplianceItemRecord[];
  auditLogs: AuditLogRecord[];
  rfps: RfpDto[];
  rfpProposals: RfpProposalDto[];
  rfpContracts: RfpContractDto[];
  rfpTemplates: RfpTemplateDto[];
  rfpQuestions: RfpQuestionDto[];
  rfpInvitations: RfpInvitationDto[];
  propertyRequirements: PropertyRequirementDto[];
  aiAgents: AiAgentConfigDto[];
  aiKnowledge: AiKnowledgeSourceDto[];
  aiUsage: AiUsageLogDto[];
  aiApprovals: AiEvaluationApprovalDto[];
  propertyMedia: PropertyMediaAssetDto[];
  propertyPriceHistory: PropertyPriceHistoryDto[];
  publicBundle: PublicPortalBundleDto;
  customerAccount: PublicCustomerAccountDto;
}

const STORAGE_KEY = 'propcrm_mock_db_v1';

const DEFAULT_CALLS: MockCallLogRecord[] = [
  {
    id: 'CALL-01',
    leadId: 'LD-1001',
    leadName: 'Rahul Menon',
    direction: 'Outbound',
    durationLabel: '06m 18s',
    outcome: 'Site Visit Fixed',
    notes: 'Confirmed family tour of Worli Sky Villa show suite on Saturday.',
    loggedBy: 'Priya Nair',
    loggedAt: '2026-12-15 11:30',
  },
  {
    id: 'CALL-02',
    leadId: 'LD-1002',
    leadName: 'Sneha Kapoor',
    direction: 'Inbound',
    durationLabel: '04m 05s',
    outcome: 'Connected',
    notes: 'Requested revised floor-rise cost sheet for Wing B.',
    loggedBy: 'Rohan Kulkarni',
    loggedAt: '2026-12-14 16:45',
  },
];

export function createInitialMockDb(): MockDbState {
  return structuredClone({
    version: 1,
    leads: MOCK_LEADS,
    contacts: MOCK_CONTACTS,
    activities: MOCK_ACTIVITIES,
    tasks: MOCK_TASKS,
    siteVisits: MOCK_SITE_VISITS,
    calls: DEFAULT_CALLS,
    conversations: MOCK_CONVERSATIONS,
    listings: MOCK_LISTINGS,
    ownerSubmissions: MOCK_OWNER_SUBMISSIONS,
    otpChallenges: {},
    owners: MOCK_OWNERS,
    mandates: MOCK_MANDATES,
    projects: MOCK_PROJECTS,
    units: MOCK_UNITS,
    verifications: MOCK_VERIFICATIONS,
    bookings: MOCK_BOOKINGS,
    collections: MOCK_COLLECTIONS,
    costSheets: MOCK_COST_SHEETS,
    refunds: MOCK_REFUNDS,
    handovers: MOCK_HANDOVERS,
    supportTickets: MOCK_SUPPORT_TICKETS,
    rentalLeases: MOCK_RENTAL_LEASES,
    rentInvoices: MOCK_RENT_INVOICES,
    paymentTransactions: MOCK_PAYMENT_TRANSACTIONS,
    partners: MOCK_PARTNERS,
    partnerLeads: MOCK_PARTNER_LEADS,
    commissions: MOCK_COMMISSIONS,
    payouts: MOCK_PAYOUTS,
    campaigns: MOCK_CAMPAIGNS,
    sources: MOCK_SOURCES,
    automations: MOCK_AUTOMATIONS,
    templates: MOCK_TEMPLATES,
    websitePages: MOCK_WEBSITE_PAGES,
    mediaAssets: MOCK_MEDIA_ASSETS,
    websiteMenus: MOCK_WEBSITE_MENUS,
    blogFaqs: MOCK_BLOG_FAQS,
    seoRedirects: MOCK_SEO_REDIRECTS,
    formSubmissions: MOCK_FORM_SUBMISSIONS,
    users: MOCK_USERS,
    rolesMatrix: MOCK_ROLES_MATRIX,
    integrations: MOCK_INTEGRATIONS,
    compliance: MOCK_COMPLIANCE,
    auditLogs: MOCK_AUDIT_LOGS,
    rfps: MOCK_RFPS,
    rfpProposals: MOCK_RFP_PROPOSALS,
    rfpContracts: MOCK_RFP_CONTRACTS,
    rfpTemplates: MOCK_RFP_TEMPLATES,
    rfpQuestions: MOCK_RFP_QUESTIONS,
    rfpInvitations: MOCK_RFP_INVITATIONS,
    propertyRequirements: MOCK_PROPERTY_REQUIREMENTS,
    aiAgents: MOCK_AI_AGENTS,
    aiKnowledge: MOCK_AI_KNOWLEDGE,
    aiUsage: MOCK_AI_USAGE,
    aiApprovals: MOCK_AI_APPROVALS,
    propertyMedia: MOCK_PROPERTY_MEDIA,
    propertyPriceHistory: MOCK_PROPERTY_PRICE_HISTORY,
    publicBundle: MOCK_PUBLIC_PORTAL_BUNDLE,
    customerAccount: MOCK_CUSTOMER_ACCOUNT_DEFAULT,
  });
}

let memoryDb: MockDbState | null = null;

export function readMockDb(): MockDbState {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MockDbState>;
        if (parsed && parsed.version === 1 && parsed.publicBundle) {
          if (!Array.isArray(parsed.ownerSubmissions)) {
            parsed.ownerSubmissions = structuredClone(MOCK_OWNER_SUBMISSIONS);
          }
          if (!Array.isArray(parsed.rentalLeases)) {
            parsed.rentalLeases = structuredClone(MOCK_RENTAL_LEASES);
          }
          if (!Array.isArray(parsed.rentInvoices)) {
            parsed.rentInvoices = structuredClone(MOCK_RENT_INVOICES);
          }
          if (!Array.isArray(parsed.paymentTransactions)) {
            parsed.paymentTransactions = structuredClone(MOCK_PAYMENT_TRANSACTIONS);
          }
          if (!Array.isArray(parsed.rfps)) {
            parsed.rfps = structuredClone(MOCK_RFPS);
          } else {
            parsed.rfps = parsed.rfps.map((r) => ({
              ...r,
              rfpType: r.rfpType ?? 'RFP',
              category: r.category ?? 'platform_technology',
              issuingOrg: r.issuingOrg ?? 'The Castle & Nest Properties LLC',
              contactName: r.contactName ?? 'Procurement Desk',
              contactEmail: r.contactEmail ?? 'rfp@castlenest.ae',
              contactPhone: r.contactPhone ?? '+971 4 489 1100',
              businessObjective: r.businessObjective ?? '',
              scopeItems: Array.isArray(r.scopeItems) ? r.scopeItems : [],
              eligibilityCriteria: Array.isArray(r.eligibilityCriteria) ? r.eligibilityCriteria : [],
              evaluationCriteria: Array.isArray(r.evaluationCriteria) ? r.evaluationCriteria : [],
              propertyRequirements: r.propertyRequirements ?? {},
              commercialRequirements: r.commercialRequirements ?? {},
              documents: Array.isArray(r.documents) ? r.documents : [],
              statusHistory: Array.isArray(r.statusHistory) ? r.statusHistory : [],
              isPublicVisible: r.isPublicVisible ?? true,
              approvalRequired: r.approvalRequired ?? true,
              validityDays: r.validityDays ?? 90,
            }));
          }
          if (!Array.isArray(parsed.rfpProposals)) {
            parsed.rfpProposals = structuredClone(MOCK_RFP_PROPOSALS);
          } else {
            parsed.rfpProposals = parsed.rfpProposals.map((p) => ({
              ...p,
              experienceYears: p.experienceYears ?? 5,
              technicalProposalNotes: p.technicalProposalNotes ?? '',
              commercialProposalNotes: p.commercialProposalNotes ?? '',
              proposedOptions: Array.isArray(p.proposedOptions) ? p.proposedOptions : [],
              capabilities: Array.isArray(p.capabilities) ? p.capabilities : [],
              documentUrls: Array.isArray(p.documentUrls) ? p.documentUrls : [],
              revisionNumber: p.revisionNumber ?? 1,
              evaluations: Array.isArray(p.evaluations) ? p.evaluations : [],
              revisions: Array.isArray(p.revisions) ? p.revisions : [],
            }));
          }
          if (!Array.isArray(parsed.rfpContracts)) {
            parsed.rfpContracts = structuredClone(MOCK_RFP_CONTRACTS);
          }
          if (!Array.isArray(parsed.rfpTemplates)) {
            parsed.rfpTemplates = structuredClone(MOCK_RFP_TEMPLATES);
          }
          if (!Array.isArray(parsed.rfpQuestions)) {
            parsed.rfpQuestions = structuredClone(MOCK_RFP_QUESTIONS);
          }
          if (!Array.isArray(parsed.rfpInvitations)) {
            parsed.rfpInvitations = structuredClone(MOCK_RFP_INVITATIONS);
          }
          if (!Array.isArray(parsed.propertyRequirements)) {
            parsed.propertyRequirements = structuredClone(MOCK_PROPERTY_REQUIREMENTS);
          }
          if (!Array.isArray(parsed.aiAgents)) {
            parsed.aiAgents = structuredClone(MOCK_AI_AGENTS);
          }
          if (!Array.isArray(parsed.aiKnowledge)) {
            parsed.aiKnowledge = structuredClone(MOCK_AI_KNOWLEDGE);
          }
          if (!Array.isArray(parsed.aiUsage)) {
            parsed.aiUsage = structuredClone(MOCK_AI_USAGE);
          }
          if (!Array.isArray(parsed.aiApprovals)) {
            parsed.aiApprovals = structuredClone(MOCK_AI_APPROVALS);
          }
          if (!Array.isArray(parsed.propertyMedia)) {
            parsed.propertyMedia = structuredClone(MOCK_PROPERTY_MEDIA);
          }
          if (!Array.isArray(parsed.propertyPriceHistory)) {
            parsed.propertyPriceHistory = structuredClone(MOCK_PROPERTY_PRICE_HISTORY);
          }
          if (!parsed.otpChallenges) {
            parsed.otpChallenges = {};
          }
          return parsed as MockDbState;
        }
      }
    } catch {
      // ignore corrupted storage and fall back to seeded initial state
    }
    const seed = createInitialMockDb();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // ignore quota errors
    }
    return seed;
  }

  if (!memoryDb) {
    memoryDb = createInitialMockDb();
  }
  return memoryDb;
}

export function writeMockDb(next: MockDbState): MockDbState {
  memoryDb = next;
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

export function resetMockDb(): MockDbState {
  const seed = createInitialMockDb();
  return writeMockDb(seed);
}

export function appendAudit(
  db: MockDbState,
  actor: string,
  action: string,
  entity: string,
  details: string,
): void {
  db.auditLogs.unshift({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    actor,
    action,
    entity,
    details,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
  });
}

export function recordPublicEnquiryInDb(payload: PublicEnquiryPayloadDto): PublicEnquiryReceiptDto {
  const db = readMockDb();
  const matchedListing = db.publicBundle.listings.find(
    (l) => l.id === payload.propertyId || l.slug === payload.propertyId,
  );
  const advisorName = matchedListing?.advisor.name ?? 'Priya Nair';
  const refId = `ENQ-${Math.floor(100000 + Math.random() * 900000)}`;
  const nowIso = new Date().toISOString();

  // Dedupe lead by phone or email (mock mirror of backend service rule)
  const cleanPhone = payload.phone.replace(/\s+/g, '');
  let existingLead = db.leads.find(
    (l) => l.phone.replace(/\s+/g, '') === cleanPhone,
  );

  if (!existingLead) {
    let contact = db.contacts.find((c) => c.phone.replace(/\s+/g, '') === cleanPhone);
    if (!contact) {
      contact = {
        id: `CNT-${100 + db.contacts.length}`,
        name: payload.name,
        phone: payload.phone,
        email: payload.email || 'visitor@propcrm.demo',
        city: payload.city || matchedListing?.city || 'Mumbai',
        country: payload.formKind === 'nri' ? 'UAE / Overseas' : 'India',
        isNri: payload.formKind === 'nri',
        roles: ['buyer'],
        linkedLeadsCount: 1,
        consentVersion: 'DPDP-v2.4',
        createdAt: nowIso.slice(0, 10),
      };
      db.contacts.unshift(contact);
    }

    existingLead = {
      id: `LD-${1010 + db.leads.length}`,
      contactId: contact.id,
      name: payload.name,
      phone: payload.phone,
      email: payload.email || contact.email,
      source: 'Website',
      campaign: payload.formKind === 'nri' ? 'NRI Portal Desk' : 'Organic Website Enquiry',
      utmSource: 'propcrm_web',
      utmCampaign: payload.formKind ?? 'enquiry',
      pipeline: matchedListing?.isPerMonth
        ? 'rental'
        : matchedListing?.variant === 'commercial'
          ? 'commercial'
          : 'builder_sale',
      projectName: payload.propertyTitle ?? matchedListing?.title ?? 'Apex Horizon Portfolio',
      unitType: matchedListing ? `${matchedListing.bedrooms || 'Commercial'} BHK` : '3 BHK',
      budgetMinor: matchedListing?.priceMinor ?? 2500000000,
      currency: 'INR',
      buyingTimeline: 'Immediate',
      isNri: payload.formKind === 'nri',
      country: contact.country,
      stage: 'new',
      score: 'hot',
      scorePoints: 82,
      slaStatus: 'on_track',
      ownerId: 'USR-04',
      ownerName: advisorName,
      tags: ['Website Capture', payload.formKind === 'brochure' ? 'Brochure' : 'Private Tour'],
      lastContactedAt: nowIso,
      nextFollowUpAt: nowIso,
      createdAt: nowIso,
    };
    db.leads.unshift(existingLead);
  } else {
    existingLead.lastContactedAt = nowIso;
    if (!existingLead.tags.includes('Repeat Enquiry')) {
      existingLead.tags = [...existingLead.tags, 'Repeat Enquiry'];
    }
  }

  db.activities.unshift({
    id: `ACT-${Date.now()}`,
    leadId: existingLead.id,
    leadName: existingLead.name,
    type: 'system',
    title: `${payload.formKind ?? 'Website'} Submission (${refId})`,
    description:
      payload.message ||
      `Requested follow-up for ${payload.propertyTitle ?? 'featured portfolio'}.`,
    actor: 'Website Form Router',
    timestamp: nowIso.slice(0, 16).replace('T', ' '),
  });

  db.formSubmissions.unshift({
    id: `FRM-${100 + db.formSubmissions.length}`,
    formName:
      payload.formKind === 'site_visit'
        ? 'Site Visit Booking'
        : payload.formKind === 'brochure'
          ? 'Brochure Gate'
          : payload.formKind === 'grievance'
            ? 'DPDP Privacy / Grievance'
            : 'Property Enquiry',
    visitorName: payload.name,
    phone: payload.phone,
    utmCampaign: payload.formKind ?? 'website',
    consentVersion: 'DPDP-v2.4',
    routedLeadId: existingLead.id,
    spamFlag: false,
    submittedAt: nowIso.slice(0, 16).replace('T', ' '),
  });

  if (payload.formKind === 'site_visit' && payload.preferredDate) {
    db.siteVisits.unshift({
      id: `VST-${100 + db.siteVisits.length}`,
      leadId: existingLead.id,
      leadName: existingLead.name,
      projectName: payload.propertyTitle ?? matchedListing?.title ?? 'Horizon Reserve Worli',
      scheduledAt: `${payload.preferredDate} ${payload.preferredSlot ?? '11:00 AM'}`,
      agentName: advisorName,
      pickupLocation: payload.city ? `${payload.city} Experience Desk` : 'Direct Site Arrival',
      status: 'scheduled',
    });
    db.customerAccount.visits.unshift({
      id: `VST-${Date.now().toString().slice(-4)}`,
      propertyTitle: payload.propertyTitle ?? matchedListing?.title ?? 'Horizon Reserve Worli',
      scheduledAt: payload.preferredDate,
      slot: payload.preferredSlot ?? '11:00 AM IST',
      agentName: advisorName,
      status: 'Confirmed',
    });
  }

  if (payload.formKind === 'grievance') {
    db.compliance.unshift({
      id: `CMP-${100 + db.compliance.length}`,
      framework: 'DPDP',
      subject: `${payload.requestType ?? 'Privacy Request'} — ${payload.name}`,
      referenceId: refId,
      validUntilOrDue: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      status: 'action_required',
    });
  }

  db.customerAccount.enquiries.unshift({
    id: refId,
    propertyTitle: payload.propertyTitle ?? matchedListing?.title ?? 'Portfolio Advisory',
    submittedAt: nowIso.slice(0, 10),
    status: 'Advisor Assigned',
    advisorName,
  });

  appendAudit(db, 'Website Visitor', 'CREATE', 'FormSubmission', `${refId} -> Lead ${existingLead.id}`);
  writeMockDb(db);

  return {
    referenceId: refId,
    submittedAt: nowIso,
    assignedAdvisorName: advisorName,
    routedLeadId: existingLead.id,
    message: `Request ${refId} logged cleanly and assigned to ${advisorName}.`,
  };
}

export function sendOwnerSubmissionOtpInDb(phone: string): {
  sent: boolean;
  maskedPhone: string;
  demoOtpHint: string;
} {
  const db = readMockDb();
  const cleanPhone = phone.replace(/\s+/g, '');
  db.otpChallenges[cleanPhone] = '123456';
  writeMockDb(db);
  return {
    sent: true,
    maskedPhone: phone.slice(0, 4) + '••••' + phone.slice(-3),
    demoOtpHint: '123456',
  };
}

export function recordPostPropertyInDb(payload: PublicPostPropertyPayloadDto): {
  submissionId: string;
  trackingCode: string;
  listingId: string;
  referenceId: string;
  message: string;
} {
  const db = readMockDb();
  const cleanPhone = payload.phone.replace(/\s+/g, '');
  const expectedOtp = db.otpChallenges[cleanPhone] ?? '123456';
  if (payload.otpCode && payload.otpCode.trim() !== expectedOtp) {
    throw new Error('Invalid OTP verification code. Enter 123456 in demo mode.');
  }
  const nowIso = new Date().toISOString();
  const num = 1006 + db.ownerSubmissions.length;
  const subId = `OSUB-${num}`;
  const trackingCode = `SUB-2026-${num}`;

  const dupMatch =
    db.listings.find(
      (l) =>
        l.city.toLowerCase() === payload.city.toLowerCase() &&
        l.locality.toLowerCase() === payload.locality.toLowerCase() &&
        Math.abs(l.areaSqFt - payload.areaSqFt) <= 25,
    )?.title ??
    db.ownerSubmissions.find(
      (s) =>
        s.status !== 'rejected' &&
        s.status !== 'archived' &&
        s.city.toLowerCase() === payload.city.toLowerCase() &&
        s.locality.toLowerCase() === payload.locality.toLowerCase() &&
        s.title.toLowerCase() === payload.title.trim().toLowerCase(),
    )?.title;

  const purpose = payload.purpose ?? (payload.transaction === 'Rent' ? 'rent' : 'sell');
  const propertyCategory =
    payload.propertyCategory ??
    (payload.variant === 'commercial'
      ? 'commercial'
      : payload.variant === 'land'
        ? 'land'
        : 'residential');

  const submission: OwnerPropertySubmissionDto = {
    id: subId,
    trackingCode,
    submitterRole: payload.submitterRole,
    purpose,
    propertyCategory,
    variant: payload.variant,
    title: payload.title,
    address: payload.address?.trim() || `${payload.locality}, ${payload.city}`,
    locality: payload.locality,
    city: payload.city,
    pincode: payload.pincode?.trim() || '400001',
    areaSqFt: payload.areaSqFt,
    priceMinor: Math.round(payload.priceMajor * 100),
    securityDepositMinor: payload.securityDepositMajor
      ? Math.round(payload.securityDepositMajor * 100)
      : undefined,
    bedrooms: payload.bedrooms,
    bathrooms: payload.bathrooms,
    furnishing: payload.furnishing,
    powerBackupKva: payload.powerBackupKva,
    lockInMonths: payload.lockInMonths,
    plotFsi: payload.plotFsi,
    facing: payload.facing,
    amenities: payload.amenities ?? [],
    description:
      payload.description?.trim() ||
      `${payload.submitterRole}-submitted property in ${payload.locality}, ${payload.city}.`,
    images:
      payload.images && payload.images.length > 0
        ? payload.images
        : ['/images/prop-facade-tower.png'],
    documents: payload.documents ?? (payload.reraOrMandateRef ? [payload.reraOrMandateRef] : []),
    ownerName: payload.ownerName,
    ownerPhone: payload.phone,
    ownerEmail: payload.ownerEmail,
    otpVerified: true,
    consentAccepted: payload.consentAccepted,
    status: 'submitted',
    duplicateFlag: Boolean(dupMatch),
    duplicateMatchTitle: dupMatch,
    assignedInspector: 'Verification Intake Desk',
    reviewNotes: dupMatch
      ? `Auto-flag: matches existing property "${dupMatch}".`
      : 'Queued for admin identity, ownership, and duplicate review.',
    validityDays: 90,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.ownerSubmissions.unshift(submission);

  // Unified Customer 360 contact + CRM Lead (does NOT publish to public listings!)
  let contact = db.contacts.find((c) => c.phone.replace(/\s+/g, '') === cleanPhone);
  const ownerRole = purpose === 'sell' ? 'seller' : 'landlord';
  if (!contact) {
    contact = {
      id: `CNT-${100 + db.contacts.length}`,
      name: payload.ownerName,
      phone: payload.phone,
      email: payload.ownerEmail || 'owner@propcrm.demo',
      city: payload.city,
      country: 'India',
      isNri: false,
      roles: ['owner', ownerRole],
      linkedLeadsCount: 1,
      consentVersion: 'DPDP-v2.4',
      createdAt: nowIso.slice(0, 10),
    };
    db.contacts.unshift(contact);
  } else {
    if (!contact.roles.includes('owner')) contact.roles = [...contact.roles, 'owner'];
    if (!contact.roles.includes(ownerRole)) contact.roles = [...contact.roles, ownerRole];
    contact.linkedLeadsCount += 1;
  }

  db.leads.unshift({
    id: `LD-${1010 + db.leads.length}`,
    contactId: contact.id,
    name: payload.ownerName,
    phone: payload.phone,
    email: payload.ownerEmail || contact.email,
    source: 'Owner Submission',
    campaign: 'Sell / Rent Your Property Journey',
    utmSource: 'propcrm_web',
    utmCampaign: 'post_property',
    pipeline: purpose === 'sell' ? 'seller_owner' : 'rental',
    projectName: payload.title,
    unitType:
      propertyCategory === 'commercial'
        ? 'Commercial Suite'
        : propertyCategory === 'land'
          ? 'Plot / Land'
          : `${payload.bedrooms} BHK`,
    budgetMinor: submission.priceMinor,
    currency: 'INR',
    buyingTimeline: 'Immediate',
    isNri: false,
    country: 'India',
    stage: 'new',
    score: 'warm',
    scorePoints: 76,
    slaStatus: 'on_track',
    ownerId: 'USR-04',
    ownerName: 'Priya Nair',
    tags: ['Owner Submission', trackingCode],
    lastContactedAt: nowIso,
    nextFollowUpAt: nowIso,
    createdAt: nowIso,
  });

  appendAudit(
    db,
    payload.ownerName,
    'SUBMIT_OWNER_PROPERTY',
    subId,
    `${trackingCode} (${payload.title}) queued as submitted; public visibility gated until admin approval.`,
  );
  writeMockDb(db);

  return {
    submissionId: subId,
    trackingCode,
    listingId: subId,
    referenceId: trackingCode,
    message: `Submission ${trackingCode} recorded under verification review. Public portal publishing stays locked until Admin approval.`,
  };
}

export function trackOwnerSubmissionInDb(
  trackingCode: string,
  phoneLast4OrFull?: string,
): OwnerPropertySubmissionDto | null {
  const db = readMockDb();
  const code = trackingCode.trim().toUpperCase();
  const found = db.ownerSubmissions.find((s) => s.trackingCode.toUpperCase() === code);
  if (!found) return null;
  if (phoneLast4OrFull && phoneLast4OrFull.trim().length >= 4) {
    const cleanInput = phoneLast4OrFull.replace(/\D/g, '');
    const cleanOwner = found.ownerPhone.replace(/\D/g, '');
    if (!cleanOwner.endsWith(cleanInput.slice(-4))) {
      return null;
    }
  }
  return found;
}

export function reviewOwnerSubmissionInDb(
  id: string,
  action:
    | 'assign'
    | 'start_verification'
    | 'request_correction'
    | 'reject'
    | 'approve'
    | 'publish'
    | 'unpublish'
    | 'mark_sold'
    | 'mark_rented'
    | 'archive',
  details: {
    inspector?: string;
    reviewNotes?: string;
    reason?: string;
    validityDays?: number;
  } = {},
): OwnerPropertySubmissionDto | null {
  const db = readMockDb();
  const idx = db.ownerSubmissions.findIndex((s) => s.id === id);
  const existing = idx >= 0 ? db.ownerSubmissions[idx] : undefined;
  if (!existing) return null;
  const sub: OwnerPropertySubmissionDto = { ...existing };
  const nowIso = new Date().toISOString();
  if (details.inspector) sub.assignedInspector = details.inspector;
  if (details.reviewNotes) sub.reviewNotes = details.reviewNotes;
  if (details.validityDays && details.validityDays > 0) sub.validityDays = details.validityDays;

  const expiresDate = new Date(Date.now() + sub.validityDays * 86400000).toISOString().slice(0, 10);

  const statusMap: Record<typeof action, OwnerSubmissionStatus> = {
    assign: sub.status === 'submitted' ? 'pending_review' : sub.status,
    start_verification: 'verification_in_progress',
    request_correction: 'more_info_required',
    reject: 'rejected',
    approve: 'approved',
    publish: 'published',
    unpublish: 'temporarily_unavailable',
    mark_sold: 'sold',
    mark_rented: 'rented',
    archive: 'archived',
  };
  sub.status = statusMap[action];
  sub.updatedAt = nowIso;

  if (action === 'request_correction') {
    sub.correctionRequestReason =
      details.reason || 'Ownership proof or clearer photographs requested.';
  }
  if (action === 'reject') {
    sub.rejectedReason = details.reason || 'Rejected during verification review.';
  }

  // Mint CRM inventory listing strictly upon approve or publish
  if (action === 'approve' || action === 'publish') {
    sub.expiresAt = expiresDate;
    if (!sub.approvedListingId) {
      const lstId = `LST-${100 + db.listings.length}`;
      sub.approvedListingId = lstId;
      db.listings.unshift({
        id: lstId,
        title: sub.title,
        type: sub.variant,
        transaction: sub.purpose === 'rent' ? 'Rent' : sub.purpose === 'lease' ? 'Lease' : 'Sale',
        city: sub.city,
        locality: sub.locality,
        configuration:
          sub.propertyCategory === 'commercial'
            ? 'Commercial Suite'
            : sub.propertyCategory === 'land'
              ? 'Plot / Land'
              : `${sub.bedrooms ?? 3} BHK`,
        areaSqFt: sub.areaSqFt,
        priceMinor: sub.priceMinor,
        mandateStatus: 'active',
        verified: true,
        publishStatus: action === 'publish' ? 'published' : 'approved',
        ownerName: sub.ownerName,
        lastCheckedAt: nowIso.slice(0, 10),
      });
    } else {
      db.listings = db.listings.map((l) =>
        l.id === sub.approvedListingId
          ? { ...l, verified: true, publishStatus: action === 'publish' ? 'published' : 'approved' }
          : l,
      );
    }

    if (action === 'publish') {
      const slug = `${sub.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${sub.trackingCode.toLowerCase()}`;
      const existingPubIdx = db.publicBundle.listings.findIndex(
        (p) => p.id === sub.approvedListingId || p.slug === slug,
      );
      const isPerMonth = sub.purpose === 'rent' || sub.purpose === 'lease';
      const pubDto: PublicListingDto = {
        id: sub.approvedListingId,
        slug,
        title: sub.title,
        subtitle: `${sub.locality}, ${sub.city} • Owner Verified`,
        variant: sub.variant,
        variantLabel:
          sub.propertyCategory === 'commercial'
            ? 'Commercial Verified'
            : sub.propertyCategory === 'land'
              ? 'Plot / Land'
              : isPerMonth
                ? 'Verified Rental'
                : 'Resale Mandate',
        transaction: isPerMonth ? 'Rent' : 'Buy',
        status: 'available',
        verified: true,
        reraRegistered: false,
        locality: sub.locality,
        localitySlug: sub.locality.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        city: sub.city,
        citySlug: sub.city.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        bedrooms: sub.bedrooms ?? 0,
        bathrooms: sub.bathrooms ?? 0,
        areaSqFt: sub.areaSqFt,
        priceMinor: sub.priceMinor,
        isPerMonth,
        furnishing: sub.furnishing,
        possessionLabel: 'Ready / Verified Mandate',
        amenities: sub.amenities,
        isFeatured: true,
        addedAt: nowIso.slice(0, 10),
        pincode: sub.pincode,
        heroImageUrl: sub.images[0] ?? '/images/prop-facade-tower.png',
        heroImageAlt: `${sub.title} verified listing`,
        galleryImages: sub.images.map((u, i) => ({
          url: u,
          alt: `${sub.title} photo ${i + 1}`,
          caption: `Verified Photo ${i + 1}`,
        })),
        description: sub.description,
        specs: [
          { label: 'Area', value: `${sub.areaSqFt.toLocaleString('en-IN')} sq.ft.` },
          { label: 'Verification Ref', value: sub.trackingCode },
          { label: 'Valid Until', value: expiresDate },
        ],
        neighborhoodHighlights: [{ category: 'Locality', name: sub.locality, distance: sub.city }],
        mapX: 52,
        mapY: 48,
        advisor: {
          slug: 'priya-nair',
          name: 'Priya Nair',
          role: 'Verification & Listing Advisor',
        },
      };
      if (existingPubIdx >= 0) {
        db.publicBundle.listings[existingPubIdx] = pubDto;
      } else {
        db.publicBundle.listings.unshift(pubDto);
      }
    }
  } else if (
    (action === 'unpublish' ||
      action === 'mark_sold' ||
      action === 'mark_rented' ||
      action === 'archive') &&
    sub.approvedListingId
  ) {
    db.publicBundle.listings = db.publicBundle.listings.map((p) =>
      p.id === sub.approvedListingId
        ? {
            ...p,
            status: action === 'mark_sold' ? 'sold' : action === 'mark_rented' ? 'rented' : p.status,
          }
        : p,
    );
    if (action === 'unpublish' || action === 'archive') {
      db.publicBundle.listings = db.publicBundle.listings.filter(
        (p) => p.id !== sub.approvedListingId,
      );
    }
  }

  db.ownerSubmissions[idx] = sub;
  appendAudit(
    db,
    sub.assignedInspector,
    `SUBMISSION_${action.toUpperCase()}`,
    sub.trackingCode,
    `Status -> ${sub.status}${details.reason ? ` (${details.reason})` : ''}`,
  );
  writeMockDb(db);
  return sub;
}

export function searchPublicListingsInDb(
  query: PublicListingSearchQueryDto = {},
): PublicListingSearchResultDto {
  const db = readMockDb();
  const q = (query.q ?? '').trim().toLowerCase();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, Math.min(24, query.pageSize ?? 6));

  const cityCounts: Record<string, number> = {};
  for (const item of db.publicBundle.listings) {
    cityCounts[item.city] = (cityCounts[item.city] ?? 0) + 1;
  }

  const filtered = db.publicBundle.listings.filter((item) => {
    if (query.transaction && query.transaction !== 'All' && item.transaction !== query.transaction) {
      return false;
    }
    if (query.city && query.city !== 'All Cities' && item.city.toLowerCase() !== query.city.toLowerCase()) {
      return false;
    }
    if (query.locality && !item.locality.toLowerCase().includes(query.locality.toLowerCase())) {
      return false;
    }
    if (query.variant && query.variant !== 'all' && item.variant !== query.variant) {
      return false;
    }
    if (query.minPriceMinor && query.minPriceMinor > 0 && item.priceMinor < query.minPriceMinor) {
      return false;
    }
    if (query.maxPriceMinor && query.maxPriceMinor > 0 && item.priceMinor > query.maxPriceMinor) {
      return false;
    }
    if (query.bedrooms && query.bedrooms > 0 && item.bedrooms < query.bedrooms) {
      return false;
    }
    if (query.bathrooms && query.bathrooms > 0 && item.bathrooms < query.bathrooms) {
      return false;
    }
    if (query.minAreaSqFt && query.minAreaSqFt > 0 && item.areaSqFt < query.minAreaSqFt) {
      return false;
    }
    if (query.maxAreaSqFt && query.maxAreaSqFt > 0 && item.areaSqFt > query.maxAreaSqFt) {
      return false;
    }
    if (
      query.furnishing &&
      query.furnishing !== 'any' &&
      !(item.furnishing ?? '').toLowerCase().includes(query.furnishing.toLowerCase())
    ) {
      return false;
    }
    if (
      query.amenity &&
      !(item.amenities ?? []).some((a) => a.toLowerCase().includes(query.amenity!.toLowerCase()))
    ) {
      return false;
    }
    if (
      query.possession &&
      query.possession !== 'any' &&
      !item.possessionLabel.toLowerCase().includes(query.possession.toLowerCase())
    ) {
      return false;
    }
    if (query.reraOnly && !item.reraRegistered) return false;
    if (query.verifiedOnly && !item.verified) return false;
    if (query.status && query.status !== 'all' && item.status !== query.status) return false;

    if (q) {
      const hay = [
        item.title,
        item.subtitle,
        item.locality,
        item.city,
        item.pincode ?? '',
        item.reraNumber ?? '',
        item.projectSlug ?? '',
        ...(item.amenities ?? []),
        ...item.neighborhoodHighlights.map((n) => n.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (query.sort === 'price_asc') return a.priceMinor - b.priceMinor;
    if (query.sort === 'price_desc') return b.priceMinor - a.priceMinor;
    if (query.sort === 'newest') return (b.addedAt ?? b.id).localeCompare(a.addedAt ?? a.id);
    // 'relevance': featured + available first
    const scoreA = (a.isFeatured ? 2 : 0) + (a.status === 'available' ? 1 : 0);
    const scoreB = (b.isFeatured ? 2 : 0) + (b.status === 'available' ? 1 : 0);
    return scoreB - scoreA;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    cityCounts,
  };
}

export function getLocationSuggestionsInDb(q: string): PublicLocationSuggestionDto[] {
  const db = readMockDb();
  const term = q.trim().toLowerCase();
  const suggestions: PublicLocationSuggestionDto[] = [];

  for (const city of db.publicBundle.cities) {
    const count = db.publicBundle.listings.filter((l) => l.city === city.name).length;
    suggestions.push({
      id: `city-${city.slug}`,
      kind: 'city',
      label: city.name,
      sublabel: `${count} verified listings`,
      city: city.name,
      count,
    });
    for (const loc of city.topLocalities) {
      const locCount = db.publicBundle.listings.filter(
        (l) => l.city === city.name && l.locality.toLowerCase().includes(loc.name.toLowerCase()),
      ).length;
      suggestions.push({
        id: `loc-${city.slug}-${loc.slug}`,
        kind: 'locality',
        label: `${loc.name}, ${city.name}`,
        sublabel: loc.highlight,
        city: city.name,
        locality: loc.name,
        count: locCount,
      });
    }
  }

  for (const prj of db.publicBundle.projects) {
    suggestions.push({
      id: `prj-${prj.id}`,
      kind: 'project',
      label: prj.name,
      sublabel: `${prj.locality}, ${prj.city} · RERA ${prj.reraNumber}`,
      city: prj.city,
      locality: prj.locality,
      count: prj.availableUnits,
    });
  }

  const matched = term
    ? suggestions.filter(
        (s) =>
          s.label.toLowerCase().includes(term) || s.sublabel.toLowerCase().includes(term),
      )
    : suggestions;

  return matched.slice(0, 8);
}

export function recordBrokerApplicationInDb(payload: PublicBrokerApplicationPayloadDto): {
  partnerId: string;
  referenceId: string;
  message: string;
} {
  const db = readMockDb();
  const partnerId = `PRT-${100 + db.partners.length}`;
  const ref = `BRK-${Math.floor(10000 + Math.random() * 90000)}`;
  db.partners.unshift({
    id: partnerId,
    companyName: payload.companyName,
    contactName: payload.contactName,
    phone: payload.phone,
    reraAgentNumber: payload.reraAgentNumber,
    kycStatus: 'pending',
    activeLeadsCount: 0,
    closedDealsCount: 0,
    commissionSlab: '2.0% Base (Pending KYC)',
  });
  appendAudit(db, payload.contactName, 'PARTNER_APPLY', partnerId, `${payload.companyName} (${payload.reraAgentNumber})`);
  writeMockDb(db);
  return {
    partnerId,
    referenceId: ref,
    message: `Partner application ${ref} queued for KYC & RERA agent credential approval.`,
  };
}

export type {
  InventoryStatus,
  PipelineStageKey,
  PublicBlogPostDto,
  PublicLegalPageDto,
  PublicListingDto,
  PublicProjectDto,
};
