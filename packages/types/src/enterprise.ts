export type PropertyMediaKind =
  | 'image'
  | 'panorama_360'
  | 'model_3d'
  | 'floorplan_2d'
  | 'floorplan_3d'
  | 'video'
  | 'virtual_tour_url';

export interface PropertyMediaHotspotDto {
  id: string;
  label: string;
  description?: string;
  targetScene?: string;
  yaw?: number;
  pitch?: number;
  x?: number;
  y?: number;
  z?: number;
}

export interface FloorPlanRoomSpecDto {
  id: string;
  name: string;
  dimensions: string;
  areaSqFt: number;
  floorLabel?: string;
  status?: 'available' | 'held' | 'sold';
}

export interface PropertyMediaAssetDto {
  id: string;
  propertyId: string;
  kind: PropertyMediaKind;
  title: string;
  url: string;
  thumbnailUrl?: string | null;
  sceneGroup?: string | null;
  floorLabel?: string | null;
  hotspots: PropertyMediaHotspotDto[];
  roomSpecs: FloorPlanRoomSpecDto[];
  displayOrder: number;
  published: boolean;
  createdAt?: string;
}

export interface PropertyPriceHistoryDto {
  id: string;
  propertyId: string;
  previousPriceMinor?: number | null;
  newPriceMinor: number;
  previousStatus?: string | null;
  newStatus: string;
  changedBy: string;
  reason?: string | null;
  createdAt: string;
}

export type RfpType = 'RFI' | 'RFP' | 'RFQ';

export type RfpCategory =
  | 'commercial_leasing'
  | 'office_space'
  | 'warehouse'
  | 'retail'
  | 'portfolio_marketing'
  | 'property_management'
  | 'developer_investment'
  | 'construction_interior'
  | 'platform_technology';

export type RfpStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'invitation_sent'
  | 'open'
  | 'evaluation'
  | 'under_evaluation'
  | 'shortlisted'
  | 'awarded'
  | 'rejected'
  | 'cancelled'
  | 'expired'
  | 'closed';

export type RfpProposalStatus =
  | 'draft'
  | 'submitted'
  | 'received'
  | 'under_review'
  | 'clarification_required'
  | 'revised'
  | 'shortlisted'
  | 'approved'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export interface RfpCriterionDto {
  key: string;
  label: string;
  weight: number;
  description?: string;
}

export interface RfpPropertyRequirementsDto {
  propertyType?: string;
  transactionType?: 'Sale' | 'Lease' | 'Rent' | 'Investment' | 'Property Management' | string;
  preferredCommunities?: string[];
  minAreaSqFt?: number;
  maxAreaSqFt?: number;
  requiredUnits?: number;
  leaseDurationMonths?: number;
  serviceChargePolicy?: string;
  fitOutAllowance?: string;
  depositTerms?: string;
  lockInMonths?: number;
  paymentPlanTerms?: string;
  handoverTimeline?: string;
  amenities?: string[];
  parkingCount?: number;
  specsNotes?: string;
}

export interface RfpCommercialRequirementsDto {
  pricingFormat?: string;
  commissionTerms?: string;
  depositRequirements?: string;
  paymentTerms?: string;
  serviceCharges?: string;
  contractDurationMonths?: number;
  conditions?: string;
}

export interface RfpDocumentDto {
  id: string;
  name: string;
  category: string;
  url: string;
  visibility: 'public' | 'invited' | 'internal';
}

export interface RfpStatusHistoryEntryDto {
  status: string;
  actor: string;
  note?: string;
  timestamp: string;
}

export interface RfpQuestionDto {
  id: string;
  rfpId: string;
  askedByName: string;
  askedByCompany: string;
  askedByEmail: string;
  question: string;
  answer?: string | null;
  answeredBy?: string | null;
  isPublicToAll: boolean;
  status: 'open' | 'answered';
  createdAt: string;
  answeredAt?: string | null;
}

export interface RfpInvitationDto {
  id: string;
  rfpId: string;
  partnerId?: string | null;
  companyName: string;
  email: string;
  status: 'invited' | 'viewed' | 'accepted' | 'declined';
  invitedBy: string;
  invitedAt: string;
}

