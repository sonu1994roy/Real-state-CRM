import type {
  AiAgentConfigDto,
  AiAgentKey,
  AiCommandCenterSummaryDto,
  AiEvaluationApprovalDto,
  AiKnowledgeSourceDto,
  AiLeadScoreInsightDto,
  AiProviderKey,
  PropertyMediaAssetDto,
  PropertyPriceHistoryDto,
  PropertyRequirementDto,
  PublicListingDto,
  RfpCategory,
  RfpCommercialRequirementsDto,
  RfpContractDto,
  RfpCriterionDto,
  RfpDetailDto,
  RfpDocumentDto,
  RfpDto,
  RfpInvitationDto,
  RfpPropertyRequirementsDto,
  RfpProposalDto,
  RfpProposalOptionDto,
  RfpProposalRevisionDto,
  RfpProposalStatus,
  RfpQuestionDto,
  RfpStatus,
  RfpTemplateDto,
  RfpType,
} from '@propcrm/types';
import type { PropertyListingRecord } from './data/propertiesSalesData';
import { appendAudit, readMockDb, writeMockDb } from './mockStore';

function maskSecret(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '••••';
  return clean.length > 8 ? `${clean.slice(0, 4)}••••${clean.slice(-4)}` : `••••${clean.slice(-2)}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
}

// ---------------------------------------------------------------------------
// RFP MANAGEMENT (Public + Dual-Sided CRM + Templates + Client Requirements)
// ---------------------------------------------------------------------------

const PUBLIC_VISIBLE_RFP_STATUSES = new Set<RfpStatus>([
  'published',
  'invitation_sent',
  'open',
  'evaluation',
  'under_evaluation',
  'shortlisted',
]);

const OPEN_SUBMISSION_RFP_STATUSES = new Set<RfpStatus>([
  'published',
  'invitation_sent',
  'open',
  'evaluation',
]);

const ALLOWED_RFP_TRANSITIONS: Record<RfpStatus, RfpStatus[]> = {
  draft: ['pending_approval', 'approved', 'published', 'cancelled'],
  pending_approval: ['approved', 'rejected', 'draft', 'cancelled'],
  approved: ['published', 'open', 'cancelled'],
  published: ['invitation_sent', 'open', 'evaluation', 'under_evaluation', 'cancelled', 'expired'],
  invitation_sent: ['open', 'evaluation', 'under_evaluation', 'cancelled', 'expired'],
  open: ['evaluation', 'under_evaluation', 'shortlisted', 'cancelled', 'expired'],
  evaluation: ['shortlisted', 'awarded', 'rejected', 'closed'],
  under_evaluation: ['shortlisted', 'awarded', 'rejected', 'closed'],
  shortlisted: ['awarded', 'rejected', 'closed'],
  awarded: ['closed'],
  rejected: ['draft', 'closed'],
  cancelled: ['closed'],
  expired: ['closed', 'draft'],
  closed: [],
};

function sanitizeRfpForPublic(rfp: RfpDto, questions: RfpQuestionDto[]): RfpDto {
  const publicDocs = (rfp.documents ?? []).filter((d) => d.visibility === 'public');
  const publicQuestions = questions
    .filter((q) => q.rfpId === rfp.id && q.isPublicToAll && q.status === 'answered' && Boolean(q.answer))
    .map((q) => ({ ...q, askedByEmail: '' }));
  return {
    ...rfp,
    approvalNote: null,
    approvedBy: null,
    approvedAt: null,
    statusHistory: [],
    createdBy: 'Procurement Desk',
    commercialRequirements: {
      pricingFormat: rfp.commercialRequirements?.pricingFormat,
      contractDurationMonths: rfp.commercialRequirements?.contractDurationMonths,
    },
    documents: publicDocs,
    publicQuestions,
  };
}

function validateEvaluationWeights(criteria: RfpCriterionDto[]): void {
  if (!criteria || criteria.length === 0) {
    throw new Error('At least one evaluation criterion is required.');
  }
  const sum = criteria.reduce((acc, c) => acc + Number(c.weight || 0), 0);
  if (Math.abs(sum - 100) > 0.01) {
    throw new Error(`Evaluation criteria weights must sum to 100% (currently ${sum}%).`);
  }
}

function validateRfpDates(dates: {
  questionDeadline?: string | null;
  submissionDeadline: string;
  evaluationStartDate?: string | null;
  expectedDecisionDate?: string | null;
}): void {
  const sub = new Date(dates.submissionDeadline).getTime();
  if (Number.isNaN(sub)) {
    throw new Error('Submission deadline is invalid.');
  }
  if (dates.questionDeadline) {
    const qd = new Date(dates.questionDeadline).getTime();
    if (!Number.isNaN(qd) && qd > sub) {
      throw new Error('Vendor question deadline must be on or before the proposal submission deadline.');
    }
  }
  if (dates.evaluationStartDate) {
    const ev = new Date(dates.evaluationStartDate).getTime();
    if (!Number.isNaN(ev) && ev < sub) {
      throw new Error('Evaluation start date cannot be earlier than the proposal submission deadline.');
    }
  }
  if (dates.expectedDecisionDate && dates.evaluationStartDate) {
    const dec = new Date(dates.expectedDecisionDate).getTime();
    const ev = new Date(dates.evaluationStartDate).getTime();
    if (!Number.isNaN(dec) && !Number.isNaN(ev) && dec < ev) {
      throw new Error('Expected decision date must be on or after the evaluation start date.');
    }
  }
}

export function listPublicRfpsInDb(filters?: {
  rfpType?: RfpType | '';
  category?: RfpCategory | '';
  transactionType?: string;
  location?: string;
  q?: string;
}): RfpDto[] {
  const db = readMockDb();
  let rows = db.rfps.filter((r) => PUBLIC_VISIBLE_RFP_STATUSES.has(r.status) && r.isPublicVisible !== false);
  if (filters?.rfpType) {
    rows = rows.filter((r) => (r.rfpType ?? 'RFP') === filters.rfpType);
  }
  if (filters?.category) {
    rows = rows.filter((r) => (r.category ?? 'platform_technology') === filters.category);
  }
  if (filters?.transactionType) {
    rows = rows.filter(
      (r) =>
        (r.propertyRequirements?.transactionType ?? '').toLowerCase() ===
        filters.transactionType!.toLowerCase(),
    );
  }
  if (filters?.location) {
    const loc = filters.location.toLowerCase();
    rows = rows.filter((r) => {
      const comms = (r.propertyRequirements?.preferredCommunities ?? []).join(' ');
      return `${comms} ${r.summary} ${r.title}`.toLowerCase().includes(loc);
    });
  }
  if (filters?.q) {
    const term = filters.q.toLowerCase();
    rows = rows.filter((r) =>
      `${r.title} ${r.summary} ${r.code} ${r.issuingOrg ?? ''}`.toLowerCase().includes(term),
    );
  }
  return rows.map((r) => sanitizeRfpForPublic(r, db.rfpQuestions));
}

export function getPublicRfpBySlugInDb(slug: string): RfpDto | null {
  const db = readMockDb();
  const rfp = db.rfps.find(
    (r) =>
      (r.slug === slug || r.id === slug || r.code === slug) &&
      PUBLIC_VISIBLE_RFP_STATUSES.has(r.status) &&
      r.isPublicVisible !== false,
  );
  if (!rfp) return null;
  return sanitizeRfpForPublic(rfp, db.rfpQuestions);
}

export function submitPublicRfpProposalInDb(
  slug: string,
  input: {
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    websiteUrl?: string;
    licenseNumber?: string;
    experienceYears?: number;
    companyProfile: string;
    executiveSummary: string;
    technicalProposalNotes?: string;
    commercialProposalNotes?: string;
    implementationBudgetMinor: number;
    recurringCostMinor: number;
    deliveryTimelineWeeks: number;
    capabilities: string[];
    documentUrls: string[];
    proposedOptions?: RfpProposalOptionDto[];
    asDraft?: boolean;
  },
): RfpProposalDto {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.slug === slug || r.id === slug || r.code === slug);
  if (!rfp || !OPEN_SUBMISSION_RFP_STATUSES.has(rfp.status)) {
    throw new Error('Published RFP not found or closed for submissions.');
  }
  if (new Date(rfp.submissionDeadline).getTime() < Date.now()) {
    throw new Error('Proposal submission deadline has passed.');
  }
  const trackingCode = `RFP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const status: RfpProposalStatus = input.asDraft ? 'draft' : 'submitted';
  const now = new Date().toISOString();
  const propId = `prop_${Date.now()}`;
  const created: RfpProposalDto = {
    id: propId,
    rfpId: rfp.id,
    rfpTitle: rfp.title,
    trackingCode,
    companyName: input.companyName.trim(),
    contactName: input.contactName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    websiteUrl: input.websiteUrl?.trim() || null,
    licenseNumber: input.licenseNumber?.trim() || null,
    experienceYears: Number(input.experienceYears) || 0,
    companyProfile: input.companyProfile.trim(),
    executiveSummary: input.executiveSummary.trim(),
    technicalProposalNotes: input.technicalProposalNotes?.trim() || '',
    commercialProposalNotes: input.commercialProposalNotes?.trim() || '',
    proposedOptions: input.proposedOptions ?? [],
    implementationBudgetMinor: Number(input.implementationBudgetMinor) || 0,
    recurringCostMinor: Number(input.recurringCostMinor) || 0,
    deliveryTimelineWeeks: Number(input.deliveryTimelineWeeks) || 8,
    capabilities: input.capabilities ?? [],
    documentUrls: input.documentUrls ?? [],
    status,
    revisionNumber: 1,
    weightedScore: 0,
    reviewerNotes: '',
    lastModifiedBy: input.contactName.trim(),
    submittedAt: now,
    updatedAt: now,
    evaluations: [],
    revisions: [
      {
        id: `rev_${Date.now()}`,
        proposalId: propId,
        version: 1,
        changeNote: input.asDraft ? 'Saved draft proposal' : 'Initial formal proposal submitted',
        createdBy: input.contactName.trim(),
        createdAt: now,
      },
    ],
  };
  db.rfpProposals.unshift(created);
  db.rfps = db.rfps.map((r) =>
    r.id === rfp.id ? { ...r, proposalsCount: (r.proposalsCount ?? 0) + 1 } : r,
  );
  appendAudit(db, input.contactName, 'RFP_PROPOSAL_SUBMIT', created.id, `${rfp.code} · ${input.companyName}`);
  writeMockDb(db);
  return created;
}

export function trackPublicRfpProposalInDb(code: string): RfpProposalDto | null {
  const db = readMockDb();
  const clean = code.trim().toUpperCase();
  const match = db.rfpProposals.find((p) => p.trackingCode.toUpperCase() === clean);
  if (!match) return null;
  return {
    ...match,
    reviewerNotes: '',
    evaluations: [],
  };
}

export function getRfpDetailInDb(id: string): RfpDetailDto | null {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.id === id || r.slug === id || r.code === id);
  if (!rfp) return null;
  return {
    ...rfp,
    invitations: db.rfpInvitations.filter((i) => i.rfpId === rfp.id),
    questions: db.rfpQuestions.filter((q) => q.rfpId === rfp.id),
  };
}

export function createAdminRfpInDb(input: {
  title: string;
  rfpType?: RfpType;
  category?: RfpCategory;
  issuingOrg?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  summary: string;
  businessObjective?: string;
  descriptionHtml: string;
  scopeItems: string[];
  eligibilityCriteria: string[];
  evaluationCriteria: RfpCriterionDto[];
  propertyRequirements?: RfpPropertyRequirementsDto;
  commercialRequirements?: RfpCommercialRequirementsDto;
  documents?: RfpDocumentDto[];
  isPublicVisible?: boolean;
  approvalRequired?: boolean;
  templateId?: string | null;
  currency?: string;
  budgetCapMinor?: number;
  questionDeadline?: string | null;
  submissionDeadline: string;
  evaluationStartDate?: string | null;
  expectedDecisionDate?: string | null;
  validityDays?: number;
  approvalNote?: string;
}): RfpDto {
  validateEvaluationWeights(input.evaluationCriteria);
  validateRfpDates({
    questionDeadline: input.questionDeadline,
    submissionDeadline: input.submissionDeadline,
    evaluationStartDate: input.evaluationStartDate,
    expectedDecisionDate: input.expectedDecisionDate,
  });
  const db = readMockDb();
  const now = new Date().toISOString();
  const prefix = input.rfpType ?? 'RFP';
  const created: RfpDto = {
    id: `rfp_${Date.now()}`,
    slug: slugify(`${input.title}-${Date.now().toString().slice(-4)}`),
    code: `${prefix}-CN-${new Date().getFullYear()}-${String(db.rfps.length + 1).padStart(2, '0')}`,
    rfpType: prefix,
    category: input.category ?? 'office_space',
    title: input.title.trim(),
    issuingOrg: input.issuingOrg ?? 'The Castle & Nest Properties LLC',
    contactName: input.contactName ?? 'Vikramaditya Sen',
    contactEmail: input.contactEmail ?? 'rfp@castlenest.ae',
    contactPhone: input.contactPhone ?? '+971 4 489 1100',
    summary: input.summary.trim(),
    businessObjective: input.businessObjective?.trim() ?? '',
    descriptionHtml: input.descriptionHtml.trim(),
    scopeItems: input.scopeItems,
    eligibilityCriteria: input.eligibilityCriteria,
    evaluationCriteria: input.evaluationCriteria,
    propertyRequirements: input.propertyRequirements ?? {},
    commercialRequirements: input.commercialRequirements ?? {},
    documents: input.documents ?? [],
    status: 'draft',
    isPublicVisible: input.isPublicVisible ?? true,
    approvalRequired: input.approvalRequired ?? true,
    templateId: input.templateId ?? null,
    currency: input.currency || 'AED',
    budgetCapMinor: input.budgetCapMinor ?? null,
    questionDeadline: input.questionDeadline ?? null,
    submissionDeadline: input.submissionDeadline,
    evaluationStartDate: input.evaluationStartDate ?? null,
    expectedDecisionDate: input.expectedDecisionDate ?? null,
    validityDays: input.validityDays ?? 90,
    approvalNote: input.approvalNote ?? null,
    approvedBy: null,
    approvedAt: null,
    publishedAt: null,
    closedAt: null,
    proposalsCount: 0,
    questionsCount: 0,
    invitationsCount: 0,
    createdBy: 'Vikramaditya Sen',
    statusHistory: [
      {
        status: 'draft',
        actor: 'Vikramaditya Sen',
        note: 'Created RFP draft',
        timestamp: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  db.rfps.unshift(created);
  appendAudit(db, 'Vikramaditya Sen', 'RFP_CREATE', created.id, `${created.code} · ${created.title}`);
  writeMockDb(db);
  return created;
}

export function updateAdminRfpInDb(id: string, patch: Partial<RfpDto>): RfpDto | null {
  const db = readMockDb();
  const idx = db.rfps.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const current = db.rfps[idx]!;
  if (patch.evaluationCriteria) {
    validateEvaluationWeights(patch.evaluationCriteria);
  }
  validateRfpDates({
    questionDeadline:
      patch.questionDeadline !== undefined ? patch.questionDeadline : current.questionDeadline,
    submissionDeadline: patch.submissionDeadline ?? current.submissionDeadline,
    evaluationStartDate:
      patch.evaluationStartDate !== undefined
        ? patch.evaluationStartDate
        : current.evaluationStartDate,
    expectedDecisionDate:
      patch.expectedDecisionDate !== undefined
        ? patch.expectedDecisionDate
        : current.expectedDecisionDate,
  });
  const updated: RfpDto = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  db.rfps[idx] = updated;
  db.publicBundle = {
    ...db.publicBundle,
    publishedRfps: listPublicRfpsFromState(db),
  };
  appendAudit(db, 'Vikramaditya Sen', 'RFP_UPDATE', id, updated.code);
  writeMockDb(db);
  return updated;
}

function listPublicRfpsFromState(db: ReturnType<typeof readMockDb>): RfpDto[] {
  return db.rfps
    .filter((r) => PUBLIC_VISIBLE_RFP_STATUSES.has(r.status) && r.isPublicVisible !== false)
    .map((r) => sanitizeRfpForPublic(r, db.rfpQuestions));
}

export function transitionRfpStatusInDb(
  id: string,
  nextStatus: RfpStatus,
  note = '',
): RfpDto | null {
  const db = readMockDb();
  const idx = db.rfps.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const current = db.rfps[idx]!;
  const allowed = ALLOWED_RFP_TRANSITIONS[current.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(`Invalid RFP status transition from ${current.status} to ${nextStatus}.`);
  }
  const now = new Date().toISOString();
  const updated: RfpDto = {
    ...current,
    status: nextStatus,
    approvedBy: nextStatus === 'approved' ? 'Vikramaditya Sen' : current.approvedBy,
    approvedAt: nextStatus === 'approved' ? now : current.approvedAt,
    publishedAt:
      nextStatus === 'published' || nextStatus === 'open'
        ? current.publishedAt ?? now
        : current.publishedAt,
    closedAt: nextStatus === 'closed' ? now : current.closedAt,
    statusHistory: [
      ...(current.statusHistory ?? []),
      { status: nextStatus, actor: 'Vikramaditya Sen', note: note || undefined, timestamp: now },
    ],
    updatedAt: now,
  };
  db.rfps[idx] = updated;
  db.publicBundle = {
    ...db.publicBundle,
    publishedRfps: listPublicRfpsFromState(db),
  };
  appendAudit(db, 'Vikramaditya Sen', `RFP_STATUS_${nextStatus.toUpperCase()}`, id, `${updated.code} ${note}`);
  writeMockDb(db);
  return updated;
}

export function setRfpPublishedInDb(id: string, publish: boolean): RfpDto | null {
  const db = readMockDb();
  const idx = db.rfps.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const current = db.rfps[idx]!;
  const nextStatus: RfpStatus = publish ? 'published' : 'draft';
  const now = new Date().toISOString();
  const updated: RfpDto = {
    ...current,
    status: nextStatus,
    publishedAt: publish ? current.publishedAt ?? now : null,
    statusHistory: [
      ...(current.statusHistory ?? []),
      {
        status: nextStatus,
        actor: 'Vikramaditya Sen',
        note: publish ? 'Published RFP' : 'Moved back to draft',
        timestamp: now,
      },
    ],
    updatedAt: now,
  };
  db.rfps[idx] = updated;
  db.publicBundle = {
    ...db.publicBundle,
    publishedRfps: listPublicRfpsFromState(db),
  };
  appendAudit(db, 'Vikramaditya Sen', publish ? 'RFP_PUBLISH' : 'RFP_UNPUBLISH', id, updated.code);
  writeMockDb(db);
  return updated;
}

export function inviteRfpVendorsInDb(
  rfpId: string,
  invitations: { companyName: string; email: string; partnerId?: string }[],
): RfpInvitationDto[] {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.id === rfpId);
  if (!rfp) throw new Error('RFP not found.');
  const now = new Date().toISOString();
  const created: RfpInvitationDto[] = invitations.map((rec, i) => ({
    id: `inv_${Date.now()}_${i}`,
    rfpId,
    partnerId: rec.partnerId ?? null,
    companyName: rec.companyName.trim(),
    email: rec.email.trim().toLowerCase(),
    status: 'invited',
    invitedBy: 'Vikramaditya Sen',
    invitedAt: now,
  }));
  db.rfpInvitations.unshift(...created);
  db.rfps = db.rfps.map((r) =>
    r.id === rfpId ? { ...r, invitationsCount: (r.invitationsCount ?? 0) + created.length } : r,
  );
  appendAudit(db, 'Vikramaditya Sen', 'RFP_INVITE', rfpId, `Invited ${created.length} vendors`);
  writeMockDb(db);
  return created;
}

export function askPublicRfpQuestionInDb(
  slug: string,
  input: { askedByName: string; askedByEmail: string; askedByCompany?: string; question: string },
): RfpQuestionDto {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.slug === slug || r.id === slug || r.code === slug);
  if (!rfp || !PUBLIC_VISIBLE_RFP_STATUSES.has(rfp.status)) {
    throw new Error('Published RFP not found.');
  }
  const q: RfpQuestionDto = {
    id: `rfpq_${Date.now()}`,
    rfpId: rfp.id,
    askedByName: input.askedByName.trim(),
    askedByEmail: input.askedByEmail.trim(),
    askedByCompany: input.askedByCompany?.trim() || 'Prospective Respondent',
    question: input.question.trim(),
    answer: null,
    answeredBy: null,
    answeredAt: null,
    isPublicToAll: true,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  db.rfpQuestions.unshift(q);
  db.rfps = db.rfps.map((r) =>
    r.id === rfp.id ? { ...r, questionsCount: (r.questionsCount ?? 0) + 1 } : r,
  );
  appendAudit(db, input.askedByName, 'RFP_QUESTION_ASK', q.id, rfp.code);
  writeMockDb(db);
  return q;
}

export function answerRfpQuestionInDb(
  questionId: string,
  answer: string,
  isPublicToAll = true,
): RfpQuestionDto | null {
  const db = readMockDb();
  const idx = db.rfpQuestions.findIndex((q) => q.id === questionId);
  if (idx < 0) return null;
  const updated: RfpQuestionDto = {
    ...db.rfpQuestions[idx]!,
    answer: answer.trim(),
    answeredBy: 'Vikramaditya Sen',
    answeredAt: new Date().toISOString(),
    isPublicToAll,
    status: 'answered',
  };
  db.rfpQuestions[idx] = updated;
  db.publicBundle = {
    ...db.publicBundle,
    publishedRfps: listPublicRfpsFromState(db),
  };
  appendAudit(db, 'Vikramaditya Sen', 'RFP_QUESTION_ANSWER', questionId, updated.rfpId);
  writeMockDb(db);
  return updated;
}

export function listProposalsInDb(opts?: {
  rfpId?: string;
  mineOnly?: boolean;
  actorEmail?: string;
  actorUserId?: string;
}): RfpProposalDto[] {
  const db = readMockDb();
  let rows = db.rfpProposals;
  if (opts?.rfpId) {
    rows = rows.filter((p) => p.rfpId === opts.rfpId);
  }
  if (opts?.mineOnly) {
    const email = (opts.actorEmail ?? '').toLowerCase();
    rows = rows
      .filter(
        (p) =>
          (opts.actorUserId && p.submittedByUserId === opts.actorUserId) ||
          (email && p.email.toLowerCase() === email),
      )
      .map((p) => ({
        ...p,
        reviewerNotes: '',
        evaluations: [],
      }));
  }
  return rows;
}

export function submitOrRevisePartnerProposalInDb(
  rfpId: string,
  input: {
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    websiteUrl?: string;
    licenseNumber?: string;
    experienceYears?: number;
    companyProfile: string;
    executiveSummary: string;
    technicalProposalNotes?: string;
    commercialProposalNotes?: string;
    implementationBudgetMinor: number;
    recurringCostMinor: number;
    deliveryTimelineWeeks: number;
    capabilities: string[];
    documentUrls: string[];
    proposedOptions?: RfpProposalOptionDto[];
    asDraft?: boolean;
    submittedByUserId?: string;
  },
  proposalId?: string,
): RfpProposalDto {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.id === rfpId || r.slug === rfpId);
  if (!rfp || !OPEN_SUBMISSION_RFP_STATUSES.has(rfp.status)) {
    throw new Error('RFP is not open for proposals.');
  }
  if (new Date(rfp.submissionDeadline).getTime() < Date.now()) {
    throw new Error('Proposal submission deadline has passed — submissions are locked.');
  }

  if (proposalId) {
    const idx = db.rfpProposals.findIndex((p) => p.id === proposalId && p.rfpId === rfp.id);
    if (idx < 0) throw new Error('Proposal not found.');
    const prev = db.rfpProposals[idx]!;
    if (prev.status === 'withdrawn' || prev.status === 'approved' || prev.status === 'accepted') {
      throw new Error(`Proposal in status "${prev.status}" cannot be revised.`);
    }
    const nextRev = (prev.revisionNumber ?? 1) + 1;
    const now = new Date().toISOString();
    const revEntry: RfpProposalRevisionDto = {
      id: `rev_${Date.now()}`,
      proposalId: prev.id,
      version: nextRev,
      changeNote: input.asDraft ? `Saved draft revision v${nextRev}` : `Submitted proposal revision v${nextRev}`,
      createdBy: input.contactName.trim(),
      createdAt: now,
    };
    const updated: RfpProposalDto = {
      ...prev,
      companyName: input.companyName.trim(),
      contactName: input.contactName.trim(),
      phone: input.phone.trim(),
      licenseNumber: input.licenseNumber ?? prev.licenseNumber,
      experienceYears: input.experienceYears ?? prev.experienceYears,
      companyProfile: input.companyProfile.trim(),
      executiveSummary: input.executiveSummary.trim(),
      technicalProposalNotes: input.technicalProposalNotes ?? prev.technicalProposalNotes,
      commercialProposalNotes: input.commercialProposalNotes ?? prev.commercialProposalNotes,
      implementationBudgetMinor: Number(input.implementationBudgetMinor) || 0,
      recurringCostMinor: Number(input.recurringCostMinor) || 0,
      deliveryTimelineWeeks: Number(input.deliveryTimelineWeeks) || 8,
      capabilities: input.capabilities ?? [],
      documentUrls: input.documentUrls ?? [],
      proposedOptions: input.proposedOptions ?? prev.proposedOptions ?? [],
      status: input.asDraft ? 'draft' : 'revised',
      revisionNumber: nextRev,
      lastModifiedBy: input.contactName.trim(),
      updatedAt: now,
      revisions: [revEntry, ...(prev.revisions ?? [])],
    };
    db.rfpProposals[idx] = updated;
    appendAudit(db, input.contactName, 'RFP_PROPOSAL_REVISE', updated.id, `Rev ${nextRev}`);
    writeMockDb(db);
    return updated;
  }

  const trackingCode = `RFP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();
  const propId = `prop_${Date.now()}`;
  const created: RfpProposalDto = {
    id: propId,
    rfpId: rfp.id,
    rfpTitle: rfp.title,
    trackingCode,
    submittedByUserId: input.submittedByUserId ?? 'usr_partner_01',
    companyName: input.companyName.trim(),
    contactName: input.contactName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    websiteUrl: input.websiteUrl?.trim() || null,
    licenseNumber: input.licenseNumber?.trim() || null,
    experienceYears: Number(input.experienceYears) || 0,
    companyProfile: input.companyProfile.trim(),
    executiveSummary: input.executiveSummary.trim(),
    technicalProposalNotes: input.technicalProposalNotes ?? '',
    commercialProposalNotes: input.commercialProposalNotes ?? '',
    implementationBudgetMinor: Number(input.implementationBudgetMinor) || 0,
    recurringCostMinor: Number(input.recurringCostMinor) || 0,
    deliveryTimelineWeeks: Number(input.deliveryTimelineWeeks) || 8,
    capabilities: input.capabilities ?? [],
    documentUrls: input.documentUrls ?? [],
    proposedOptions: input.proposedOptions ?? [],
    status: input.asDraft ? 'draft' : 'submitted',
    revisionNumber: 1,
    weightedScore: 0,
    reviewerNotes: '',
    lastModifiedBy: input.contactName.trim(),
    submittedAt: now,
    updatedAt: now,
    evaluations: [],
    revisions: [
      {
        id: `rev_${Date.now()}`,
        proposalId: propId,
        version: 1,
        changeNote: input.asDraft ? 'Saved draft proposal' : 'Submitted formal proposal',
        createdBy: input.contactName.trim(),
        createdAt: now,
      },
    ],
  };
  db.rfpProposals.unshift(created);
  db.rfps = db.rfps.map((r) =>
    r.id === rfp.id ? { ...r, proposalsCount: (r.proposalsCount ?? 0) + 1 } : r,
  );
  appendAudit(db, input.contactName, 'RFP_PROPOSAL_CREATE', created.id, `${rfp.code} · ${created.companyName}`);
  writeMockDb(db);
  return created;
}

export function updateProposalStatusInDb(
  proposalId: string,
  status: RfpProposalStatus,
  reviewerNotes?: string,
): RfpProposalDto | null {
  const db = readMockDb();
  const idx = db.rfpProposals.findIndex((p) => p.id === proposalId);
  if (idx < 0) return null;
  const prev = db.rfpProposals[idx]!;
  const updated: RfpProposalDto = {
    ...prev,
    status,
    reviewerNotes: reviewerNotes !== undefined ? reviewerNotes : prev.reviewerNotes,
  };
  db.rfpProposals[idx] = updated;
  appendAudit(db, 'Vikramaditya Sen', 'RFP_PROPOSAL_STATUS', proposalId, `${updated.companyName} -> ${status}`);
  writeMockDb(db);
  return updated;
}

export function evaluateRfpProposalInDb(
  rfpId: string,
  proposalId: string,
  input: {
    criteriaScores: Record<string, number>;
    comments: string;
    recommendation: 'shortlist' | 'hold' | 'reject';
    nextStatus?: RfpProposalDto['status'];
  },
): RfpProposalDto | null {
  const db = readMockDb();
  const rfp = db.rfps.find((r) => r.id === rfpId);
  if (!rfp) return null;
  const totalWeight = rfp.evaluationCriteria.reduce((acc, c) => acc + c.weight, 0) || 100;
  const weighted = rfp.evaluationCriteria.reduce((acc, c) => {
    const raw = Math.max(0, Math.min(100, Number(input.criteriaScores[c.key] ?? 0)));
    return acc + (raw * c.weight) / totalWeight;
  }, 0);
  const totalScore = Math.round(weighted * 10) / 10;
  const nextStatus: RfpProposalDto['status'] =
    input.nextStatus ??
    (input.recommendation === 'shortlist'
      ? 'shortlisted'
      : input.recommendation === 'reject'
        ? 'rejected'
        : 'under_review');

  const pIdx = db.rfpProposals.findIndex((p) => p.id === proposalId);
  if (pIdx < 0) return null;
  const prev = db.rfpProposals[pIdx]!;
  const evaluation = {
    id: `eval_${Date.now()}`,
    rfpId,
    proposalId,
    evaluatorName: 'Vikramaditya Sen',
    criteriaScores: input.criteriaScores,
    totalScore,
    comments: input.comments,
    recommendation: input.recommendation,
    createdAt: new Date().toISOString(),
  };
  const updated: RfpProposalDto = {
    ...prev,
    weightedScore: totalScore,
    status: nextStatus,
    reviewerNotes: input.comments,
    evaluations: [evaluation, ...(prev.evaluations ?? [])],
  };
  db.rfpProposals[pIdx] = updated;
  appendAudit(
    db,
    'Vikramaditya Sen',
    'RFP_EVALUATE',
    proposalId,
    `${updated.companyName} -> ${totalScore}/100 (${nextStatus})`,
  );
  writeMockDb(db);
  return updated;
}

export function createRfpContractInDb(
  rfpId: string,
  input: {
    proposalId: string;
    contractValueMinor: number;
    recurringAnnualMinor: number;
    startDate: string;
    endDate: string;
    milestones?: { title: string; dueDate: string; status: 'pending' | 'done' }[];
  },
): RfpContractDto | null {
  const db = readMockDb();
  const proposal = db.rfpProposals.find((p) => p.id === input.proposalId && p.rfpId === rfpId);
  const rfp = db.rfps.find((r) => r.id === rfpId);
  if (!proposal || !rfp) return null;

  const contract: RfpContractDto = {
    id: `ctr_${Date.now()}`,
    rfpId,
    rfpTitle: rfp.title,
    proposalId: proposal.id,
    partnerCompany: proposal.companyName,
    contractValueMinor: Number(input.contractValueMinor),
    recurringAnnualMinor: Number(input.recurringAnnualMinor),
    startDate: input.startDate,
    endDate: input.endDate,
    status: 'active',
    milestones:
      input.milestones && input.milestones.length > 0
        ? input.milestones
        : [
            { title: 'Kickoff & Solution Blueprint', dueDate: input.startDate, status: 'done' },
            { title: 'Core Delivery & UAT', dueDate: input.endDate, status: 'pending' },
          ],
    signedAt: new Date().toISOString(),
  };
  db.rfpContracts.unshift(contract);
  db.rfpProposals = db.rfpProposals.map((p) =>
    p.id === proposal.id ? { ...p, status: 'approved' } : p,
  );
  const now = new Date().toISOString();
  db.rfps = db.rfps.map((r) =>
    r.id === rfpId
      ? {
          ...r,
          status: 'awarded',
          statusHistory: [
            ...(r.statusHistory ?? []),
            {
              status: 'awarded',
              actor: 'Vikramaditya Sen',
              note: `Indicative award to ${proposal.companyName} (subject to formal contract execution)`,
              timestamp: now,
            },
          ],
          updatedAt: now,
        }
      : r,
  );
  db.publicBundle = {
    ...db.publicBundle,
    publishedRfps: listPublicRfpsFromState(db),
  };
  appendAudit(db, 'Vikramaditya Sen', 'RFP_AWARD_CONTRACT', contract.id, `${proposal.companyName} awarded`);
  writeMockDb(db);
  return contract;
}

export function listRfpTemplatesInDb(): RfpTemplateDto[] {
  return readMockDb().rfpTemplates;
}

export function upsertRfpTemplateInDb(input: {
  id?: string;
  name: string;
  category: RfpCategory;
  rfpType: RfpType;
  defaultSchema?: RfpTemplateDto['defaultSchema'];
  defaultCriteria: RfpCriterionDto[];
  requiredDocuments: string[];
  approvalRequired?: boolean;
  defaultValidityDays?: number;
  active?: boolean;
}): RfpTemplateDto {
  validateEvaluationWeights(input.defaultCriteria);
  const db = readMockDb();
  if (input.id) {
    const idx = db.rfpTemplates.findIndex((t) => t.id === input.id);
    if (idx >= 0) {
      const updated: RfpTemplateDto = { ...db.rfpTemplates[idx]!, ...input };
      db.rfpTemplates[idx] = updated;
      appendAudit(db, 'Vikramaditya Sen', 'RFP_TEMPLATE_UPDATE', updated.id, updated.name);
      writeMockDb(db);
      return updated;
    }
  }
  const created: RfpTemplateDto = {
    id: `tpl_${Date.now()}`,
    name: input.name.trim(),
    category: input.category,
    rfpType: input.rfpType,
    defaultSchema: input.defaultSchema ?? { showLeaseFields: true, showSaleFields: false },
    defaultCriteria: input.defaultCriteria,
    requiredDocuments: input.requiredDocuments ?? [],
    approvalRequired: input.approvalRequired ?? true,
    defaultValidityDays: input.defaultValidityDays ?? 60,
    active: input.active ?? true,
  };
  db.rfpTemplates.unshift(created);
  appendAudit(db, 'Vikramaditya Sen', 'RFP_TEMPLATE_CREATE', created.id, created.name);
  writeMockDb(db);
  return created;
}

export function listPropertyRequirementsInDb(): PropertyRequirementDto[] {
  return readMockDb().propertyRequirements;
}

export function submitPropertyRequirementInDb(input: {
  customerName: string;
  companyName?: string;
  email: string;
  phone: string;
  customerType: PropertyRequirementDto['customerType'];
  requirementType: string;
  propertyType: string;
  transactionType: string;
  preferredLocation: string;
  areaSqFt?: number;
  budgetMinor?: number;
  currency?: string;
  details: string;
  attachments?: string[];
  consentAccepted: boolean;
}): PropertyRequirementDto {
  if (!input.consentAccepted) {
    throw new Error('Consent must be accepted before submitting a property requirement.');
  }
  const db = readMockDb();
  const now = new Date().toISOString();
  const referenceCode = `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const reqId = `req_${Date.now()}`;
  const leadId = `lead_req_${Date.now()}`;

  const contactId = `cnt_req_${Date.now()}`;
  db.contacts.unshift({
    id: contactId,
    name: input.customerName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    roles: ['buyer', 'investor'],
    city: input.preferredLocation || 'Dubai',
    country: 'UAE',
    isNri: false,
    organization: input.companyName?.trim(),
    linkedLeadsCount: 1,
    consentVersion: 'DPDP-v2.4',
    createdAt: now,
  });

  db.leads.unshift({
    id: leadId,
    contactId,
    name: input.companyName
      ? `${input.customerName.trim()} (${input.companyName.trim()})`
      : input.customerName.trim(),
    phone: input.phone.trim(),
    email: input.email.trim().toLowerCase(),
    stage: 'new',
    source: 'Website Requirement',
    campaign: 'Corporate / Buyer Requirement Intake',
    utmSource: 'propcrm_web',
    utmCampaign: 'submit_requirement',
    pipeline: input.transactionType.toLowerCase().includes('lease')
      ? 'commercial'
      : 'builder_sale',
    budgetMinor: input.budgetMinor ?? 0,
    currency: input.currency || 'AED',
    unitType: input.propertyType,
    buyingTimeline: 'Immediate',
    isNri: false,
    country: 'UAE',
    projectName: `${referenceCode} · ${input.transactionType.toUpperCase()}`,
    score: 'hot',
    scorePoints: 78,
    slaStatus: 'on_track',
    ownerId: 'usr_agent_01',
    ownerName: 'Ananya Sharma',
    tags: ['Requirement Intake', input.customerType],
    lastContactedAt: now,
    nextFollowUpAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    createdAt: now,
  });

  db.activities.unshift({
    id: `ACT-${Date.now()}`,
    leadId,
    leadName: input.customerName.trim(),
    type: 'system',
    title: `Property Requirement Submitted (${referenceCode})`,
    description: `${input.requirementType} (${input.transactionType}) in ${input.preferredLocation}. ${input.details}`,
    actor: 'Public Website Intake',
    timestamp: now.slice(0, 16).replace('T', ' '),
  });

  const created: PropertyRequirementDto = {
    id: reqId,
    referenceCode,
    customerName: input.customerName.trim(),
    companyName: input.companyName?.trim() || null,
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    customerType: input.customerType ?? 'corporate',
    requirementType: input.requirementType.trim(),
    propertyType: input.propertyType.trim(),
    transactionType: input.transactionType.trim(),
    preferredLocation: input.preferredLocation.trim(),
    areaSqFt: input.areaSqFt ?? null,
    budgetMinor: input.budgetMinor ?? null,
    currency: input.currency || 'AED',
    details: input.details.trim(),
    attachments: input.attachments ?? [],
    consentAccepted: input.consentAccepted,
    linkedLeadId: leadId,
    linkedRfpId: null,
    status: 'new',
    createdAt: now,
  };
  db.propertyRequirements.unshift(created);
  appendAudit(db, input.customerName, 'REQUIREMENT_SUBMIT', created.id, `${referenceCode} -> Lead ${leadId}`);
  writeMockDb(db);
  return created;
}

export function convertRequirementToRfpInDb(requirementId: string): RfpDto {
  const db = readMockDb();
  const idx = db.propertyRequirements.findIndex((r) => r.id === requirementId);
  if (idx < 0) throw new Error('Requirement not found.');
  const req = db.propertyRequirements[idx]!;
  if (req.linkedRfpId) {
    const existing = db.rfps.find((r) => r.id === req.linkedRfpId);
    if (existing) return existing;
  }
  const deadline = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString();
  const categoryMap: Record<string, RfpCategory> = {
    office: 'office_space',
    warehouse: 'warehouse',
    retail: 'retail',
    residential: 'developer_investment',
    commercial: 'commercial_leasing',
  };
  const cat = categoryMap[req.propertyType.toLowerCase()] ?? 'commercial_leasing';
  const rfp = createAdminRfpInDb({
    title: `${req.companyName || req.customerName} — ${req.requirementType} (${req.preferredLocation || 'Dubai'})`,
    rfpType: 'RFP',
    category: cat,
    issuingOrg: req.companyName || 'The Castle & Nest Properties LLC',
    contactName: req.customerName,
    contactEmail: req.email,
    contactPhone: req.phone,
    summary: `Converted from ${req.referenceCode}: ${req.details}`,
    businessObjective: 'Shortlist compliant options and commercial terms from qualified brokers/developers.',
    descriptionHtml: `<p>Converted from public client requirement <strong>${req.referenceCode}</strong>.</p><p>${req.details}</p>`,
    scopeItems: [
      `Location coverage: ${req.preferredLocation || 'Dubai'}`,
      req.areaSqFt ? `Target area: ~${req.areaSqFt.toLocaleString()} sq.ft` : 'Flexible area options',
      'Commercial proposal with transparent payment/lease schedule & RERA/Trakheesi documentation',
    ],
    eligibilityCriteria: [
      'RERA / DLD registered brokerage or authorised property owner/developer',
      'Verifiable title deed, NOC, or exclusive mandate readiness',
    ],
    evaluationCriteria: [
      { key: 'property_suitability', label: 'Property Suitability', weight: 30 },
      { key: 'location_match', label: 'Location & Access', weight: 25 },
      { key: 'commercial_terms', label: 'Commercial Terms', weight: 25 },
      { key: 'delivery_readiness', label: 'Handover / Availability', weight: 20 },
    ],
    propertyRequirements: {
      propertyType: req.propertyType,
      transactionType: req.transactionType,
      preferredCommunities: [req.preferredLocation].filter(Boolean),
      minAreaSqFt: req.areaSqFt ? Math.round(req.areaSqFt * 0.85) : undefined,
      maxAreaSqFt: req.areaSqFt ? Math.round(req.areaSqFt * 1.15) : undefined,
      specsNotes: req.details,
    },
    currency: req.currency,
    budgetCapMinor: req.budgetMinor ?? undefined,
    submissionDeadline: deadline,
  });

  const latestDb = readMockDb();
  const rIdx = latestDb.propertyRequirements.findIndex((r) => r.id === requirementId);
  if (rIdx >= 0) {
    latestDb.propertyRequirements[rIdx] = {
      ...latestDb.propertyRequirements[rIdx]!,
      status: 'converted_to_rfp',
      linkedRfpId: rfp.id,
    };
    appendAudit(latestDb, 'Vikramaditya Sen', 'REQUIREMENT_CONVERT_RFP', requirementId, `${req.referenceCode} -> ${rfp.code}`);
    writeMockDb(latestDb);
  }
  return rfp;
}

// ---------------------------------------------------------------------------
// AI PLATFORM & DISCOVERY
// ---------------------------------------------------------------------------

export function getAiCommandCenterInDb(): AiCommandCenterSummaryDto {
  const db = readMockDb();
  const activeAgents = db.aiAgents.filter((a) => a.enabled).length;
  const totalTokensUsed = db.aiUsage.reduce(
    (s, u) => s + u.promptTokens + u.completionTokens,
    0,
  );
  const estimatedCostUsd = Number(
    db.aiUsage.reduce((s, u) => s + u.estimatedCostUsd, 0).toFixed(4),
  );
  const monthlyBudgetUsd = db.aiAgents.reduce((s, a) => s + a.monthlyBudgetUsd, 0);
  const successCount = db.aiUsage.filter((u) => u.status === 'success').length;
  return {
    activeAgents,
    totalAgents: db.aiAgents.length,
    totalConversations: db.conversations.length,
    qualifiedLeads: db.leads.filter((l) => l.stage !== 'lost').length,
    automatedFollowUps: db.automations.reduce((s, a) => s + a.enrolledCount, 0),
    propertyMatchesCount: db.publicBundle.listings.length * 4,
    investorOpportunitiesCount: 4,
    pendingHumanApprovals: db.aiApprovals.filter((a) => a.status === 'pending').length,
    successRatePct: db.aiUsage.length ? Math.round((successCount / db.aiUsage.length) * 100) : 100,
    totalTokensUsed,
    estimatedCostUsd,
    monthlyBudgetUsd,
  };
}

export function updateAiAgentInDb(
  agentKey: string,
  input: Partial<AiAgentConfigDto> & { apiKey?: string; clearApiKey?: boolean; provider?: AiProviderKey },
): AiAgentConfigDto | null {
  const db = readMockDb();
  const idx = db.aiAgents.findIndex((a) => a.agentKey === agentKey);
  if (idx < 0) return null;
  const agent = db.aiAgents[idx]!;
  const maskedApiKey = input.clearApiKey
    ? null
    : input.apiKey?.trim()
      ? maskSecret(input.apiKey)
      : agent.maskedApiKey;
  const hasApiKey = input.clearApiKey
    ? false
    : input.apiKey?.trim()
      ? true
      : agent.hasApiKey;
  const updated: AiAgentConfigDto = {
    ...agent,
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.enabled !== undefined && { enabled: input.enabled }),
    ...(input.provider !== undefined && { provider: input.provider }),
    ...(input.modelName !== undefined && { modelName: input.modelName }),
    ...(input.systemPrompt !== undefined && { systemPrompt: input.systemPrompt }),
    ...(input.temperature !== undefined && { temperature: input.temperature }),
    ...(input.maxTokens !== undefined && { maxTokens: input.maxTokens }),
    ...(input.monthlyBudgetUsd !== undefined && { monthlyBudgetUsd: input.monthlyBudgetUsd }),
    ...(input.requireHumanApproval !== undefined && {
      requireHumanApproval: input.requireHumanApproval,
    }),
    hasApiKey,
    maskedApiKey,
    updatedAt: new Date().toISOString(),
  };
  db.aiAgents[idx] = updated;
  appendAudit(db, 'Vikramaditya Sen', 'AI_CONFIG_UPDATE', agentKey, `${updated.provider}:${updated.modelName}`);
  writeMockDb(db);
  return updated;
}