export interface RfpDto {
  id: string;
  slug: string;
  code: string;
  rfpType: RfpType;
  category: RfpCategory;
  title: string;
  issuingOrg: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  summary: string;
  businessObjective: string;
  descriptionHtml: string;
  scopeItems: string[];
  eligibilityCriteria: string[];
  evaluationCriteria: RfpCriterionDto[];
  propertyRequirements: RfpPropertyRequirementsDto;
  commercialRequirements: RfpCommercialRequirementsDto;
  documents: RfpDocumentDto[];
  statusHistory: RfpStatusHistoryEntryDto[];
  status: RfpStatus;
  isPublicVisible: boolean;
  approvalRequired: boolean;
  templateId?: string | null;
  currency: string;
  budgetCapMinor?: number | null;
  questionDeadline?: string | null;
  submissionDeadline: string;
  evaluationStartDate?: string | null;
  expectedDecisionDate?: string | null;
  validityDays: number;
  approvalNote?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  publishedAt?: string | null;
  closedAt?: string | null;
  proposalsCount?: number;
  questionsCount?: number;
  invitationsCount?: number;
  publicQuestions?: RfpQuestionDto[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface RfpDetailDto extends RfpDto {
  questions: RfpQuestionDto[];
  invitations: RfpInvitationDto[];
}

export interface RfpEvaluationDto {
  id: string;
  rfpId: string;
  proposalId: string;
  evaluatorName: string;
  criteriaScores: Record<string, number>;
  totalScore: number;
  comments: string;
  recommendation: 'shortlist' | 'hold' | 'reject';
  createdAt: string;
}

export interface RfpProposalOptionDto {
  id: string;
  propertyListingId?: string | null;
  projectId?: string | null;
  title: string;
  location: string;
  areaSqFt: number;
  availabilityDate: string;
  proposedPriceMinor: number;
  proposedRentMinor: number;
  depositTerms: string;
  commissionPct: number;
  leaseOrHandoverTerms: string;
}

export interface RfpProposalRevisionDto {
  id: string;
  proposalId: string;
  version: number;
  changeNote: string;
  createdBy: string;
  createdAt: string;
}

export interface RfpProposalDto {
  id: string;
  rfpId: string;
  rfpTitle?: string;
  trackingCode: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  websiteUrl?: string | null;
  licenseNumber?: string | null;
  experienceYears: number;
  companyProfile: string;
  executiveSummary: string;
  technicalProposalNotes: string;
  commercialProposalNotes: string;
  proposedOptions: RfpProposalOptionDto[];
  implementationBudgetMinor: number;
  recurringCostMinor: number;
  deliveryTimelineWeeks: number;
  capabilities: string[];
  documentUrls: string[];
  status: RfpProposalStatus;
  weightedScore: number;
  reviewerNotes: string;
  submittedByUserId?: string | null;
  revisionNumber: number;
  lastModifiedBy?: string | null;
  submittedAt: string;
  updatedAt?: string;
  evaluations?: RfpEvaluationDto[];
  revisions?: RfpProposalRevisionDto[];
}

export interface RfpTemplateDto {
  id: string;
  name: string;
  rfpType: RfpType;
  category: RfpCategory;
  defaultSchema: {
    showLeaseFields?: boolean;
    showSaleFields?: boolean;
    showManagementFields?: boolean;
    requiredFields?: string[];
  };
  defaultCriteria: RfpCriterionDto[];
  requiredDocuments: string[];
  approvalRequired: boolean;
  defaultValidityDays: number;
  active: boolean;
}

export interface PropertyRequirementDto {
  id: string;
  referenceCode: string;
  customerName: string;
  companyName?: string | null;
  email: string;
  phone: string;
  customerType: 'individual' | 'corporate' | 'developer' | 'investor' | 'owner' | 'broker';
  requirementType: string;
  propertyType: string;
  transactionType: string;
  preferredLocation: string;
  areaSqFt?: number | null;
  budgetMinor?: number | null;
  currency: string;
  details: string;
  attachments: string[];
  consentAccepted: boolean;
  linkedLeadId?: string | null;
  linkedRfpId?: string | null;
  status: 'new' | 'qualified' | 'converted_to_rfp' | 'closed';
  createdAt: string;
}

export interface RfpContractDto {
  id: string;
  rfpId: string;
  rfpTitle?: string;
  proposalId: string;
  partnerCompany: string;
  contractValueMinor: number;
  recurringAnnualMinor: number;
  startDate: string;
  endDate: string;
  status: 'draft' | 'active' | 'completed' | 'terminated';
  milestones: { title: string; dueDate: string; status: 'pending' | 'done' }[];
  signedAt?: string | null;
}

export type AiAgentKey =
  | 'buyer_acquisition'
  | 'investor_intelligence'
  | 'property_discovery'
  | 'lead_scoring'
  | 'conversation_copilot';

export type AiProviderKey = 'openai' | 'anthropic' | 'google_gemini' | 'azure_openai' | 'local_heuristic';

export interface AiAgentConfigDto {
  id: string;
  agentKey: AiAgentKey;
  name: string;
  description: string;
  enabled: boolean;
  provider: AiProviderKey;
  modelName: string;
  hasApiKey: boolean;
  maskedApiKey?: string | null;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  monthlyBudgetUsd: number;
  requireHumanApproval: boolean;
  routingRule: Record<string, unknown>;
  allowedPermissions: string[];
  updatedAt: string;
}

export interface AiKnowledgeSourceDto {
  id: string;
  agentKey: AiAgentKey;
  title: string;
  sourceType: 'inventory_catalog' | 'market_guide' | 'policy_doc' | 'url_feed' | 'faq';
  contentExcerpt: string;
  sourceUrl?: string | null;
  active: boolean;
  lastIndexedAt?: string | null;
}

export interface AiUsageLogDto {
  id: string;
  agentKey: AiAgentKey;
  channel: 'crm' | 'web' | 'whatsapp' | 'email';
  provider: string;
  modelName: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status: 'success' | 'fallback' | 'failed' | 'blocked';
  summary: string;
  actor: string;
  createdAt: string;
}

export interface AiEvaluationApprovalDto {
  id: string;
  agentKey: AiAgentKey;
  targetType: 'buyer_reply' | 'investor_brief' | 'lead_reassignment' | 'property_publish';
  targetId: string;
  title: string;
  proposedPayload: Record<string, unknown>;
  confidenceScore: number;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string | null;
  reviewedNote?: string | null;
  createdAt: string;
}

export interface AiCommandCenterSummaryDto {
  activeAgents: number;
  totalAgents: number;
  totalConversations: number;
  qualifiedLeads: number;
  automatedFollowUps: number;
  propertyMatchesCount: number;
  investorOpportunitiesCount: number;
  pendingHumanApprovals: number;
  successRatePct: number;
  totalTokensUsed: number;
  estimatedCostUsd: number;
  monthlyBudgetUsd: number;
}

export interface AiLeadScoreInsightDto {
  leadId: string;
  leadName: string;
  source: string;
  stage: string;
  scorePoints: number;
  intentClassification: 'high_intent_end_user' | 'yield_investor' | 'relocation_corporate' | 'early_browser';
  conversionProbabilityPct: number;
  recommendedAction: string;
  suggestedAssignee: string;
  duplicateCandidates: { id: string; name: string; reason: string }[];
}

export interface MarketConfigDto {
  countryCode: string;
  marketName: string;
  currency: string;
  locale: string;
  complianceStandard: string;
  supportedLanguages: string[];
  popularLocalities: string[];
}

export type StorageProviderType = 'aws_s3' | 'minio' | 'r2' | 'spaces' | 'local';

export interface StorageSettingsDto {
  provider: StorageProviderType;
  enabled: boolean;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  hasSecretKey: boolean;
  maskedSecretKey?: string;
  publicBaseUrl: string;
  maxUploadMb: number;
  forcePathStyle: boolean;
  updatedAt?: string;
}

export interface UpdateStorageSettingsInput {
  provider: StorageProviderType;
  enabled: boolean;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey?: string;
  publicBaseUrl: string;
  maxUploadMb: number;
  forcePathStyle: boolean;
}

export interface PresignMediaUploadInput {
  filename: string;
  contentType: string;
  sizeBytes: number;
  kind: PropertyMediaKind;
  propertyId?: string;
}

export interface PresignMediaUploadResult {
  method: 'PUT' | 'LOCAL';
  uploadUrl: string;
  publicUrl: string;
  objectKey: string;
  provider: StorageProviderType;
  expiresInSeconds: number;
  headers: Record<string, string>;
}

export interface StorageTestResult {
  ok: boolean;
  provider: StorageProviderType;
  message: string;
  latencyMs: number;
}