export function createAiKnowledgeInDb(input: {
  agentKey: AiAgentKey;
  title: string;
  sourceType: AiKnowledgeSourceDto['sourceType'];
  contentExcerpt: string;
  sourceUrl?: string;
}): AiKnowledgeSourceDto {
  const db = readMockDb();
  const created: AiKnowledgeSourceDto = {
    id: `aik_${Date.now()}`,
    agentKey: input.agentKey,
    title: input.title.trim(),
    sourceType: input.sourceType,
    contentExcerpt: input.contentExcerpt.trim(),
    sourceUrl: input.sourceUrl?.trim() || null,
    active: true,
    lastIndexedAt: new Date().toISOString(),
  };
  db.aiKnowledge.unshift(created);
  appendAudit(db, 'Vikramaditya Sen', 'AI_KNOWLEDGE_ADD', created.id, created.title);
  writeMockDb(db);
  return created;
}

export function reviewAiApprovalInDb(
  id: string,
  decision: 'approved' | 'rejected',
  reviewedNote?: string,
): AiEvaluationApprovalDto | null {
  const db = readMockDb();
  const idx = db.aiApprovals.findIndex((item) => item.id === id);
  if (idx < 0) return null;
  const updated: AiEvaluationApprovalDto = {
    ...db.aiApprovals[idx]!,
    status: decision,
    reviewedBy: 'Vikramaditya Sen',
    reviewedNote: reviewedNote || null,
  };
  db.aiApprovals[idx] = updated;
  appendAudit(db, 'Vikramaditya Sen', `AI_APPROVAL_${decision.toUpperCase()}`, id, updated.title);
  writeMockDb(db);
  return updated;
}

export function getAiLeadScoringInDb(): AiLeadScoreInsightDto[] {
  const db = readMockDb();
  return db.leads.map((lead) => {
    const cleanDigits = lead.phone.replace(/\D/g, '').slice(-9);
    const duplicates = db.leads
      .filter((other) => other.id !== lead.id && other.phone.replace(/\D/g, '').slice(-9) === cleanDigits)
      .map((other) => ({ id: other.id, name: other.name, reason: 'Matching phone digits' }));
    const isInvestor =
      lead.budgetMinor >= 500000000 || /invest|yield|portfolio/i.test(lead.tags.join(' '));
    const intentClassification: AiLeadScoreInsightDto['intentClassification'] = isInvestor
      ? 'yield_investor'
      : lead.scorePoints >= 75
        ? 'high_intent_end_user'
        : lead.pipeline === 'rental'
          ? 'relocation_corporate'
          : 'early_browser';
    const stageWeight =
      lead.stage === 'negotiation'
        ? 85
        : lead.stage === 'site_visit'
          ? 70
          : lead.stage === 'qualified'
            ? 56
            : lead.stage === 'booked'
              ? 96
              : lead.stage === 'lost'
                ? 4
                : 32;
    const conversionProbabilityPct = Math.min(98, Math.round(stageWeight * 0.6 + lead.scorePoints * 0.4));
    return {
      leadId: lead.id,
      leadName: lead.name,
      source: lead.source,
      stage: lead.stage,
      scorePoints: lead.scorePoints,
      intentClassification,
      conversionProbabilityPct,
      recommendedAction:
        duplicates.length > 0
          ? 'Merge duplicate contact before next outreach'
          : conversionProbabilityPct >= 70
            ? 'Send 360° tour link + propose viewing slot within 4h'
            : 'Run AI preference match & automated drip follow-up',
      suggestedAssignee: lead.ownerName,
      duplicateCandidates: duplicates,
    };
  });
}

export function discoverPublicPropertiesInDb(input: {
  query: string;
  city?: string;
  transaction?: string;
  maxPriceMajor?: number;
  bedrooms?: number;
}): {
  interpretedFilters: {
    city?: string;
    transaction?: string;
    bedrooms?: number;
    maxPriceMajor?: number;
  };
  summary: string;
  matches: {
    id: string;
    slug: string;
    title: string;
    city: string;
    locality: string;
    transaction: string;
    bedrooms: number;
    areaSqFt: number;
    priceMinor: number;
    currency: string;
    heroImageUrl: string;
    has360: boolean;
    has3d: boolean;
    matchScore: number;
    reasons: string[];
  }[];
} {
  const db = readMockDb();
  const q = input.query.toLowerCase();
  const wantRent = /\b(rent|lease|monthly|yearly)\b/.test(q) || input.transaction === 'Rent';
  const wantBuy = /\b(buy|sale|purchase|invest)\b/.test(q) || input.transaction === 'Buy';
  const tx = wantRent && !wantBuy ? 'Rent' : wantBuy ? 'Buy' : undefined;

  const bedMatch = q.match(/\b(\d+)\s*(?:br|bhk|bed(?:room)?s?)\b/);
  const beds = input.bedrooms ?? (bedMatch ? Number(bedMatch[1]) : undefined);

  const budgetMatch = q.match(/(?:under|below|max|up to)\s*(?:aed|inr|rs|₹)?\s*(\d+(?:\.\d+)?)\s*(m|million|cr|crore|k)?/i);
  let maxMajor = input.maxPriceMajor;
  if (!maxMajor && budgetMatch) {
    const val = Number(budgetMatch[1]);
    const unit = (budgetMatch[2] || '').toLowerCase();
    maxMajor =
      unit === 'cr' || unit === 'crore'
        ? val * 10_000_000
        : unit === 'm' || unit === 'million'
          ? val * 1_000_000
          : unit === 'k'
            ? val * 1_000
            : val;
  }

  const localities = [
    'Dubai Marina',
    'Downtown Dubai',
    'Palm Jumeirah',
    'Dubai Hills',
    'Business Bay',
    'Worli',
    'Indiranagar',
    'Whitefield',
    'Dubai',
    'Mumbai',
    'Bengaluru',
  ];
  const matchedLoc = input.city || localities.find((loc) => q.includes(loc.toLowerCase()));

  const ranked = db.publicBundle.listings
    .filter((l: PublicListingDto) => l.status === 'available')
    .map((item) => {
      let score = 55;
      const reasons: string[] = [];
      const priceMajor = item.priceMinor / 100;
      if (!tx || item.transaction.toLowerCase() === tx.toLowerCase()) {
        score += 12;
        reasons.push(`Matches ${item.transaction} intent`);
      } else {
        score -= 20;
      }
      if (matchedLoc) {
        const hay = `${item.city} ${item.locality} ${item.title}`.toLowerCase();
        if (hay.includes(matchedLoc.toLowerCase())) {
          score += 22;
          reasons.push(`Located in ${item.locality}, ${item.city}`);
        }
      }
      if (beds !== undefined && item.bedrooms === beds) {
        score += 15;
        reasons.push(`${item.bedrooms} bedroom layout match`);
      }
      if (maxMajor !== undefined && priceMajor <= maxMajor) {
        score += 14;
        reasons.push(`Within requested ceiling (${item.currency || 'AED'} ${maxMajor.toLocaleString()})`);
      } else if (maxMajor !== undefined) {
        score -= 18;
      }
      if (reasons.length === 0) {
        reasons.push(`Verified ${item.variantLabel} in ${item.city}`);
      }
      const media = db.propertyMedia.filter((m) => m.propertyId === item.id && m.published);
      return {
        id: item.id,
        slug: item.slug,
        title: item.title,
        city: item.city,
        locality: item.locality,
        transaction: item.transaction,
        bedrooms: item.bedrooms,
        areaSqFt: item.areaSqFt,
        priceMinor: item.priceMinor,
        currency: item.currency || 'AED',
        heroImageUrl: item.heroImageUrl,
        has360: media.some((m) => m.kind === 'panorama_360') || Boolean(item.mediaAssets?.some((m) => m.kind === 'panorama_360')),
        has3d: media.some((m) => m.kind === 'model_3d') || Boolean(item.mediaAssets?.some((m) => m.kind === 'model_3d')),
        matchScore: Math.max(20, Math.min(99, score)),
        reasons,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  return {
    interpretedFilters: {
      ...(matchedLoc ? { city: matchedLoc } : {}),
      ...(tx ? { transaction: tx } : {}),
      ...(beds !== undefined ? { bedrooms: beds } : {}),
      ...(maxMajor !== undefined ? { maxPriceMajor: maxMajor } : {}),
    },
    summary: `Found ${ranked.length} verified active residences matching your criteria across our central inventory.`,
    matches: ranked,
  };
}

// ---------------------------------------------------------------------------
// PROPERTY MEDIA, PRICE HISTORY & BULK IMPORT
// ---------------------------------------------------------------------------

export function getPropertyMediaInDb(propertyId: string): PropertyMediaAssetDto[] {
  const db = readMockDb();
  return db.propertyMedia.filter((m) => m.propertyId === propertyId);
}

export function upsertPropertyMediaInDb(
  propertyId: string,
  input: Omit<PropertyMediaAssetDto, 'id' | 'propertyId' | 'createdAt'>,
): PropertyMediaAssetDto {
  const db = readMockDb();
  const created: PropertyMediaAssetDto = {
    ...input,
    id: `pma_${Date.now()}`,
    propertyId,
    createdAt: new Date().toISOString(),
  };
  db.propertyMedia.push(created);
  appendAudit(db, 'Vikramaditya Sen', 'PROPERTY_MEDIA_ADD', propertyId, `${created.kind}: ${created.title}`);
  writeMockDb(db);
  return created;
}

export function deletePropertyMediaInDb(mediaId: string): boolean {
  const db = readMockDb();
  const prevLen = db.propertyMedia.length;
  db.propertyMedia = db.propertyMedia.filter((m) => m.id !== mediaId);
  if (db.propertyMedia.length !== prevLen) {
    appendAudit(db, 'Vikramaditya Sen', 'PROPERTY_MEDIA_REMOVE', mediaId, 'Removed media asset');
    writeMockDb(db);
    return true;
  }
  return false;
}

export function getPropertyPriceHistoryInDb(propertyId: string): PropertyPriceHistoryDto[] {
  const db = readMockDb();
  return db.propertyPriceHistory.filter((h) => h.propertyId === propertyId);
}

export function recordPropertyPriceChangeInDb(
  propertyId: string,
  input: { newPriceMinor: number; newStatus?: string; reason?: string },
): PropertyPriceHistoryDto | null {
  const db = readMockDb();
  const listing = db.listings.find((l) => l.id === propertyId);
  if (!listing) return null;
  const entry: PropertyPriceHistoryDto = {
    id: `pph_${Date.now()}`,
    propertyId,
    previousPriceMinor: listing.priceMinor,
    newPriceMinor: input.newPriceMinor,
    previousStatus: listing.publishStatus,
    newStatus: input.newStatus || listing.publishStatus,
    changedBy: 'Vikramaditya Sen',
    reason: input.reason || 'Manual price / availability update',
    createdAt: new Date().toISOString(),
  };
  db.propertyPriceHistory.unshift(entry);
  db.listings = db.listings.map((l) =>
    l.id === propertyId ? { ...l, priceMinor: input.newPriceMinor } : l,
  );
  appendAudit(db, 'Vikramaditya Sen', 'PROPERTY_PRICE_HISTORY', propertyId, entry.reason || 'Price updated');
  writeMockDb(db);
  return entry;
}

export function bulkImportPropertiesInDb(
  rows: Array<{
    title: string;
    city: string;
    locality: string;
    transaction?: 'Sale' | 'Rent' | 'Lease';
    variant?: PropertyListingRecord['type'];
    areaSqFt: number;
    priceMajor: number;
    currency?: string;
    reraNumber?: string;
  }>,
): { imported: number; items: PropertyListingRecord[] } {
  const db = readMockDb();
  const created: PropertyListingRecord[] = rows.map((row, idx) => ({
    id: `LST-IMP-${Date.now()}-${idx}`,
    title: row.title,
    type: row.variant || 'resale',
    transaction: row.transaction || 'Sale',
    city: row.city,
    locality: row.locality,
    configuration: `${row.areaSqFt} sq.ft.`,
    areaSqFt: Number(row.areaSqFt) || 1200,
    priceMinor: Math.round((Number(row.priceMajor) || 1000000) * 100),
    currency: row.currency || 'AED',
    marketSource: 'provider',
    mandateStatus: 'active',
    verified: true,
    reraNumber: row.reraNumber,
    publishStatus: 'draft',
    ownerName: 'CSV Bulk Import Desk',
    lastCheckedAt: new Date().toISOString().slice(0, 10),
  }));
  db.listings = [...created, ...db.listings];
  appendAudit(db, 'Vikramaditya Sen', 'PROPERTY_BULK_IMPORT', 'inventory', `Imported ${created.length} listings`);
  writeMockDb(db);
  return { imported: created.length, items: created };
}
