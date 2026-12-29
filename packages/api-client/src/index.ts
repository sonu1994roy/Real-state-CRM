import { z } from 'zod';
import { createMockUaeRoutes, uaeRoutes } from './uae';
import type {
  AiAgentConfigDto,
  AiAgentKey,
  AiCommandCenterSummaryDto,
  AiEvaluationApprovalDto,
  AiKnowledgeSourceDto,
  AiLeadScoreInsightDto,
  AiProviderKey,
  AiUsageLogDto,
  DashboardPersona,
  DashboardSummary,
  HealthResponse,
  InventoryStatus,
  OwnerPropertySubmissionDto,
  PresignMediaUploadInput,
  PresignMediaUploadResult,
  PropertyMediaAssetDto,
  PropertyMediaKind,
  PropertyPriceHistoryDto,
  PropertyRequirementDto,
  PublicAgentDto,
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
  PublicSiteHealth,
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
  RfpProposalStatus,
  RfpQuestionDto,
  RfpStatus,
  RfpTemplateDto,
  RfpType,
  SessionContext,
  StorageSettingsDto,
  StorageTestResult,
  UpdateStorageSettingsInput,
} from '@propcrm/types';
import {
  buildMockSessionContext,
  DEMO_DASHBOARDS,
  DEMO_TENANTS,
  DEMO_USERS,
  type DemoTenantKey,
} from './mockFixtures';
import {
  answerRfpQuestionInDb,
  askPublicRfpQuestionInDb,
  bulkImportPropertiesInDb,
  convertRequirementToRfpInDb,
  createAdminRfpInDb,
  createAiKnowledgeInDb,
  createRfpContractInDb,
  deletePropertyMediaInDb,
  discoverPublicPropertiesInDb,
  evaluateRfpProposalInDb,
  getAiCommandCenterInDb,
  getAiLeadScoringInDb,
  getPropertyMediaInDb,
  getPropertyPriceHistoryInDb,
  getPublicRfpBySlugInDb,
  getRfpDetailInDb,
  inviteRfpVendorsInDb,
  listPropertyRequirementsInDb,
  listProposalsInDb,
  listPublicRfpsInDb,
  listRfpTemplatesInDb,
  recordPropertyPriceChangeInDb,
  reviewAiApprovalInDb,
  setRfpPublishedInDb,
  submitOrRevisePartnerProposalInDb,
  submitPropertyRequirementInDb,
  submitPublicRfpProposalInDb,
  trackPublicRfpProposalInDb,
  transitionRfpStatusInDb,
  updateAdminRfpInDb,
  updateAiAgentInDb,
  updateProposalStatusInDb,
  upsertPropertyMediaInDb,
  upsertRfpTemplateInDb,
} from './enterpriseMockHelpers';
import {
  appendAudit,
  getLocationSuggestionsInDb,
  readMockDb,
  recordBrokerApplicationInDb,
  recordPostPropertyInDb,
  recordPublicEnquiryInDb,
  resetMockDb,
  reviewOwnerSubmissionInDb,
  searchPublicListingsInDb,
  sendOwnerSubmissionOtpInDb,
  trackOwnerSubmissionInDb,
  writeMockDb,
  type MockCallLogRecord,
} from './mockStore';
import type {
  CrmActivityRecord,
  CrmContactRecord,
  CrmConversationRecord,
  CrmLeadRecord,
  CrmSiteVisitRecord,
  CrmTaskRecord,
  CrmUserRecord,
} from './data/crmData';
import type {
  BookingRecord,
  CollectionRecord,
  CostSheetRecord,
  HandoverRecord,
  MandateRecord,
  OwnerRecord,
  ProjectRecord,
  PropertyListingRecord,
  RefundRecord,
  SupportTicketRecord,
  UnitRecord,
  VerificationRecord,
  RentalLeaseRecord,
  RentInvoiceRecord,
  PaymentTransactionRecord,
  PaymentPurpose,
  RentInvoiceStatus,
} from './data/propertiesSalesData';
import type {
  AuditLogRecord,
  AutomationSequenceRecord,
  BlogFaqRecord,
  CampaignRecord,
  CommissionRecord,
  ComplianceItemRecord,
  FormSubmissionRecord,
  IntegrationRecord,
  MediaAssetRecord,
  MessageTemplateRecord,
  PartnerLeadRecord,
  PartnerRecord,
  PayoutRecord,
  RoleMatrixRow,
  SeoRedirectRecord,
  SourceRecord,
  WebsiteMenuRecord,
  WebsitePageRecord,
} from './data/partnersMarketingCmsData';

export { DEMO_DASHBOARDS, DEMO_TENANTS, DEMO_USERS, type DemoTenantKey };
export * from './data/crmData';
export * from './data/propertiesSalesData';
export * from './data/partnersMarketingCmsData';
export * from './data/publicPortalData';
export * from './data/enterpriseData';
export type { MockCallLogRecord };

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;
  readonly errors?: string[];

  constructor(
    status: number,
    code: string,
    message: string,
    options?: { retryAfterSeconds?: number; errors?: string[] },
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.errors = options?.errors;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  useMock: boolean;
  getToken?: () => string | null;
  getRefreshToken?: () => string | null;
  onTokensUpdated?: (tokens: { accessToken: string; refreshToken: string }) => void;
  onAuthFailure?: (reason: { code: string; message: string; status: number }) => void;
  mockDelayMs?: number;
  demoTenant?: DemoTenantKey;
  demoPersona?: DashboardPersona;
}

export interface ApiClient {
  uae?: ReturnType<typeof uaeRoutes>;
  getHealth(): Promise<HealthResponse>;
  getSessionContext(overrides?: {
    tenantKey?: DemoTenantKey;
    persona?: DashboardPersona;
  }): Promise<SessionContext>;
  getDashboardSummary(persona?: DashboardPersona): Promise<DashboardSummary>;
  getPublicSiteStatus(): Promise<PublicSiteHealth>;
  getPublicPortalContent(): Promise<PublicPortalBundleDto>;
  getPublicListings(): Promise<PublicListingDto[]>;
  searchPublicListings(query?: PublicListingSearchQueryDto): Promise<PublicListingSearchResultDto>;
  getLocationSuggestions(q: string): Promise<PublicLocationSuggestionDto[]>;
  getPublicListingById(idOrSlug: string): Promise<PublicListingDto | null>;
  getPublicProjects(): Promise<PublicProjectDto[]>;
  getPublicProjectBySlug(slug: string): Promise<PublicProjectDto | null>;
  getPublicAgents(): Promise<PublicAgentDto[]>;
  getPublicAgentBySlug(slug: string): Promise<PublicAgentDto | null>;
  getPublicBlogPosts(): Promise<PublicBlogPostDto[]>;
  getPublicBlogPostBySlug(slug: string): Promise<PublicBlogPostDto | null>;
  getPublicLegalPage(slug: PublicLegalPageDto['slug']): Promise<PublicLegalPageDto | null>;
  getPublicPreviewByToken(token: string): Promise<{
    pageTitle: string;
    slug: string;
    status: string;
    sections: { id: string; type: string; heading: string; summary: string }[];
    issuedAt: string;
  } | null>;
  submitPublicEnquiry(payload: PublicEnquiryPayloadDto): Promise<PublicEnquiryReceiptDto>;
  sendOwnerSubmissionOtp(phone: string): Promise<{ sent: boolean; maskedPhone: string; demoOtpHint: string }>;
  submitPostProperty(payload: PublicPostPropertyPayloadDto): Promise<{
    submissionId: string;
    trackingCode: string;
    listingId: string;
    referenceId: string;
    message: string;
  }>;
  trackOwnerSubmission(trackingCode: string, phone?: string): Promise<OwnerPropertySubmissionDto | null>;
  getOwnerSubmissions(): Promise<OwnerPropertySubmissionDto[]>;
  reviewOwnerSubmission(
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
    details?: {
      inspector?: string;
      reviewNotes?: string;
      reason?: string;
      validityDays?: number;
    },
  ): Promise<OwnerPropertySubmissionDto | null>;
  submitBrokerApplication(payload: PublicBrokerApplicationPayloadDto): Promise<{
    partnerId: string;
    referenceId: string;
    message: string;
  }>;
  getCustomerAccount(): Promise<PublicCustomerAccountDto>;
  loginCustomerOtp(phone: string, otp: string, name?: string): Promise<PublicCustomerAccountDto>;
  logoutCustomer(): Promise<PublicCustomerAccountDto>;
  toggleCustomerShortlist(propertyId: string): Promise<string[]>;
  addCustomerSavedSearch(input: {
    label: string;
    city: string;
    transaction: 'Buy' | 'Rent';
    maxBudgetMinor: number;
    frequency: 'Daily' | 'Weekly';
  }): Promise<PublicCustomerAccountDto>;
  removeCustomerSavedSearch(id: string): Promise<PublicCustomerAccountDto>;
  updateCustomerVisitStatus(
    visitId: string,
    status: 'Confirmed' | 'Rescheduled' | 'Cancelled',
    nextDate?: string,
  ): Promise<PublicCustomerAccountDto>;
  updateCustomerConsent(input: {
    name: string;
    email: string;
    preferredCity: string;
    consentMarketing: boolean;
    consentWhatsApp: boolean;
  }): Promise<PublicCustomerAccountDto>;

  // CRM Core
  getLeads(): Promise<CrmLeadRecord[]>;
  createLead(input: Partial<CrmLeadRecord> & { name: string; phone: string }): Promise<CrmLeadRecord>;
  updateLead(id: string, patch: Partial<CrmLeadRecord>): Promise<CrmLeadRecord | null>;
  deleteLead(id: string): Promise<boolean>;
  bulkUpdateLeads(ids: string[], patch: Partial<CrmLeadRecord>): Promise<CrmLeadRecord[]>;
  mergeDuplicateLeads(primaryId: string, duplicateId: string): Promise<CrmLeadRecord | null>;
  addLeadNote(leadId: string, title: string, description: string, actor?: string): Promise<CrmActivityRecord>;

  getContacts(): Promise<CrmContactRecord[]>;
  createContact(input: Omit<CrmContactRecord, 'id' | 'linkedLeadsCount' | 'createdAt'>): Promise<CrmContactRecord>;
  updateContact(id: string, patch: Partial<CrmContactRecord>): Promise<CrmContactRecord | null>;
  archiveContact(id: string): Promise<boolean>;

  getActivities(): Promise<CrmActivityRecord[]>;
  getTasks(): Promise<CrmTaskRecord[]>;
  createTask(input: Omit<CrmTaskRecord, 'id'>): Promise<CrmTaskRecord>;
  updateTask(id: string, patch: Partial<CrmTaskRecord>): Promise<CrmTaskRecord | null>;
  deleteTask(id: string): Promise<boolean>;

  getSiteVisits(): Promise<CrmSiteVisitRecord[]>;
  createSiteVisit(input: Omit<CrmSiteVisitRecord, 'id'>): Promise<CrmSiteVisitRecord>;
  updateSiteVisit(id: string, patch: Partial<CrmSiteVisitRecord>): Promise<CrmSiteVisitRecord | null>;

  getCalls(): Promise<MockCallLogRecord[]>;
  logCall(input: Omit<MockCallLogRecord, 'id' | 'loggedAt'>): Promise<MockCallLogRecord>;

  getConversations(): Promise<CrmConversationRecord[]>;
  sendConversationMessage(conversationId: string, body: string, isInternalNote?: boolean): Promise<CrmConversationRecord | null>;

  // Properties, Inventory & Website CMS
  getListings(): Promise<PropertyListingRecord[]>;
  createListing(input: Omit<PropertyListingRecord, 'id' | 'lastCheckedAt'>): Promise<PropertyListingRecord>;
  updateListing(id: string, patch: Partial<PropertyListingRecord>): Promise<PropertyListingRecord | null>;
  getOwners(): Promise<OwnerRecord[]>;
  createOwner(input: Omit<OwnerRecord, 'id'>): Promise<OwnerRecord>;
  getMandates(): Promise<MandateRecord[]>;
  createMandate(input: Omit<MandateRecord, 'id'>): Promise<MandateRecord>;
  updateMandate(id: string, patch: Partial<MandateRecord>): Promise<MandateRecord | null>;
  getProjects(): Promise<ProjectRecord[]>;
  createProject(input: Omit<ProjectRecord, 'id'>): Promise<ProjectRecord>;
  updateProject(id: string, patch: Partial<ProjectRecord>): Promise<ProjectRecord | null>;
  getUnits(): Promise<UnitRecord[]>;
  updateUnitStatus(id: string, status: InventoryStatus, heldByLead?: string): Promise<UnitRecord | null>;
  getVerifications(): Promise<VerificationRecord[]>;
  updateVerification(id: string, patch: Partial<VerificationRecord>): Promise<VerificationRecord | null>;

  // Sales Operations
  getBookings(): Promise<BookingRecord[]>;
  createBooking(input: Omit<BookingRecord, 'id' | 'bookedAt'>): Promise<BookingRecord>;
  updateBooking(id: string, patch: Partial<BookingRecord>): Promise<BookingRecord | null>;
  getCollections(): Promise<CollectionRecord[]>;
  recordCollectionPayment(id: string, amountMinor: number): Promise<CollectionRecord | null>;
  getCostSheets(): Promise<CostSheetRecord[]>;
  createCostSheet(input: Omit<CostSheetRecord, 'id'>): Promise<CostSheetRecord>;
  getRefunds(): Promise<RefundRecord[]>;
  updateRefund(id: string, patch: Partial<RefundRecord>): Promise<RefundRecord | null>;
  getHandovers(): Promise<HandoverRecord[]>;
  updateHandover(id: string, patch: Partial<HandoverRecord>): Promise<HandoverRecord | null>;
  getSupportTickets(): Promise<SupportTicketRecord[]>;
  createSupportTicket(input: Omit<SupportTicketRecord, 'id'>): Promise<SupportTicketRecord>;
  updateSupportTicket(id: string, patch: Partial<SupportTicketRecord>): Promise<SupportTicketRecord | null>;

  // Partners & Marketing
  getPartners(): Promise<PartnerRecord[]>;
  createPartner(input: Omit<PartnerRecord, 'id'>): Promise<PartnerRecord>;
  updatePartner(id: string, patch: Partial<PartnerRecord>): Promise<PartnerRecord | null>;
  getPartnerLeads(): Promise<PartnerLeadRecord[]>;
  createPartnerLead(input: Omit<PartnerLeadRecord, 'id'>): Promise<PartnerLeadRecord>;
  getCommissions(): Promise<CommissionRecord[]>;
  updateCommission(id: string, patch: Partial<CommissionRecord>): Promise<CommissionRecord | null>;
  getPayouts(): Promise<PayoutRecord[]>;
  updatePayout(id: string, patch: Partial<PayoutRecord>): Promise<PayoutRecord | null>;
  getCampaigns(): Promise<CampaignRecord[]>;
  createCampaign(input: Omit<CampaignRecord, 'id'>): Promise<CampaignRecord>;
  updateCampaign(id: string, patch: Partial<CampaignRecord>): Promise<CampaignRecord | null>;
  getSources(): Promise<SourceRecord[]>;
  getAutomations(): Promise<AutomationSequenceRecord[]>;
  toggleAutomation(id: string, active: boolean): Promise<AutomationSequenceRecord | null>;
  getTemplates(): Promise<MessageTemplateRecord[]>;
  createTemplate(input: Omit<MessageTemplateRecord, 'id'>): Promise<MessageTemplateRecord>;

  // Website CMS
  getWebsitePages(): Promise<WebsitePageRecord[]>;
  saveWebsitePage(page: WebsitePageRecord): Promise<WebsitePageRecord>;
  getMediaAssets(): Promise<MediaAssetRecord[]>;
  updateMediaAltText(id: string, altText: string): Promise<MediaAssetRecord | null>;
  getWebsiteMenus(): Promise<WebsiteMenuRecord[]>;
  saveWebsiteMenus(menus: WebsiteMenuRecord[]): Promise<WebsiteMenuRecord[]>;
  getBlogFaqs(): Promise<BlogFaqRecord[]>;
  saveBlogFaqItem(item: BlogFaqRecord): Promise<BlogFaqRecord>;
  getSeoRedirects(): Promise<SeoRedirectRecord[]>;
  saveSeoRedirect(item: Omit<SeoRedirectRecord, 'id'>): Promise<SeoRedirectRecord>;
  deleteSeoRedirect(id: string): Promise<boolean>;
  getFormSubmissions(): Promise<FormSubmissionRecord[]>;
  updateFormSubmission(id: string, patch: Partial<FormSubmissionRecord>): Promise<FormSubmissionRecord | null>;
  updateLegalPage(page: PublicLegalPageDto): Promise<PublicLegalPageDto>;

  // Admin & Compliance
  getUsers(): Promise<CrmUserRecord[]>;
  createUser(input: Omit<CrmUserRecord, 'id'> & { password?: string }): Promise<CrmUserRecord>;
  updateUser(id: string, patch: Partial<CrmUserRecord>): Promise<CrmUserRecord | null>;
  blockUser(id: string, reason: string): Promise<CrmUserRecord | null>;
  unblockUser(id: string): Promise<CrmUserRecord | null>;
  triggerUserPasswordReset(id: string): Promise<{ sent: boolean; message: string }>;
  getRolesMatrix(): Promise<RoleMatrixRow[]>;
  saveRoleMatrixRow(row: RoleMatrixRow, originalRoleName?: string): Promise<RoleMatrixRow>;
  getIntegrations(): Promise<IntegrationRecord[]>;
  updateIntegration(id: string, patch: Partial<IntegrationRecord>): Promise<IntegrationRecord | null>;
  getCompliance(): Promise<ComplianceItemRecord[]>;
  getAuditLogs(): Promise<AuditLogRecord[]>;
  resetDemoData(): Promise<void>;

  // Auth & Session (HTTP backend + Mock parity)
  loginWithPassword(payload: {
    email: string;
    password: string;
    totpCode?: string;
  }): Promise<{
    accessToken?: string;
    refreshToken?: string;
    requires2fa?: boolean;
    message?: string;
    user?: {
      id: string;
      name: string;
      email: string;
      roleLabel: string;
      persona: string;
      dataScope: string;
      teamName?: string;
      permissions?: string[];
    };
    tenant?: SessionContext['tenant'];
  }>;
  registerWithPassword(payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
  }): Promise<{
    accessToken?: string;
    refreshToken?: string;
    user?: { id: string; name: string; email: string; roleLabel: string; persona: string };
  }>;
  forgotPassword(email: string): Promise<{ accepted: boolean; message: string; demoResetHint?: string }>;
  resetPassword(token: string, newPassword: string): Promise<{ reset: boolean; message: string }>;
  changePassword(currentPassword: string, newPassword: string): Promise<{ changed: boolean; message?: string }>;
  logoutSession(refreshToken?: string): Promise<{ loggedOut: boolean }>;

  // Stage 3: Customer 360, Purpose-Scoped Sales Ledger & Rental Lifecycle
  getCustomer360ById(contactIdOrName: string): Promise<{
    contact: CrmContactRecord;
    leads: CrmLeadRecord[];
    bookings: BookingRecord[];
    collections: CollectionRecord[];
    leases: RentalLeaseRecord[];
    rentInvoices: RentInvoiceRecord[];
    paymentTransactions: PaymentTransactionRecord[];
    supportTickets: SupportTicketRecord[];
    saleTotalPaidMinor: number;
    saleOutstandingMinor: number;
    rentPaidMinor: number;
    rentDueMinor: number;
  } | null>;
  getRentalDashboard(): Promise<{
    activeLeasesCount: number;
    expiringSoonCount: number;
    securityDepositsHeldMinor: number;
    rentCollectedMinor: number;
    rentPendingMinor: number;
    overdueInvoicesCount: number;
  }>;
  getRentalLeases(): Promise<RentalLeaseRecord[]>;
  createRentalLease(input: {
    tenantName: string;
    tenantPhone: string;
    propertyId: string;
    propertyTitle: string;
    monthlyRentMajor: number;
    maintenanceMajor?: number;
    securityDepositMajor: number;
    advanceRentMajor?: number;
    lateFeePercent?: number;
    dueDayOfMonth?: number;
    startDate: string;
    endDate: string;
  }): Promise<RentalLeaseRecord>;
  renewRentalLease(
    id: string,
    newEndDate: string,
    revisedRentMajor?: number,
  ): Promise<RentalLeaseRecord | null>;
  moveOutRentalLease(
    id: string,
    moveOutDate: string,
    deductionsMajor: number,
  ): Promise<RentalLeaseRecord | null>;
  getRentInvoices(): Promise<RentInvoiceRecord[]>;
  generateRentInvoice(
    leaseId: string,
    input: {
      billingPeriod: string;
      dueDate?: string;
      otherChargesMajor?: number;
      taxMajor?: number;
      discountMajor?: number;
      lateFeeMajor?: number;
      initialStatus?: RentInvoiceStatus;
    },
  ): Promise<RentInvoiceRecord | null>;
  recordRentPayment(
    invoiceId: string,
    input: {
      amountMajor: number;
      channel: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';
      purpose: 'MONTHLY_RENT' | 'MAINTENANCE' | 'RENTAL_DEPOSIT' | 'ADJUSTMENT';
      referenceNo: string;
    },
  ): Promise<RentInvoiceRecord | null>;
  updateRentInvoiceStatus(invoiceId: string, status: RentInvoiceStatus): Promise<RentInvoiceRecord | null>;
  getPaymentTransactions(filter?: { contactId?: string; purpose?: PaymentPurpose }): Promise<PaymentTransactionRecord[]>;
  recordSalePayment(
    bookingId: string,
    input: {
      purpose: 'SALE_TOKEN' | 'SALE_INSTALMENT' | 'REFUND' | 'ADJUSTMENT';
      channel: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';
      amountMajor: number;
      referenceNo: string;
      notes?: string;
    },
  ): Promise<PaymentTransactionRecord | null>;
  cancelBookingWithRefund(
    bookingId: string,
    reason: string,
    refundMajor: number,
  ): Promise<BookingRecord | null>;
  createRefundRequest(input: Omit<RefundRecord, 'id'>): Promise<RefundRecord>;
  saveHomepageSections(
    sections: NonNullable<PublicPortalBundleDto['homepageSections']>,
  ): Promise<NonNullable<PublicPortalBundleDto['homepageSections']>>;
  setPublicListingPromotion(
    listingId: string,
    flags: { isFeatured?: boolean; isTrending?: boolean },
  ): Promise<PublicListingDto | null>;

  // Enterprise RFP, AI Platform, Property Media & Market Config
  getPublicRfps(filters?: {
    rfpType?: RfpType | '';
    category?: RfpCategory | '';
    transactionType?: string;
    location?: string;
    q?: string;
  }): Promise<RfpDto[]>;
  getPublicRfpBySlug(slug: string): Promise<RfpDto | null>;
  askPublicRfpQuestion(
    slug: string,
    input: { askedByName: string; askedByEmail: string; askedByCompany?: string; question: string },
  ): Promise<RfpQuestionDto>;
  submitPublicRfpProposal(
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
  ): Promise<RfpProposalDto>;
  trackPublicRfpProposal(code: string): Promise<RfpProposalDto | null>;
  submitPropertyRequirement(input: {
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
  }): Promise<PropertyRequirementDto>;
  getAdminRfps(): Promise<RfpDto[]>;
  getRfpDetail(id: string): Promise<RfpDetailDto | null>;
  createAdminRfp(input: {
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
  }): Promise<RfpDto>;
  updateAdminRfp(id: string, patch: Partial<RfpDto>): Promise<RfpDto | null>;
  transitionRfpStatus(id: string, targetStatus: RfpStatus, note?: string): Promise<RfpDto | null>;
  setRfpPublished(id: string, publish: boolean): Promise<RfpDto | null>;
  inviteRfpVendors(
    rfpId: string,
    invitations: { companyName: string; email: string; partnerId?: string }[],
  ): Promise<RfpInvitationDto[]>;
  answerRfpQuestion(
    questionId: string,
    input: { answer: string; isPublicToAll?: boolean },
  ): Promise<RfpQuestionDto | null>;
  getRfpProposals(rfpId?: string, mine?: boolean): Promise<RfpProposalDto[]>;
  submitPartnerProposal(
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
    },
  ): Promise<RfpProposalDto>;
  revisePartnerProposal(
    rfpId: string,
    proposalId: string,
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
  ): Promise<RfpProposalDto>;
  updateRfpProposalStatus(
    proposalId: string,
    status: RfpProposalStatus,
    reviewerNotes?: string,
  ): Promise<RfpProposalDto | null>;
  evaluateRfpProposal(
    rfpId: string,
    proposalId: string,
    input: {
      criteriaScores: Record<string, number>;
      comments: string;
      recommendation: 'shortlist' | 'hold' | 'reject';
      nextStatus?: RfpProposalDto['status'];
    },
  ): Promise<RfpProposalDto | null>;
  getRfpContracts(): Promise<RfpContractDto[]>;
  createRfpContract(
    rfpId: string,
    input: {
      proposalId: string;
      contractValueMinor: number;
      recurringAnnualMinor: number;
      startDate: string;
      endDate: string;
      milestones?: { title: string; dueDate: string; status: 'pending' | 'done' }[];
    },
  ): Promise<RfpContractDto | null>;
  getRfpTemplates(): Promise<RfpTemplateDto[]>;
  upsertRfpTemplate(input: {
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
  }): Promise<RfpTemplateDto>;
  getPropertyRequirements(): Promise<PropertyRequirementDto[]>;
  convertRequirementToRfp(requirementId: string): Promise<RfpDto>;

  getAiCommandCenter(): Promise<AiCommandCenterSummaryDto>;
  getAiAgents(): Promise<AiAgentConfigDto[]>;
  updateAiAgent(
    agentKey: string,
    input: Partial<AiAgentConfigDto> & { apiKey?: string; clearApiKey?: boolean; provider?: AiProviderKey },
  ): Promise<AiAgentConfigDto | null>;
  getAiKnowledge(): Promise<AiKnowledgeSourceDto[]>;
  createAiKnowledge(input: {
    agentKey: AiAgentKey;
    title: string;
    sourceType: AiKnowledgeSourceDto['sourceType'];
    contentExcerpt: string;
    sourceUrl?: string;
  }): Promise<AiKnowledgeSourceDto>;
  getAiUsage(): Promise<AiUsageLogDto[]>;
  getAiApprovals(): Promise<AiEvaluationApprovalDto[]>;
  reviewAiApproval(
    id: string,
    decision: 'approved' | 'rejected',
    reviewedNote?: string,
  ): Promise<AiEvaluationApprovalDto | null>;
  getAiLeadScoring(): Promise<AiLeadScoreInsightDto[]>;
  aiDiscoverPublic(input: {
    query: string;
    city?: string;
    transaction?: string;
    maxPriceMajor?: number;
    bedrooms?: number;
  }): Promise<ReturnType<typeof discoverPublicPropertiesInDb>>;

  getPropertyMedia(propertyId: string): Promise<PropertyMediaAssetDto[]>;
  upsertPropertyMedia(
    propertyId: string,
    input: Omit<PropertyMediaAssetDto, 'id' | 'propertyId' | 'createdAt'>,
  ): Promise<PropertyMediaAssetDto>;
  deletePropertyMedia(mediaId: string): Promise<boolean>;
  getStorageSettings(): Promise<StorageSettingsDto>;
  updateStorageSettings(input: UpdateStorageSettingsInput): Promise<StorageSettingsDto>;
  testStorageSettings(): Promise<StorageTestResult>;
  presignPropertyMediaUpload(input: PresignMediaUploadInput): Promise<PresignMediaUploadResult>;
  uploadMediaAssetFile(
    file: File,
    kind: PropertyMediaKind,
    propertyId?: string,
  ): Promise<{ url: string; objectKey: string; provider: string }>;
  getPropertyPriceHistory(propertyId: string): Promise<PropertyPriceHistoryDto[]>;
  recordPropertyPriceChange(
    propertyId: string,
    input: { newPriceMinor: number; newStatus?: string; reason?: string },
  ): Promise<PropertyPriceHistoryDto | null>;
  bulkImportProperties(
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
  ): Promise<{ imported: number; items: PropertyListingRecord[] }>;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createApiClient(config: ApiClientConfig): ApiClient {
  const {
    baseUrl,
    useMock,
    getToken,
    getRefreshToken,
    onTokensUpdated,
    onAuthFailure,
    mockDelayMs = 40,
    demoTenant = 'builder',
    demoPersona = 'manager',
  } = config;

  const cleanBase = baseUrl.replace(/\/$/, '');

  async function parseApiError(res: Response): Promise<ApiClientError> {
    let payload: Record<string, unknown> | null = null;
    try {
      payload = (await res.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }
    const code =
      typeof payload?.code === 'string'
        ? payload.code
        : res.status === 423
          ? 'ACCOUNT_BLOCKED'
          : res.status === 429
            ? 'RATE_LIMIT_EXCEEDED'
            : res.status === 403
              ? 'FORBIDDEN'
              : res.status === 401
                ? 'UNAUTHORIZED'
                : 'API_ERROR';
    const message =
      typeof payload?.message === 'string'
        ? payload.message
        : `API ${res.status}: ${res.statusText || 'Request failed'}`;
    return new ApiClientError(res.status, code, message, {
      retryAfterSeconds:
        typeof payload?.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : undefined,
      errors: Array.isArray(payload?.errors) ? payload.errors.map(String) : undefined,
    });
  }

  async function tryRefreshSession(): Promise<string | null> {
    const rt = getRefreshToken?.();
    if (!rt) return null;
    try {
      const refreshRes = await fetch(`${cleanBase}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!refreshRes.ok) return null;
      const body = (await refreshRes.json()) as { accessToken?: string; refreshToken?: string };
      if (body.accessToken && body.refreshToken) {
        onTokensUpdated?.({ accessToken: body.accessToken, refreshToken: body.refreshToken });
        return body.accessToken;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function requestJson<T>(path: string, init?: RequestInit, allowRetry = true): Promise<T> {
    const token = getToken?.();
    const res = await fetch(`${cleanBase}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (res.status === 401 && allowRetry && !path.startsWith('/auth/')) {
      const freshToken = await tryRefreshSession();
      if (freshToken) {
        return requestJson<T>(
          path,
          {
            ...init,
            headers: {
              ...(init?.headers ?? {}),
              Authorization: `Bearer ${freshToken}`,
            },
          },
          false,
        );
      }
    }
    if (!res.ok) {
      const err = await parseApiError(res);
      if (
        (err.status === 401 || err.status === 423 || err.code === 'ACCOUNT_BLOCKED') &&
        !path.startsWith('/auth/')
      ) {
        onAuthFailure?.({ status: err.status, code: err.code, message: err.message });
      }
      throw err;
    }
    return (await res.json()) as T;
  }

  async function mockReturn<T>(data: T): Promise<T> {
    if (mockDelayMs > 0) await delay(mockDelayMs);
    return structuredClone(data);
  }

  if (!useMock) {
    // Non-mock branch maps directly to REST/OpenAPI routes
    const get = <T,>(path: string) => requestJson<T>(path);
    const post = <T,>(path: string, body: unknown) =>
      requestJson<T>(path, { method: 'POST', body: JSON.stringify(body) });
    const patchReq = <T,>(path: string, body: unknown) =>
      requestJson<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
    const delReq = (path: string) =>
      requestJson<boolean>(path, { method: 'DELETE' });

    return {
      uae: uaeRoutes(get, post, patchReq),
      getHealth: () => get<HealthResponse>('/health'),
      getSessionContext: () => get<SessionContext>('/session/context'),
      getDashboardSummary: (persona = demoPersona) =>
        get<DashboardSummary>(`/dashboard/summary?persona=${encodeURIComponent(persona)}`),
      getPublicSiteStatus: () => get<PublicSiteHealth>('/public/site'),
      getPublicPortalContent: () => get<PublicPortalBundleDto>('/public/portal'),
      getPublicListings: () => get<PublicListingDto[]>('/public/listings'),
      searchPublicListings: (query) => {
        const params = new URLSearchParams();
        if (query) {
          for (const [k, v] of Object.entries(query)) {
            if (v !== undefined && v !== '') params.set(k, String(v));
          }
        }
        return get<PublicListingSearchResultDto>(`/public/listings/search?${params.toString()}`);
      },
      getLocationSuggestions: (q) =>
        get<PublicLocationSuggestionDto[]>(`/public/locations?q=${encodeURIComponent(q)}`),
      getPublicListingById: (id) =>
        get<PublicListingDto | null>(`/public/listings/${encodeURIComponent(id)}`),
      getPublicProjects: () => get<PublicProjectDto[]>('/public/projects'),
      getPublicProjectBySlug: (slug) =>
        get<PublicProjectDto | null>(`/public/projects/${encodeURIComponent(slug)}`),
      getPublicAgents: () => get<PublicAgentDto[]>('/public/agents'),
      getPublicAgentBySlug: (slug) =>
        get<PublicAgentDto | null>(`/public/agents/${encodeURIComponent(slug)}`),
      getPublicBlogPosts: () => get<PublicBlogPostDto[]>('/public/blog'),
      getPublicBlogPostBySlug: (slug) =>
        get<PublicBlogPostDto | null>(`/public/blog/${encodeURIComponent(slug)}`),
      getPublicLegalPage: (slug) =>
        get<PublicLegalPageDto | null>(`/public/legal/${encodeURIComponent(slug)}`),
      getPublicPreviewByToken: (token) =>
        get(`/public/preview/${encodeURIComponent(token)}`),
      submitPublicEnquiry: (payload) => post<PublicEnquiryReceiptDto>('/public/enquiries', payload),
      sendOwnerSubmissionOtp: (phone) =>
        post<{ sent: boolean; maskedPhone: string; demoOtpHint: string }>('/public/post-property/otp', {
          phone,
        }),
      submitPostProperty: (payload) => post('/public/post-property', payload),
      trackOwnerSubmission: (trackingCode, phone) =>
        get<OwnerPropertySubmissionDto | null>(
          `/public/submissions/track?code=${encodeURIComponent(trackingCode)}${phone ? `&phone=${encodeURIComponent(phone)}` : ''}`,
        ),
      getOwnerSubmissions: () => get<OwnerPropertySubmissionDto[]>('/submissions'),
      reviewOwnerSubmission: (id, action, details) =>
        patchReq<OwnerPropertySubmissionDto | null>(`/submissions/${encodeURIComponent(id)}/review`, {
          action,
          ...details,
        }),
      submitBrokerApplication: (payload) => post('/public/partner-applications', payload),
      getCustomerAccount: () => get<PublicCustomerAccountDto>('/public/account'),
      loginCustomerOtp: (phone, otp, name) =>
        post<PublicCustomerAccountDto>('/public/auth/otp', { phone, otp, name }),
      logoutCustomer: () => post<PublicCustomerAccountDto>('/public/auth/logout', {}),
      toggleCustomerShortlist: (propertyId) =>
        post<string[]>('/public/account/shortlist', { propertyId }),
      addCustomerSavedSearch: (input) =>
        post<PublicCustomerAccountDto>('/public/account/searches', input),
      removeCustomerSavedSearch: (id) =>
        delReq(`/public/account/searches/${encodeURIComponent(id)}`) as unknown as Promise<PublicCustomerAccountDto>,
      updateCustomerVisitStatus: (id, status, nextDate) =>
        patchReq<PublicCustomerAccountDto>(`/public/account/visits/${encodeURIComponent(id)}`, {
          status,
          nextDate,
        }),
      updateCustomerConsent: (input) =>
        patchReq<PublicCustomerAccountDto>('/public/account/profile', input),
      getLeads: () => get<CrmLeadRecord[]>('/leads'),
      createLead: (input) => post<CrmLeadRecord>('/leads', input),
      updateLead: (id, patch) => patchReq<CrmLeadRecord | null>(`/leads/${id}`, patch),
      deleteLead: (id) => delReq(`/leads/${id}`),
      bulkUpdateLeads: (ids, patch) => patchReq<CrmLeadRecord[]>('/leads/bulk', { ids, patch }),
      mergeDuplicateLeads: (primaryId, duplicateId) =>
        post<CrmLeadRecord | null>('/leads/merge', { primaryId, duplicateId }),
      addLeadNote: (leadId, title, description, actor) =>
        post<CrmActivityRecord>(`/leads/${leadId}/notes`, { title, description, actor }),
      getContacts: () => get<CrmContactRecord[]>('/contacts'),
      createContact: (input) => post<CrmContactRecord>('/contacts', input),
      updateContact: (id, patch) => patchReq<CrmContactRecord | null>(`/contacts/${id}`, patch),
      archiveContact: (id) => delReq(`/contacts/${id}`),
      getActivities: () => get<CrmActivityRecord[]>('/activities'),
      getTasks: () => get<CrmTaskRecord[]>('/tasks'),
      createTask: (input) => post<CrmTaskRecord>('/tasks', input),
      updateTask: (id, patch) => patchReq<CrmTaskRecord | null>(`/tasks/${id}`, patch),
      deleteTask: (id) => delReq(`/tasks/${id}`),
      getSiteVisits: () => get<CrmSiteVisitRecord[]>('/site-visits'),
      createSiteVisit: (input) => post<CrmSiteVisitRecord>('/site-visits', input),
      updateSiteVisit: (id, patch) => patchReq<CrmSiteVisitRecord | null>(`/site-visits/${id}`, patch),
      getCalls: () => get<MockCallLogRecord[]>('/calls'),
      logCall: (input) => post<MockCallLogRecord>('/calls', input),
      getConversations: () => get<CrmConversationRecord[]>('/conversations'),
      sendConversationMessage: (id, body, isInternalNote) =>
        post<CrmConversationRecord | null>(`/conversations/${id}/messages`, { body, isInternalNote }),
      getListings: () => get<PropertyListingRecord[]>('/properties'),
      createListing: (input) => post<PropertyListingRecord>('/properties', input),
      updateListing: (id, patch) => patchReq<PropertyListingRecord | null>(`/properties/${id}`, patch),
      getOwners: () => get<OwnerRecord[]>('/owners'),
      createOwner: (input) => post<OwnerRecord>('/owners', input),
      getMandates: () => get<MandateRecord[]>('/mandates'),
      createMandate: (input) => post<MandateRecord>('/mandates', input),
      updateMandate: (id, patch) => patchReq<MandateRecord | null>(`/mandates/${id}`, patch),
      getProjects: () => get<ProjectRecord[]>('/projects'),
      createProject: (input) => post<ProjectRecord>('/projects', input),
      updateProject: (id, patch) => patchReq<ProjectRecord | null>(`/projects/${id}`, patch),
      getUnits: () => get<UnitRecord[]>('/units'),
      updateUnitStatus: (id, status, heldByLead) =>
        patchReq<UnitRecord | null>(`/units/${id}/status`, { status, heldByLead }),
      getVerifications: () => get<VerificationRecord[]>('/verifications'),
      updateVerification: (id, patch) => patchReq<VerificationRecord | null>(`/verifications/${id}`, patch),
      getBookings: () => get<BookingRecord[]>('/bookings'),
      createBooking: (input) => post<BookingRecord>('/bookings', input),
      updateBooking: (id, patch) => patchReq<BookingRecord | null>(`/bookings/${id}`, patch),
      getCollections: () => get<CollectionRecord[]>('/collections'),
      recordCollectionPayment: (id, amountMinor) =>
        post<CollectionRecord | null>(`/collections/${id}/pay`, { amountMinor }),
      getCostSheets: () => get<CostSheetRecord[]>('/cost-sheets'),
      createCostSheet: (input) => post<CostSheetRecord>('/cost-sheets', input),
      getRefunds: () => get<RefundRecord[]>('/refunds'),
      updateRefund: (id, patch) => patchReq<RefundRecord | null>(`/refunds/${id}`, patch),
      getHandovers: () => get<HandoverRecord[]>('/handovers'),
      updateHandover: (id, patch) => patchReq<HandoverRecord | null>(`/handovers/${id}`, patch),
      getSupportTickets: () => get<SupportTicketRecord[]>('/support-tickets'),
      createSupportTicket: (input) => post<SupportTicketRecord>('/support-tickets', input),
      updateSupportTicket: (id, patch) =>
        patchReq<SupportTicketRecord | null>(`/support-tickets/${id}`, patch),
      getPartners: () => get<PartnerRecord[]>('/partners'),
      createPartner: (input) => post<PartnerRecord>('/partners', input),
      updatePartner: (id, patch) => patchReq<PartnerRecord | null>(`/partners/${id}`, patch),
      getPartnerLeads: () => get<PartnerLeadRecord[]>('/partner-leads'),
      createPartnerLead: (input) => post<PartnerLeadRecord>('/partner-leads', input),
      getCommissions: () => get<CommissionRecord[]>('/commissions'),
      updateCommission: (id, patch) => patchReq<CommissionRecord | null>(`/commissions/${id}`, patch),
      getPayouts: () => get<PayoutRecord[]>('/payouts'),
      updatePayout: (id, patch) => patchReq<PayoutRecord | null>(`/payouts/${id}`, patch),
      getCampaigns: () => get<CampaignRecord[]>('/campaigns'),
      createCampaign: (input) => post<CampaignRecord>('/campaigns', input),
      updateCampaign: (id, patch) => patchReq<CampaignRecord | null>(`/campaigns/${id}`, patch),
      getSources: () => get<SourceRecord[]>('/sources'),
      getAutomations: () => get<AutomationSequenceRecord[]>('/sequences'),
      toggleAutomation: (id, active) => patchReq<AutomationSequenceRecord | null>(`/sequences/${id}`, { active }),
      getTemplates: () => get<MessageTemplateRecord[]>('/templates'),
      createTemplate: (input) => post<MessageTemplateRecord>('/templates', input),
      getWebsitePages: () => get<WebsitePageRecord[]>('/website/pages'),
      saveWebsitePage: (page) => post<WebsitePageRecord>('/website/pages', page),
      getMediaAssets: () => get<MediaAssetRecord[]>('/website/media'),
      updateMediaAltText: (id, altText) =>
        patchReq<MediaAssetRecord | null>(`/website/media/${id}`, { altText }),
      getWebsiteMenus: () => get<WebsiteMenuRecord[]>('/website/menus'),
      saveWebsiteMenus: (menus) => post<WebsiteMenuRecord[]>('/website/menus', menus),
      getBlogFaqs: () => get<BlogFaqRecord[]>('/website/content'),
      saveBlogFaqItem: (item) => post<BlogFaqRecord>('/website/content', item),
      getSeoRedirects: () => get<SeoRedirectRecord[]>('/website/seo/redirects'),
      saveSeoRedirect: (item) => post<SeoRedirectRecord>('/website/seo/redirects', item),
      deleteSeoRedirect: (id) => delReq(`/website/seo/redirects/${id}`),
      getFormSubmissions: () => get<FormSubmissionRecord[]>('/website/forms/submissions'),
      updateFormSubmission: (id, patch) =>
        patchReq<FormSubmissionRecord | null>(`/website/forms/submissions/${id}`, patch),
      updateLegalPage: (page) => post<PublicLegalPageDto>('/website/legal', page),
      getUsers: () => get<CrmUserRecord[]>('/users'),
      createUser: (input) => post<CrmUserRecord>('/users', input),
      updateUser: (id, patch) => patchReq<CrmUserRecord | null>(`/users/${id}`, patch),
      blockUser: (id, reason) => patchReq<CrmUserRecord | null>(`/users/${id}/block`, { reason }),
      unblockUser: (id) => patchReq<CrmUserRecord | null>(`/users/${id}/unblock`, {}),
      triggerUserPasswordReset: (id) =>
        post<{ sent: boolean; message: string }>(`/users/${id}/reset-password`, {}),
      getRolesMatrix: () => get<RoleMatrixRow[]>('/roles'),
      saveRoleMatrixRow: (row, originalRoleName) =>
        post<RoleMatrixRow>('/roles', { ...row, originalRoleName }),
      getIntegrations: () => get<IntegrationRecord[]>('/integrations'),
      updateIntegration: (id, patch) => patchReq<IntegrationRecord | null>(`/integrations/${id}`, patch),
      getCompliance: () => get<ComplianceItemRecord[]>('/compliance'),
      getAuditLogs: () => get<AuditLogRecord[]>('/audit-logs'),
      resetDemoData: async () => {
        await post('/admin/reset-demo', {});
      },
      loginWithPassword: (payload) => post('/auth/login', payload),
      registerWithPassword: (payload) => post('/auth/register', payload),
      forgotPassword: (email) => post('/auth/forgot-password', { email }),
      resetPassword: (token, newPassword) => post('/auth/reset-password', { token, newPassword }),
      changePassword: (currentPassword, newPassword) =>
        post('/auth/change-password', { currentPassword, newPassword }),
      logoutSession: (refreshToken) =>
        refreshToken ? post('/auth/logout', { refreshToken }) : post('/auth/logout-all', {}),
      getCustomer360ById: (id) => get(`/crm/customers/${encodeURIComponent(id)}/360`),
      getRentalDashboard: () => get('/rentals/dashboard'),
      getRentalLeases: () => get('/rentals/leases'),
      createRentalLease: (input) => post('/rentals/leases', input),
      renewRentalLease: (id, newEndDate, revisedRentMajor) =>
        post(`/rentals/leases/${id}/renew`, { newEndDate, revisedRentMajor }),
      moveOutRentalLease: (id, moveOutDate, deductionsMajor) =>
        post(`/rentals/leases/${id}/move-out`, { moveOutDate, deductionsMajor }),
      getRentInvoices: () => get('/rentals/invoices'),
      generateRentInvoice: (leaseId, input) => post(`/rentals/leases/${leaseId}/invoices/generate`, input),
      recordRentPayment: (invoiceId, input) => post(`/rentals/invoices/${invoiceId}/payments`, input),
      updateRentInvoiceStatus: (invoiceId, status) => patchReq(`/rentals/invoices/${invoiceId}`, { status }),
      getPaymentTransactions: () => get('/sales/ledger'),
      recordSalePayment: (bookingId, input) => post(`/sales/bookings/${bookingId}/payments`, input),
      cancelBookingWithRefund: (bookingId, reason, refundMajor) =>
        post(`/sales/bookings/${bookingId}/cancel`, { reason, refundMajor }),
      createRefundRequest: (input) => post('/sales/refunds', input),
      saveHomepageSections: (sections) => post('/website/homepage-sections', sections),
      setPublicListingPromotion: (id, flags) => patchReq(`/website/listings/${id}/promotion`, flags),
      getPublicRfps: (filters) => {
        const params = new URLSearchParams();
        if (filters?.rfpType) params.set('rfpType', filters.rfpType);
        if (filters?.category) params.set('category', filters.category);
        if (filters?.transactionType) params.set('transactionType', filters.transactionType);
        if (filters?.location) params.set('location', filters.location);
        if (filters?.q) params.set('q', filters.q);
        const qs = params.toString();
        return get(qs ? `/public/rfps?${qs}` : '/public/rfps');
      },
      getPublicRfpBySlug: (slug) => get(`/public/rfps/${encodeURIComponent(slug)}`),
      askPublicRfpQuestion: (slug, input) =>
        post(`/public/rfps/${encodeURIComponent(slug)}/questions`, input),
      submitPublicRfpProposal: (slug, input) =>
        post(`/public/rfps/${encodeURIComponent(slug)}/proposals`, input),
      trackPublicRfpProposal: (code) =>
        get(`/public/rfps/proposals/track?code=${encodeURIComponent(code)}`),
      submitPropertyRequirement: (input) => post('/public/requirements', input),
      getAdminRfps: () => get('/crm/rfps'),
      getRfpDetail: (id) => get(`/crm/rfps/${encodeURIComponent(id)}`),
      createAdminRfp: (input) => post('/crm/rfps', input),
      updateAdminRfp: (id, patch) => patchReq(`/crm/rfps/${encodeURIComponent(id)}`, patch),
      transitionRfpStatus: (id, targetStatus, note) =>
        post(`/crm/rfps/${encodeURIComponent(id)}/transition`, { targetStatus, note }),
      setRfpPublished: (id, publish) =>
        patchReq(`/crm/rfps/${encodeURIComponent(id)}/publish`, { publish }),
      inviteRfpVendors: (rfpId, invitations) =>
        post(`/crm/rfps/${encodeURIComponent(rfpId)}/invite`, { invitations }),
      answerRfpQuestion: (questionId, input) =>
        post(`/crm/rfps/questions/${encodeURIComponent(questionId)}/answer`, input),
      getRfpProposals: (rfpId, mine) => {
        const params = new URLSearchParams();
        if (rfpId) params.set('rfpId', rfpId);
        if (mine) params.set('mine', 'true');
        const qs = params.toString();
        return get(qs ? `/crm/rfps/proposals?${qs}` : '/crm/rfps/proposals');
      },
      submitPartnerProposal: (rfpId, input) =>
        post(`/crm/rfps/${encodeURIComponent(rfpId)}/proposals`, input),
      revisePartnerProposal: (rfpId, proposalId, input) =>
        patchReq(
          `/crm/rfps/${encodeURIComponent(rfpId)}/proposals/${encodeURIComponent(proposalId)}/revise`,
          input,
        ),
      updateRfpProposalStatus: (proposalId, status, reviewerNotes) =>
        patchReq(`/crm/rfps/proposals/${encodeURIComponent(proposalId)}/status`, {
          status,
          reviewerNotes,
        }),
      evaluateRfpProposal: (rfpId, proposalId, input) =>
        post(
          `/crm/rfps/${encodeURIComponent(rfpId)}/proposals/${encodeURIComponent(proposalId)}/evaluate`,
          input,
        ),
      getRfpContracts: () => get('/crm/rfps/contracts'),
      createRfpContract: (rfpId, input) =>
        post(`/crm/rfps/${encodeURIComponent(rfpId)}/contracts`, input),
      getRfpTemplates: () => get('/crm/rfps/templates'),
      upsertRfpTemplate: (input) => post('/crm/rfps/templates', input),
      getPropertyRequirements: () => get('/crm/requirements'),
      convertRequirementToRfp: (requirementId) =>
        post(`/crm/requirements/${encodeURIComponent(requirementId)}/convert-to-rfp`, {}),
      getAiCommandCenter: () => get('/crm/ai/command-center'),
      getAiAgents: () => get('/crm/ai/agents'),
      updateAiAgent: (agentKey, input) =>
        patchReq(`/crm/ai/agents/${encodeURIComponent(agentKey)}`, input),
      getAiKnowledge: () => get('/crm/ai/knowledge'),
      createAiKnowledge: (input) => post('/crm/ai/knowledge', input),
      getAiUsage: () => get('/crm/ai/usage'),
      getAiApprovals: () => get('/crm/ai/approvals'),
      reviewAiApproval: (id, decision, reviewedNote) =>
        patchReq(`/crm/ai/approvals/${encodeURIComponent(id)}`, { decision, reviewedNote }),
      getAiLeadScoring: () => get('/crm/ai/lead-scoring'),
      aiDiscoverPublic: (input) => post('/public/ai/discover', input),
      getPropertyMedia: (propertyId) =>
        get(`/crm/properties/${encodeURIComponent(propertyId)}/media`),
      upsertPropertyMedia: (propertyId, input) =>
        post(`/crm/properties/${encodeURIComponent(propertyId)}/media`, input),
      deletePropertyMedia: (mediaId) =>
        delReq(`/crm/properties/media/${encodeURIComponent(mediaId)}`),
      getStorageSettings: () => get('/crm/settings/storage'),
      updateStorageSettings: (input) => patchReq('/crm/settings/storage', input),
      testStorageSettings: () => post('/crm/settings/storage/test', {}),
      presignPropertyMediaUpload: (input) => post('/crm/properties/media/presign', input),
      uploadMediaAssetFile: async (file, kind, propertyId) => {
        const presign = await post<PresignMediaUploadResult>('/crm/properties/media/presign', {
          filename: file.name,
          contentType: file.type || 'application/octet-stream',
          sizeBytes: Math.max(1, file.size),
          kind,
          propertyId,
        });
        if (presign.method === 'PUT' && presign.uploadUrl) {
          const putRes = await fetch(presign.uploadUrl, {
            method: 'PUT',
            headers: presign.headers,
            body: file,
          });
          if (!putRes.ok) {
            throw new Error(`S3 upload failed (${putRes.status})`);
          }
        }
        return { url: presign.publicUrl, objectKey: presign.objectKey, provider: presign.provider };
      },
      getPropertyPriceHistory: (propertyId) =>
        get(`/crm/properties/${encodeURIComponent(propertyId)}/history`),
      recordPropertyPriceChange: (propertyId, input) =>
        post(`/crm/properties/${encodeURIComponent(propertyId)}/history`, input),
      bulkImportProperties: (rows) => post('/crm/properties/bulk-import', { rows }),
    };
  }

  const mockUae = createMockUaeRoutes();

  return {
    uae: mockUae,
    async getHealth() {
      return mockReturn({
        status: 'ok',
        service: 'propcrm-api-mock',
        version: '0.1.0',
        timestamp: new Date().toISOString(),
      });
    },
    async getSessionContext(overrides) {
      return mockReturn(
        buildMockSessionContext(overrides?.tenantKey ?? demoTenant, overrides?.persona ?? demoPersona),
      );
    },
    async getDashboardSummary(persona = demoPersona) {
      return mockReturn(DEMO_DASHBOARDS[persona]);
    },
    async getPublicSiteStatus() {
      const db = readMockDb();
      return mockReturn({
        siteName: db.publicBundle.siteName,
        status: 'published',
        websiteEnabled: true,
      });
    },
    getPublicPortalContent: () => mockReturn(readMockDb().publicBundle),
    getPublicListings: () => mockReturn(readMockDb().publicBundle.listings),
    searchPublicListings: (query) => mockReturn(searchPublicListingsInDb(query)),
    getLocationSuggestions: (q) => mockReturn(getLocationSuggestionsInDb(q)),
    getPublicListingById: async (idOrSlug) => {
      const match =
        readMockDb().publicBundle.listings.find(
          (item) => item.id === idOrSlug || item.slug === idOrSlug,
        ) ?? null;
      return mockReturn(match);
    },
    getPublicProjects: () => mockReturn(readMockDb().publicBundle.projects),
    getPublicProjectBySlug: async (slug) => {
      const match =
        readMockDb().publicBundle.projects.find((p) => p.slug === slug || p.id === slug) ?? null;
      return mockReturn(match);
    },
    getPublicAgents: () => mockReturn(readMockDb().publicBundle.agents),
    getPublicAgentBySlug: async (slug) => {
      const match =
        readMockDb().publicBundle.agents.find((a) => a.slug === slug || a.id === slug) ?? null;
      return mockReturn(match);
    },
    getPublicBlogPosts: () => mockReturn(readMockDb().publicBundle.blogPosts),
    getPublicBlogPostBySlug: async (slug) => {
      const match =
        readMockDb().publicBundle.blogPosts.find((b) => b.slug === slug || b.id === slug) ?? null;
      return mockReturn(match);
    },
    getPublicLegalPage: async (slug) => {
      const match = readMockDb().publicBundle.legalPages.find((l) => l.slug === slug) ?? null;
      return mockReturn(match);
    },
    getPublicPreviewByToken: async (token) => {
      const db = readMockDb();
      const page =
        db.websitePages.find((p) => token.includes(p.id) || token === p.slug.replace('/', '')) ??
        db.websitePages[0];
      if (!page) return mockReturn(null);
      return mockReturn({
        pageTitle: page.title,
        slug: page.slug,
        status: page.status,
        sections: page.sections,
        issuedAt: new Date().toISOString(),
      });
    },
    submitPublicEnquiry: async (payload) => mockReturn(recordPublicEnquiryInDb(payload)),
    sendOwnerSubmissionOtp: async (phone) => mockReturn(sendOwnerSubmissionOtpInDb(phone)),
    submitPostProperty: async (payload) => mockReturn(recordPostPropertyInDb(payload)),
    trackOwnerSubmission: async (trackingCode, phone) =>
      mockReturn(trackOwnerSubmissionInDb(trackingCode, phone)),
    getOwnerSubmissions: () => mockReturn(readMockDb().ownerSubmissions),
    reviewOwnerSubmission: async (id, action, details) =>
      mockReturn(reviewOwnerSubmissionInDb(id, action, details)),
    submitBrokerApplication: async (payload) => mockReturn(recordBrokerApplicationInDb(payload)),
    getCustomerAccount: () => mockReturn(readMockDb().customerAccount),
    loginCustomerOtp: async (phone, otp, name) => {
      if (otp.trim() !== '123456') {
        throw new Error('Invalid OTP. Use demo code 123456 in mock mode.');
      }
      const db = readMockDb();
      db.customerAccount.session = {
        ...db.customerAccount.session,
        loggedIn: true,
        phone,
        name: name?.trim() || db.customerAccount.session.name,
      };
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },
    logoutCustomer: async () => {
      const db = readMockDb();
      db.customerAccount.session.loggedIn = false;
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },
    toggleCustomerShortlist: async (propertyId) => {
      const db = readMockDb();
      const list = db.customerAccount.shortlistedIds;
      db.customerAccount.shortlistedIds = list.includes(propertyId)
        ? list.filter((id) => id !== propertyId)
        : [...list, propertyId];
      writeMockDb(db);
      return mockReturn(db.customerAccount.shortlistedIds);
    },
    addCustomerSavedSearch: async (input) => {
      const db = readMockDb();
      db.customerAccount.savedSearches.unshift({
        id: `SRCH-${Date.now().toString().slice(-4)}`,
        ...input,
      });
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },
    removeCustomerSavedSearch: async (id) => {
      const db = readMockDb();
      db.customerAccount.savedSearches = db.customerAccount.savedSearches.filter((s) => s.id !== id);
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },
    updateCustomerVisitStatus: async (visitId, status, nextDate) => {
      const db = readMockDb();
      db.customerAccount.visits = db.customerAccount.visits.map((v) =>
        v.id === visitId ? { ...v, status, scheduledAt: nextDate ?? v.scheduledAt } : v,
      );
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },
    updateCustomerConsent: async (input) => {
      const db = readMockDb();
      db.customerAccount.session = {
        ...db.customerAccount.session,
        ...input,
      };
      writeMockDb(db);
      return mockReturn(db.customerAccount);
    },

    // CRM Core
    getLeads: () => mockReturn(readMockDb().leads),
    createLead: async (input) => {
      const db = readMockDb();
      const nowIso = new Date().toISOString();
      const created: CrmLeadRecord = {
        id: `LD-${1010 + db.leads.length}`,
        contactId: input.contactId ?? `CNT-${100 + db.contacts.length}`,
        name: input.name,
        phone: input.phone,
        email: input.email ?? 'pending@propcrm.demo',
        source: input.source ?? 'Direct',
        campaign: input.campaign ?? 'Manual CRM',
        utmSource: input.utmSource ?? 'crm',
        utmCampaign: input.utmCampaign ?? 'direct',
        pipeline: input.pipeline ?? 'builder_sale',
        projectName: input.projectName ?? 'Horizon Reserve Worli',
        unitType: input.unitType ?? '3 BHK',
        budgetMinor: input.budgetMinor ?? 1850000000,
        currency: input.currency ?? 'INR',
        buyingTimeline: input.buyingTimeline ?? '1-3 months',
        isNri: input.isNri ?? false,
        country: input.country ?? 'India',
        stage: input.stage ?? 'new',
        score: input.score ?? 'warm',
        scorePoints: input.scorePoints ?? 70,
        slaStatus: input.slaStatus ?? 'on_track',
        ownerId: input.ownerId ?? 'USR-04',
        ownerName: input.ownerName ?? 'Priya Nair',
        tags: input.tags ?? ['New Capture'],
        lastContactedAt: nowIso,
        nextFollowUpAt: nowIso,
        createdAt: nowIso,
      };
      db.leads.unshift(created);
      appendAudit(db, created.ownerName, 'CREATE', created.id, `Lead ${created.name} created`);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateLead: async (id, patch) => {
      const db = readMockDb();
      let updated: CrmLeadRecord | null = null;
      db.leads = db.leads.map((l) => {
        if (l.id !== id) return l;
        updated = { ...l, ...patch };
        return updated;
      });
      if (updated) {
        appendAudit(db, 'CRM User', 'UPDATE', id, `Updated lead fields`);
        writeMockDb(db);
      }
      return mockReturn(updated);
    },
    deleteLead: async (id) => {
      const db = readMockDb();
      const prevLen = db.leads.length;
      db.leads = db.leads.filter((l) => l.id !== id);
      if (db.leads.length !== prevLen) {
        appendAudit(db, 'CRM User', 'ARCHIVE', id, 'Lead archived from active pipeline');
        writeMockDb(db);
        return mockReturn(true);
      }
      return mockReturn(false);
    },
    bulkUpdateLeads: async (ids, patch) => {
      const db = readMockDb();
      const updatedRows: CrmLeadRecord[] = [];
      db.leads = db.leads.map((l) => {
        if (!ids.includes(l.id)) return l;
        const next = { ...l, ...patch };
        updatedRows.push(next);
        return next;
      });
      appendAudit(db, 'CRM User', 'BULK_UPDATE', `${ids.length} leads`, JSON.stringify(patch));
      writeMockDb(db);
      return mockReturn(updatedRows);
    },
    mergeDuplicateLeads: async (primaryId, duplicateId) => {
      const db = readMockDb();
      const primary = db.leads.find((l) => l.id === primaryId);
      const dup = db.leads.find((l) => l.id === duplicateId);
      if (!primary || !dup) return mockReturn(null);
      primary.tags = Array.from(new Set([...primary.tags, ...dup.tags, 'Merged']));
      db.activities.forEach((a) => {
        if (a.leadId === duplicateId) a.leadId = primaryId;
      });
      db.leads = db.leads.filter((l) => l.id !== duplicateId);
      appendAudit(db, 'CRM User', 'MERGE_LEADS', primaryId, `Merged ${duplicateId} into ${primaryId}`);
      writeMockDb(db);
      return mockReturn(primary);
    },
    addLeadNote: async (leadId, title, description, actor = 'Priya Nair') => {
      const db = readMockDb();
      const lead = db.leads.find((l) => l.id === leadId);
      const entry: CrmActivityRecord = {
        id: `ACT-${Date.now()}`,
        leadId,
        leadName: lead?.name ?? leadId,
        type: 'note',
        title,
        description,
        actor,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      db.activities.unshift(entry);
      writeMockDb(db);
      return mockReturn(entry);
    },

    getContacts: () => mockReturn(readMockDb().contacts),
    createContact: async (input) => {
      const db = readMockDb();
      const created: CrmContactRecord = {
        id: `CNT-${100 + db.contacts.length}`,
        linkedLeadsCount: 0,
        createdAt: new Date().toISOString().slice(0, 10),
        ...input,
      };
      db.contacts.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateContact: async (id, patch) => {
      const db = readMockDb();
      let updated: CrmContactRecord | null = null;
      db.contacts = db.contacts.map((c) => (c.id === id ? (updated = { ...c, ...patch }) : c));
      writeMockDb(db);
      return mockReturn(updated);
    },
    archiveContact: async (id) => {
      const db = readMockDb();
      db.contacts = db.contacts.filter((c) => c.id !== id);
      writeMockDb(db);
      return mockReturn(true);
    },

    getActivities: () => mockReturn(readMockDb().activities),
    getTasks: () => mockReturn(readMockDb().tasks),
    createTask: async (input) => {
      const db = readMockDb();
      const created: CrmTaskRecord = { id: `TSK-${100 + db.tasks.length}`, ...input };
      db.tasks.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateTask: async (id, patch) => {
      const db = readMockDb();
      let updated: CrmTaskRecord | null = null;
      db.tasks = db.tasks.map((t) => (t.id === id ? (updated = { ...t, ...patch }) : t));
      writeMockDb(db);
      return mockReturn(updated);
    },
    deleteTask: async (id) => {
      const db = readMockDb();
      db.tasks = db.tasks.filter((t) => t.id !== id);
      writeMockDb(db);
      return mockReturn(true);
    },

    getSiteVisits: () => mockReturn(readMockDb().siteVisits),
    createSiteVisit: async (input) => {
      const db = readMockDb();
      const created: CrmSiteVisitRecord = { id: `VST-${100 + db.siteVisits.length}`, ...input };
      db.siteVisits.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateSiteVisit: async (id, patch) => {
      const db = readMockDb();
      let updated: CrmSiteVisitRecord | null = null;
      db.siteVisits = db.siteVisits.map((v) => (v.id === id ? (updated = { ...v, ...patch }) : v));
      writeMockDb(db);
      return mockReturn(updated);
    },

    getCalls: () => mockReturn(readMockDb().calls),
    logCall: async (input) => {
      const db = readMockDb();
      const created: MockCallLogRecord = {
        id: `CALL-${100 + db.calls.length}`,
        loggedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        ...input,
      };
      db.calls.unshift(created);
      db.activities.unshift({
        id: `ACT-${Date.now()}`,
        leadId: input.leadId,
        leadName: input.leadName,
        type: 'call',
        title: `${input.direction} Call (${input.outcome})`,
        description: `${input.durationLabel} — ${input.notes}`,
        actor: input.loggedBy,
        timestamp: created.loggedAt,
      });
      writeMockDb(db);
      return mockReturn(created);
    },

    getConversations: () => mockReturn(readMockDb().conversations),
    sendConversationMessage: async (conversationId, body, isInternalNote = false) => {
      const db = readMockDb();
      let updated: CrmConversationRecord | null = null;
      db.conversations = db.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const next: CrmConversationRecord = {
          ...c,
          lastMessagePreview: body,
          lastMessageAt: 'Just now',
          messages: [
            ...c.messages,
            {
              id: `MSG-${Date.now()}`,
              sender: 'agent',
              authorName: c.assignedTo,
              body,
              timestamp: new Date().toISOString().slice(11, 16),
              isInternalNote,
            },
          ],
        };
        updated = next;
        return next;
      });
      writeMockDb(db);
      return mockReturn(updated);
    },

    getListings: () => mockReturn(readMockDb().listings),
    createListing: async (input) => {
      const db = readMockDb();
      const created: PropertyListingRecord = {
        id: `LST-${100 + db.listings.length}`,
        lastCheckedAt: new Date().toISOString().slice(0, 10),
        ...input,
      };
      db.listings.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateListing: async (id, patch) => {
      const db = readMockDb();
      let updated: PropertyListingRecord | null = null;
      db.listings = db.listings.map((l) => (l.id === id ? (updated = { ...l, ...patch }) : l));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getOwners: () => mockReturn(readMockDb().owners),
    createOwner: async (input) => {
      const db = readMockDb();
      const created: OwnerRecord = { id: `OWN-${100 + db.owners.length}`, ...input };
      db.owners.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    getMandates: () => mockReturn(readMockDb().mandates),
    createMandate: async (input) => {
      const db = readMockDb();
      const created: MandateRecord = { id: `MND-${100 + db.mandates.length}`, ...input };
      db.mandates.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateMandate: async (id, patch) => {
      const db = readMockDb();
      let updated: MandateRecord | null = null;
      db.mandates = db.mandates.map((m) => (m.id === id ? (updated = { ...m, ...patch }) : m));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getProjects: () => mockReturn(readMockDb().projects),
    createProject: async (input) => {
      const db = readMockDb();
      const created: ProjectRecord = { id: `PRJ-${100 + db.projects.length}`, ...input };
      db.projects.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateProject: async (id, patch) => {
      const db = readMockDb();
      let updated: ProjectRecord | null = null;
      db.projects = db.projects.map((p) => (p.id === id ? (updated = { ...p, ...patch }) : p));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getUnits: () => mockReturn(readMockDb().units),
    updateUnitStatus: async (id, status, heldByLead) => {
      const db = readMockDb();
      let updated: UnitRecord | null = null;
      db.units = db.units.map((u) =>
        u.id === id
          ? (updated = {
              ...u,
              status,
              heldByLead: status === 'held' ? heldByLead : undefined,
              holdExpiresAt: status === 'held' ? 'In 48 hours' : undefined,
            })
          : u,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getVerifications: () => mockReturn(readMockDb().verifications),
    updateVerification: async (id, patch) => {
      const db = readMockDb();
      let updated: VerificationRecord | null = null;
      db.verifications = db.verifications.map((v) =>
        v.id === id ? (updated = { ...v, ...patch }) : v,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getBookings: () => mockReturn(readMockDb().bookings),
    createBooking: async (input) => {
      const db = readMockDb();
      const created: BookingRecord = {
        id: `BKG-${100 + db.bookings.length}`,
        bookedAt: new Date().toISOString().slice(0, 10),
        ...input,
      };
      db.bookings.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateBooking: async (id, patch) => {
      const db = readMockDb();
      let updated: BookingRecord | null = null;
      db.bookings = db.bookings.map((b) => (b.id === id ? (updated = { ...b, ...patch }) : b));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getCollections: () => mockReturn(readMockDb().collections),
    recordCollectionPayment: async (id, amountMinor) => {
      const db = readMockDb();
      let updated: CollectionRecord | null = null;
      db.collections = db.collections.map((c) => {
        if (c.id !== id) return c;
        const paid = Math.min(c.amountDueMinor, c.amountPaidMinor + amountMinor);
        const next: CollectionRecord = {
          ...c,
          amountPaidMinor: paid,
          status: paid >= c.amountDueMinor ? 'paid' : 'due',
        };
        updated = next;
        return next;
      });
      writeMockDb(db);
      return mockReturn(updated);
    },
    getCostSheets: () => mockReturn(readMockDb().costSheets),
    createCostSheet: async (input) => {
      const db = readMockDb();
      const created: CostSheetRecord = { id: `CS-${100 + db.costSheets.length}`, ...input };
      db.costSheets.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    getRefunds: () => mockReturn(readMockDb().refunds),
    updateRefund: async (id, patch) => {
      const db = readMockDb();
      let updated: RefundRecord | null = null;
      db.refunds = db.refunds.map((r) => (r.id === id ? (updated = { ...r, ...patch }) : r));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getHandovers: () => mockReturn(readMockDb().handovers),
    updateHandover: async (id, patch) => {
      const db = readMockDb();
      let updated: HandoverRecord | null = null;
      db.handovers = db.handovers.map((h) => (h.id === id ? (updated = { ...h, ...patch }) : h));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getSupportTickets: () => mockReturn(readMockDb().supportTickets),
    createSupportTicket: async (input) => {
      const db = readMockDb();
      const created: SupportTicketRecord = { id: `TCK-${100 + db.supportTickets.length}`, ...input };
      db.supportTickets.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateSupportTicket: async (id, patch) => {
      const db = readMockDb();
      let updated: SupportTicketRecord | null = null;
      db.supportTickets = db.supportTickets.map((t) =>
        t.id === id ? (updated = { ...t, ...patch }) : t,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getPartners: () => mockReturn(readMockDb().partners),
    createPartner: async (input) => {
      const db = readMockDb();
      const created: PartnerRecord = { id: `PRT-${100 + db.partners.length}`, ...input };
      db.partners.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updatePartner: async (id, patch) => {
      const db = readMockDb();
      let updated: PartnerRecord | null = null;
      db.partners = db.partners.map((p) => (p.id === id ? (updated = { ...p, ...patch }) : p));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getPartnerLeads: () => mockReturn(readMockDb().partnerLeads),
    createPartnerLead: async (input) => {
      const db = readMockDb();
      const created: PartnerLeadRecord = { id: `PLD-${100 + db.partnerLeads.length}`, ...input };
      db.partnerLeads.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    getCommissions: () => mockReturn(readMockDb().commissions),
    updateCommission: async (id, patch) => {
      const db = readMockDb();
      let updated: CommissionRecord | null = null;
      db.commissions = db.commissions.map((c) =>
        c.id === id ? (updated = { ...c, ...patch }) : c,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getPayouts: () => mockReturn(readMockDb().payouts),
    updatePayout: async (id, patch) => {
      const db = readMockDb();
      let updated: PayoutRecord | null = null;
      db.payouts = db.payouts.map((p) => (p.id === id ? (updated = { ...p, ...patch }) : p));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getCampaigns: () => mockReturn(readMockDb().campaigns),
    createCampaign: async (input) => {
      const db = readMockDb();
      const created: CampaignRecord = { id: `CMPG-${100 + db.campaigns.length}`, ...input };
      db.campaigns.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateCampaign: async (id, patch) => {
      const db = readMockDb();
      let updated: CampaignRecord | null = null;
      db.campaigns = db.campaigns.map((c) => (c.id === id ? (updated = { ...c, ...patch }) : c));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getSources: () => mockReturn(readMockDb().sources),
    getAutomations: () => mockReturn(readMockDb().automations),
    toggleAutomation: async (id, active) => {
      const db = readMockDb();
      let updated: AutomationSequenceRecord | null = null;
      db.automations = db.automations.map((a) =>
        a.id === id ? (updated = { ...a, active }) : a,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getTemplates: () => mockReturn(readMockDb().templates),
    createTemplate: async (input) => {
      const db = readMockDb();
      const created: MessageTemplateRecord = { id: `TPL-${100 + db.templates.length}`, ...input };
      db.templates.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },

    getWebsitePages: () => mockReturn(readMockDb().websitePages),
    saveWebsitePage: async (page) => {
      const db = readMockDb();
      const idx = db.websitePages.findIndex((p) => p.id === page.id);
      if (idx >= 0) {
        db.websitePages[idx] = page;
      } else {
        db.websitePages.unshift(page);
      }
      if (page.slug === '/' && page.status === 'published') {
        const heroSec = page.sections.find((s) => s.type.toLowerCase() === 'hero');
        if (heroSec) {
          db.publicBundle.hero.headline = heroSec.heading;
          db.publicBundle.hero.subheadline = heroSec.summary;
        }
      }
      appendAudit(db, page.updatedBy, 'CMS_SAVE', page.id, `${page.title} -> ${page.status}`);
      writeMockDb(db);
      return mockReturn(page);
    },
    getMediaAssets: () => mockReturn(readMockDb().mediaAssets),
    updateMediaAltText: async (id, altText) => {
      const db = readMockDb();
      let updated: MediaAssetRecord | null = null;
      db.mediaAssets = db.mediaAssets.map((m) =>
        m.id === id ? (updated = { ...m, altText }) : m,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    getWebsiteMenus: () => mockReturn(readMockDb().websiteMenus),
    saveWebsiteMenus: async (menus) => {
      const db = readMockDb();
      db.websiteMenus = menus;
      const headerItems = menus
        .filter((m) => m.location === 'Header')
        .sort((a, b) => a.order - b.order)
        .map((m) => ({ label: m.label, href: m.targetSlug }));
      if (headerItems.length > 0) {
        db.publicBundle.headerMenus = headerItems;
      }
      writeMockDb(db);
      return mockReturn(menus);
    },
    getBlogFaqs: () => mockReturn(readMockDb().blogFaqs),
    saveBlogFaqItem: async (item) => {
      const db = readMockDb();
      const idx = db.blogFaqs.findIndex((b) => b.id === item.id);
      if (idx >= 0) {
        db.blogFaqs[idx] = item;
      } else {
        db.blogFaqs.unshift(item);
      }
      writeMockDb(db);
      return mockReturn(item);
    },
    getSeoRedirects: () => mockReturn(readMockDb().seoRedirects),
    saveSeoRedirect: async (item) => {
      const db = readMockDb();
      const created: SeoRedirectRecord = { id: `SEO-${100 + db.seoRedirects.length}`, ...item };
      db.seoRedirects.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    deleteSeoRedirect: async (id) => {
      const db = readMockDb();
      db.seoRedirects = db.seoRedirects.filter((s) => s.id !== id);
      writeMockDb(db);
      return mockReturn(true);
    },
    getFormSubmissions: () => mockReturn(readMockDb().formSubmissions),
    updateFormSubmission: async (id, patch) => {
      const db = readMockDb();
      let updated: FormSubmissionRecord | null = null;
      db.formSubmissions = db.formSubmissions.map((f) =>
        f.id === id ? (updated = { ...f, ...patch }) : f,
      );
      writeMockDb(db);
      return mockReturn(updated);
    },
    updateLegalPage: async (page) => {
      const db = readMockDb();
      const idx = db.publicBundle.legalPages.findIndex((l) => l.slug === page.slug);
      if (idx >= 0) db.publicBundle.legalPages[idx] = page;
      writeMockDb(db);
      return mockReturn(page);
    },

    getUsers: () => mockReturn(readMockDb().users),
    createUser: async (input) => {
      const db = readMockDb();
      const { password: _ignored, ...rest } = input;
      const created: CrmUserRecord = { id: `USR-${100 + db.users.length}`, ...rest };
      db.users.unshift(created);
      appendAudit(db, 'Vikramaditya Sen', 'USER_CREATED', `User:${created.id}`, `Invited ${created.email} (${created.role}).`);
      writeMockDb(db);
      return mockReturn(created);
    },
    updateUser: async (id, patch) => {
      const db = readMockDb();
      let updated: CrmUserRecord | null = null;
      db.users = db.users.map((u) => (u.id === id ? (updated = { ...u, ...patch }) : u));
      writeMockDb(db);
      return mockReturn(updated);
    },
    blockUser: async (id, reason) => {
      const db = readMockDb();
      let updated: CrmUserRecord | null = null;
      db.users = db.users.map((u) =>
        u.id === id
          ? (updated = {
              ...u,
              active: false,
              blockedAt: new Date().toISOString(),
              blockedReason: reason.trim(),
            })
          : u,
      );
      if (updated) {
        appendAudit(db, 'Vikramaditya Sen', 'USER_BLOCKED', `User:${id}`, `Blocked ${(updated as CrmUserRecord).email}: ${reason.trim()}`);
      }
      writeMockDb(db);
      return mockReturn(updated);
    },
    unblockUser: async (id) => {
      const db = readMockDb();
      let updated: CrmUserRecord | null = null;
      db.users = db.users.map((u) =>
        u.id === id
          ? (updated = {
              ...u,
              active: true,
              blockedAt: undefined,
              blockedReason: undefined,
            })
          : u,
      );
      if (updated) {
        appendAudit(db, 'Vikramaditya Sen', 'USER_UNBLOCKED', `User:${id}`, `Restored access for ${(updated as CrmUserRecord).email}`);
      }
      writeMockDb(db);
      return mockReturn(updated);
    },
    triggerUserPasswordReset: async (id) => {
      const db = readMockDb();
      const target = db.users.find((u) => u.id === id);
      if (!target) throw new ApiClientError(404, 'NOT_FOUND', 'User not found');
      appendAudit(db, 'Vikramaditya Sen', 'USER_PASSWORD_RESET_TRIGGERED', `User:${id}`, `Dispatched reset link to ${target.email}`);
      writeMockDb(db);
      return mockReturn({
        sent: true,
        message: `Password reset email dispatched to ${target.email} (demo token: mock-reset-token-propcrm).`,
      });
    },
    getRolesMatrix: () => mockReturn(readMockDb().rolesMatrix),
    saveRoleMatrixRow: async (row, originalRoleName) => {
      const db = readMockDb();
      const targetName = (originalRoleName ?? row.roleName).toLowerCase();
      const idx = db.rolesMatrix.findIndex((r) => r.roleName.toLowerCase() === targetName);
      if (idx >= 0) {
        db.rolesMatrix[idx] = row;
      } else {
        db.rolesMatrix.unshift(row);
      }
      appendAudit(db, 'Vikramaditya Sen', 'role.permissions.saved', row.roleName, `Updated RBAC matrix (${row.dataScope} scope).`);
      writeMockDb(db);
      return mockReturn(row);
    },
    getIntegrations: () => mockReturn(readMockDb().integrations),
    updateIntegration: async (id, patch) => {
      const db = readMockDb();
      let updated: IntegrationRecord | null = null;
      db.integrations = db.integrations.map((i) => {
        if (i.id !== id) return i;
        const next: IntegrationRecord = { ...i, ...patch };
        updated = next;
        return next;
      });
      const saved = updated as IntegrationRecord | null;
      if (saved) {
        appendAudit(db, 'Vikramaditya Sen', 'integration.updated', saved.provider, `Status set to ${saved.status}.`);
      }
      writeMockDb(db);
      return mockReturn(saved);
    },
    getCompliance: () => mockReturn(readMockDb().compliance),
    getAuditLogs: () => mockReturn(readMockDb().auditLogs),
    resetDemoData: async () => {
      resetMockDb();
    },
    loginWithPassword: async ({ email, password }) => {
      const clean = email.trim().toLowerCase();
      if (!password || password.length < 6) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Password must be at least 6 characters.');
      }
      const db = readMockDb();
      const matched = db.users.find((u) => u.email.toLowerCase() === clean);
      if (matched && (!matched.active || matched.blockedAt)) {
        throw new ApiClientError(
          423,
          'ACCOUNT_BLOCKED',
          matched.blockedReason
            ? `Account blocked: ${matched.blockedReason}`
            : 'Your account has been blocked by an administrator.',
        );
      }
      const roleLower = matched?.role.toLowerCase() ?? '';
      const persona = roleLower.includes('admin')
        ? 'admin'
        : roleLower.includes('manager')
          ? 'manager'
          : roleLower.includes('account')
            ? 'accounts'
            : roleLower.includes('editor')
              ? 'content_editor'
              : roleLower.includes('partner')
                ? 'partner'
                : matched
                  ? 'agent'
                  : 'customer';
      return mockReturn({
        accessToken: `mock-jwt-${Date.now()}`,
        refreshToken: `mock-refresh-${Date.now()}`,
        user: matched
          ? {
              id: matched.id,
              name: matched.name,
              email: matched.email,
              roleLabel: matched.role,
              persona,
              dataScope: matched.dataScope,
              teamName: matched.team,
            }
          : {
              id: 'USR-CUSTOMER-01',
              name: db.customerAccount.session.name,
              email: clean,
              roleLabel: 'Customer',
              persona: 'customer',
              dataScope: 'own',
            },
      });
    },
    registerWithPassword: async ({ name, email }) => {
      return mockReturn({
        accessToken: `mock-jwt-${Date.now()}`,
        refreshToken: `mock-refresh-${Date.now()}`,
        user: {
          id: `USR-${Date.now()}`,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          roleLabel: 'Customer',
          persona: 'customer',
        },
      });
    },
    forgotPassword: async () =>
      mockReturn({
        accepted: true,
        message: 'If an account matches this email, password reset instructions have been sent.',
        demoResetHint: 'mock-reset-token-propcrm',
      }),
    resetPassword: async (token, newPassword) => {
      if (!token.trim() || newPassword.length < 8) {
        throw new ApiClientError(
          400,
          'VALIDATION_ERROR',
          'Valid reset token and minimum 8-character password required.',
        );
      }
      return mockReturn({
        reset: true,
        message: 'Password updated cleanly. You may sign in with your new credentials.',
      });
    },
    changePassword: async (currentPassword, newPassword) => {
      if (!currentPassword || newPassword.length < 8 || currentPassword === newPassword) {
        throw new ApiClientError(
          400,
          'VALIDATION_ERROR',
          'New password must be at least 8 characters and differ from current password.',
        );
      }
      return mockReturn({ changed: true, message: 'Password updated successfully.' });
    },
    logoutSession: async () => mockReturn({ loggedOut: true }),

    getCustomer360ById: async (contactIdOrName) => {
      const db = readMockDb();
      const target = contactIdOrName.trim().toLowerCase();
      const contact = db.contacts.find(
        (c) =>
          c.id.toLowerCase() === target ||
          c.name.toLowerCase() === target ||
          c.phone.replace(/\s+/g, '') === target.replace(/\s+/g, ''),
      );
      if (!contact) return mockReturn(null);
      const nameLower = contact.name.toLowerCase();
      const leads = db.leads.filter(
        (l) => l.name.toLowerCase() === nameLower || l.phone === contact.phone,
      );
      const bookings = db.bookings.filter((b) => b.customerName.toLowerCase() === nameLower);
      const bookingIds = new Set(bookings.map((b) => b.id));
      const collections = db.collections.filter(
        (c) => c.customerName.toLowerCase() === nameLower || bookingIds.has(c.bookingId),
      );
      const leases = db.rentalLeases.filter(
        (l) => l.contactId === contact.id || l.tenantName.toLowerCase() === nameLower,
      );
      const rentInvoices = db.rentInvoices.filter(
        (i) => i.contactId === contact.id || i.tenantName.toLowerCase() === nameLower,
      );
      const paymentTransactions = db.paymentTransactions.filter(
        (p) => p.contactId === contact.id || p.customerName.toLowerCase() === nameLower,
      );
      const supportTickets = db.supportTickets.filter(
        (t) => t.customerName.toLowerCase() === nameLower,
      );

      const saleTotalPaidMinor = paymentTransactions
        .filter((p) => p.purpose === 'SALE_TOKEN' || p.purpose === 'SALE_INSTALMENT')
        .reduce((s, p) => s + p.amountMinor, 0);
      const totalBookedMinor = bookings
        .filter((b) => b.stage !== 'cancelled')
        .reduce((s, b) => s + b.totalValueMinor, 0);
      const saleOutstandingMinor = Math.max(0, totalBookedMinor - saleTotalPaidMinor);
      const rentPaidMinor = rentInvoices.reduce((s, i) => s + i.paidMinor, 0);
      const rentDueMinor = rentInvoices
        .filter((i) => i.status !== 'cancelled')
        .reduce((s, i) => s + i.balanceMinor, 0);

      return mockReturn({
        contact,
        leads,
        bookings,
        collections,
        leases,
        rentInvoices,
        paymentTransactions,
        supportTickets,
        saleTotalPaidMinor,
        saleOutstandingMinor,
        rentPaidMinor,
        rentDueMinor,
      });
    },

    getRentalDashboard: async () => {
      const db = readMockDb();
      const activeLeases = db.rentalLeases.filter(
        (l) => l.status === 'active' || l.status === 'expiring_soon' || l.status === 'renewed',
      );
      return mockReturn({
        activeLeasesCount: activeLeases.length,
        expiringSoonCount: db.rentalLeases.filter((l) => l.status === 'expiring_soon').length,
        securityDepositsHeldMinor: activeLeases.reduce(
          (sum, l) => sum + l.securityDepositMinor,
          0,
        ),
        rentCollectedMinor: db.rentInvoices.reduce((sum, i) => sum + i.paidMinor, 0),
        rentPendingMinor: db.rentInvoices
          .filter((i) => i.status !== 'cancelled')
          .reduce((sum, i) => sum + i.balanceMinor, 0),
        overdueInvoicesCount: db.rentInvoices.filter((i) => i.status === 'overdue').length,
      });
    },
    getRentalLeases: () => mockReturn(readMockDb().rentalLeases),
    createRentalLease: async (input) => {
      const db = readMockDb();
      const existingContact = db.contacts.find(
        (c) => c.phone.replace(/\s+/g, '') === input.tenantPhone.replace(/\s+/g, ''),
      );
      let contact: CrmContactRecord;
      if (!existingContact) {
        contact = {
          id: `CNT-${100 + db.contacts.length}`,
          name: input.tenantName.trim(),
          phone: input.tenantPhone.trim(),
          email: 'tenant@propcrm.demo',
          roles: ['tenant'],
          city: 'Mumbai',
          country: 'India',
          isNri: false,
          linkedLeadsCount: 0,
          consentVersion: 'v2.1-DPDP',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.contacts.unshift(contact);
      } else {
        if (!existingContact.roles.includes('tenant')) {
          existingContact.roles = [...existingContact.roles, 'tenant'];
        }
        contact = existingContact;
      }

      const lease: RentalLeaseRecord = {
        id: `LSE-${510 + db.rentalLeases.length}`,
        contactId: contact.id,
        tenantName: input.tenantName.trim(),
        tenantPhone: input.tenantPhone.trim(),
        propertyId: input.propertyId,
        propertyTitle: input.propertyTitle,
        monthlyRentMinor: Math.round(input.monthlyRentMajor * 100),
        maintenanceMinor: Math.round((input.maintenanceMajor ?? 0) * 100),
        securityDepositMinor: Math.round(input.securityDepositMajor * 100),
        advanceRentMinor: Math.round((input.advanceRentMajor ?? 0) * 100),
        lateFeePercent: input.lateFeePercent ?? 2.0,
        dueDayOfMonth: input.dueDayOfMonth ?? 5,
        startDate: input.startDate,
        endDate: input.endDate,
        escalationPercent: 5.0,
        moveInDate: input.startDate,
        depositSettledMinor: 0,
        status: 'active',
      };
      db.rentalLeases.unshift(lease);

      if (lease.securityDepositMinor > 0) {
        db.paymentTransactions.unshift({
          id: `TXN-${100 + db.paymentTransactions.length}`,
          contactId: contact.id,
          customerName: lease.tenantName,
          leaseId: lease.id,
          purpose: 'RENTAL_DEPOSIT',
          channel: 'MANUAL_BANK',
          gatewayVerified: true,
          receiptNumber: `RCP-DEP-${Date.now().toString().slice(-6)}`,
          referenceNo: `DEP-${lease.id}`,
          amountMinor: lease.securityDepositMinor,
          status: 'verified',
          notes: `Security deposit held for ${lease.propertyTitle}`,
          paidAt: lease.startDate,
        });
      }

      appendAudit(db, 'Admin', 'LEASE_CREATED', lease.id, `${lease.tenantName} — ${lease.propertyTitle}`);
      writeMockDb(db);
      return mockReturn(lease);
    },
    renewRentalLease: async (id, newEndDate, revisedRentMajor) => {
      const db = readMockDb();
      let updated: RentalLeaseRecord | null = null;
      db.rentalLeases = db.rentalLeases.map((l) => {
        if (l.id !== id) return l;
        updated = {
          ...l,
          endDate: newEndDate,
          monthlyRentMinor: revisedRentMajor
            ? Math.round(revisedRentMajor * 100)
            : Math.round(l.monthlyRentMinor * (1 + l.escalationPercent / 100)),
          status: 'renewed',
        };
        return updated;
      });
      if (updated) {
        appendAudit(db, 'Admin', 'LEASE_RENEWED', id, `Extended to ${newEndDate}`);
      }
      writeMockDb(db);
      return mockReturn(updated);
    },
    moveOutRentalLease: async (id, moveOutDate, deductionsMajor) => {
      const db = readMockDb();
      let updated: RentalLeaseRecord | null = null;
      db.rentalLeases = db.rentalLeases.map((l) => {
        if (l.id !== id) return l;
        const deductionsMinor = Math.round(deductionsMajor * 100);
        const refundMinor = Math.max(0, l.securityDepositMinor - deductionsMinor);
        if (refundMinor > 0) {
          db.paymentTransactions.unshift({
            id: `TXN-${100 + db.paymentTransactions.length}`,
            contactId: l.contactId,
            customerName: l.tenantName,
            leaseId: l.id,
            purpose: 'REFUND',
            channel: 'MANUAL_BANK',
            gatewayVerified: true,
            receiptNumber: `RCP-DREF-${Date.now().toString().slice(-6)}`,
            referenceNo: `SETTLE-${l.id}`,
            amountMinor: refundMinor,
            status: 'verified',
            notes: `Deposit refund at move-out (Deductions: ₹${deductionsMajor})`,
            paidAt: moveOutDate,
          });
        }
        updated = { ...l, moveOutDate, depositSettledMinor: refundMinor, status: 'moved_out' };
        return updated;
      });
      writeMockDb(db);
      return mockReturn(updated);
    },
    getRentInvoices: () => mockReturn(readMockDb().rentInvoices),
    generateRentInvoice: async (leaseId, input) => {
      const db = readMockDb();
      const lease = db.rentalLeases.find((l) => l.id === leaseId);
      if (!lease) return mockReturn(null);
      const otherChargesMinor = Math.round((input.otherChargesMajor ?? 0) * 100);
      const taxMinor = Math.round((input.taxMajor ?? 0) * 100);
      const discountMinor = Math.round((input.discountMajor ?? 0) * 100);
      const lateFeeMinor = Math.round((input.lateFeeMajor ?? 0) * 100);
      const totalMinor =
        lease.monthlyRentMinor +
        lease.maintenanceMinor +
        otherChargesMinor +
        taxMinor +
        lateFeeMinor -
        discountMinor;
      const invoice: RentInvoiceRecord = {
        id: `RINV-${200 + db.rentInvoices.length}`,
        leaseId: lease.id,
        contactId: lease.contactId,
        tenantName: lease.tenantName,
        propertyTitle: lease.propertyTitle,
        invoiceNumber: `INV-RENT-2026-${100 + db.rentInvoices.length}`,
        billingPeriod: input.billingPeriod,
        rentMinor: lease.monthlyRentMinor,
        maintenanceMinor: lease.maintenanceMinor,
        otherChargesMinor,
        taxMinor,
        discountMinor,
        lateFeeMinor,
        totalMinor,
        paidMinor: 0,
        balanceMinor: totalMinor,
        dueDate: input.dueDate ?? `2027-01-${String(lease.dueDayOfMonth).padStart(2, '0')}`,
        status: input.initialStatus ?? 'issued',
      };
      db.rentInvoices.unshift(invoice);
      writeMockDb(db);
      return mockReturn(invoice);
    },
    recordRentPayment: async (invoiceId, input) => {
      const db = readMockDb();
      let updated: RentInvoiceRecord | null = null;
      db.rentInvoices = db.rentInvoices.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const payMinor = Math.round(input.amountMajor * 100);
        const nextPaid = inv.paidMinor + payMinor;
        const nextBalance = Math.max(0, inv.totalMinor - nextPaid);
        const nextStatus: RentInvoiceStatus =
          nextBalance === 0 ? 'paid' : nextPaid > 0 ? 'partially_paid' : inv.status;
        db.paymentTransactions.unshift({
          id: `TXN-${100 + db.paymentTransactions.length}`,
          contactId: inv.contactId,
          customerName: inv.tenantName,
          leaseId: inv.leaseId,
          rentInvoiceId: inv.id,
          purpose: input.purpose,
          channel: input.channel,
          gatewayVerified: true,
          receiptNumber: `RCP-RNT-${Date.now().toString().slice(-6)}`,
          referenceNo: input.referenceNo,
          amountMinor: payMinor,
          status: 'verified',
          notes: `${inv.invoiceNumber} (${inv.billingPeriod})`,
          paidAt: new Date().toISOString().slice(0, 10),
        });
        updated = { ...inv, paidMinor: nextPaid, balanceMinor: nextBalance, status: nextStatus };
        return updated;
      });
      writeMockDb(db);
      return mockReturn(updated);
    },
    updateRentInvoiceStatus: async (invoiceId, status) => {
      const db = readMockDb();
      let updated: RentInvoiceRecord | null = null;
      db.rentInvoices = db.rentInvoices.map((i) => (i.id === invoiceId ? (updated = { ...i, status }) : i));
      writeMockDb(db);
      return mockReturn(updated);
    },
    getPaymentTransactions: async (filter) => {
      const db = readMockDb();
      let list = db.paymentTransactions;
      if (filter?.contactId) {
        list = list.filter((p) => p.contactId === filter.contactId);
      }
      if (filter?.purpose) {
        list = list.filter((p) => p.purpose === filter.purpose);
      }
      return mockReturn(list);
    },
    recordSalePayment: async (bookingId, input) => {
      const db = readMockDb();
      const bkg = db.bookings.find((b) => b.id === bookingId);
      if (!bkg) return mockReturn(null);
      const amountMinor = Math.round(input.amountMajor * 100);
      const contact = db.contacts.find(
        (c) => c.name.toLowerCase() === bkg.customerName.toLowerCase(),
      );
      const txn: PaymentTransactionRecord = {
        id: `TXN-${100 + db.paymentTransactions.length}`,
        contactId: contact?.id ?? 'CNT-01',
        customerName: bkg.customerName,
        bookingId: bkg.id,
        purpose: input.purpose,
        channel: input.channel,
        gatewayVerified: true,
        receiptNumber: `RCP-SALE-${Date.now().toString().slice(-6)}`,
        referenceNo: input.referenceNo,
        amountMinor,
        status: 'verified',
        notes: input.notes ?? `${bkg.projectName} · ${bkg.unitLabel}`,
        paidAt: new Date().toISOString().slice(0, 10),
      };
      db.paymentTransactions.unshift(txn);
      if (input.purpose === 'SALE_TOKEN') {
        bkg.tokenPaidMinor += amountMinor;
        if (bkg.stage === 'booking_requested') bkg.stage = 'token_received';
      }
      writeMockDb(db);
      return mockReturn(txn);
    },
    cancelBookingWithRefund: async (bookingId, reason, refundMajor) => {
      const db = readMockDb();
      const bkg = db.bookings.find((b) => b.id === bookingId);
      if (!bkg) return mockReturn(null);
      bkg.stage = 'cancelled';
      if (bkg.unitId) {
        db.units = db.units.map((u) =>
          u.id === bkg.unitId
            ? { ...u, status: 'available', heldByLead: undefined, holdExpiresAt: undefined }
            : u,
        );
      }
      const netRefundMinor = Math.round(refundMajor * 100);
      db.refunds.unshift({
        id: `RFD-${100 + db.refunds.length}`,
        bookingId: bkg.id,
        customerName: bkg.customerName,
        unitLabel: bkg.unitLabel,
        reason,
        paidMinor: bkg.tokenPaidMinor,
        deductionMinor: Math.max(0, bkg.tokenPaidMinor - netRefundMinor),
        netRefundMinor,
        approvalStatus: 'pending_accounts',
      });
      if (netRefundMinor > 0) {
        const contact = db.contacts.find(
          (c) => c.name.toLowerCase() === bkg.customerName.toLowerCase(),
        );
        db.paymentTransactions.unshift({
          id: `TXN-${100 + db.paymentTransactions.length}`,
          contactId: contact?.id ?? 'CNT-01',
          customerName: bkg.customerName,
          bookingId: bkg.id,
          purpose: 'REFUND',
          channel: 'MANUAL_BANK',
          gatewayVerified: true,
          receiptNumber: `RCP-REF-${Date.now().toString().slice(-6)}`,
          referenceNo: `REF-${bkg.id}`,
          amountMinor: netRefundMinor,
          status: 'verified',
          notes: `Cancellation refund: ${reason}`,
          paidAt: new Date().toISOString().slice(0, 10),
        });
      }
      appendAudit(db, 'Admin', 'BOOKING_CANCELLED', bkg.id, `Unit returned to available: ${reason}`);
      writeMockDb(db);
      return mockReturn(bkg);
    },
    createRefundRequest: async (input) => {
      const db = readMockDb();
      const created: RefundRecord = { id: `RFD-${100 + db.refunds.length}`, ...input };
      db.refunds.unshift(created);
      writeMockDb(db);
      return mockReturn(created);
    },
    saveHomepageSections: async (sections) => {
      const db = readMockDb();
      db.publicBundle = { ...db.publicBundle, homepageSections: sections };
      appendAudit(db, 'Web Editor', 'CMS_HOMEPAGE_SAVED', 'home', `Updated ${sections.length} section rules`);
      writeMockDb(db);
      return mockReturn(sections);
    },
    setPublicListingPromotion: async (listingId, flags) => {
      const db = readMockDb();
      let updated: PublicListingDto | null = null;
      db.publicBundle = {
        ...db.publicBundle,
        listings: db.publicBundle.listings.map((l) =>
          l.id === listingId ? (updated = { ...l, ...flags }) : l,
        ),
      };
      writeMockDb(db);
      return mockReturn(updated);
    },

    // Enterprise RFP, AI Platform, Property Media & Market Config
    getPublicRfps: (filters) => mockReturn(listPublicRfpsInDb(filters)),
    getPublicRfpBySlug: (slug) => mockReturn(getPublicRfpBySlugInDb(slug)),
    askPublicRfpQuestion: (slug, input) => mockReturn(askPublicRfpQuestionInDb(slug, input)),
    submitPublicRfpProposal: (slug, input) => mockReturn(submitPublicRfpProposalInDb(slug, input)),
    trackPublicRfpProposal: (code) => mockReturn(trackPublicRfpProposalInDb(code)),
    submitPropertyRequirement: (input) => mockReturn(submitPropertyRequirementInDb(input)),
    getAdminRfps: () => {
      const rfps = readMockDb().rfps;
      return mockReturn(demoPersona === 'partner' ? listPublicRfpsInDb() : rfps);
    },
    getRfpDetail: (id) => mockReturn(getRfpDetailInDb(id)),
    createAdminRfp: (input) => mockReturn(createAdminRfpInDb(input)),
    updateAdminRfp: (id, patch) => mockReturn(updateAdminRfpInDb(id, patch)),
    transitionRfpStatus: (id, targetStatus, note) =>
      mockReturn(transitionRfpStatusInDb(id, targetStatus, note)),
    setRfpPublished: (id, publish) => mockReturn(setRfpPublishedInDb(id, publish)),
    inviteRfpVendors: (rfpId, invitations) =>
      mockReturn(inviteRfpVendorsInDb(rfpId, invitations)),
    answerRfpQuestion: (questionId, input) =>
      mockReturn(answerRfpQuestionInDb(questionId, input.answer, input.isPublicToAll ?? true)),
    getRfpProposals: (rfpId, mine) => {
      const isPartner = demoPersona === 'partner' || Boolean(mine);
      const user = DEMO_USERS[demoPersona];
      return mockReturn(
        listProposalsInDb({
          rfpId,
          mineOnly: isPartner,
          actorUserId: user?.id,
          actorEmail: user?.email,
        }),
      );
    },
    submitPartnerProposal: (rfpId, input) =>
      mockReturn(
        submitOrRevisePartnerProposalInDb(rfpId, {
          ...input,
          submittedByUserId: DEMO_USERS[demoPersona]?.id,
        }),
      ),
    revisePartnerProposal: (rfpId, proposalId, input) =>
      mockReturn(
        submitOrRevisePartnerProposalInDb(
          rfpId,
          { ...input, submittedByUserId: DEMO_USERS[demoPersona]?.id },
          proposalId,
        ),
      ),
    updateRfpProposalStatus: (proposalId, status, reviewerNotes) =>
      mockReturn(updateProposalStatusInDb(proposalId, status, reviewerNotes)),
    evaluateRfpProposal: (rfpId, proposalId, input) =>
      mockReturn(evaluateRfpProposalInDb(rfpId, proposalId, input)),
    getRfpContracts: () => mockReturn(readMockDb().rfpContracts),
    createRfpContract: (rfpId, input) => mockReturn(createRfpContractInDb(rfpId, input)),
    getRfpTemplates: () => mockReturn(listRfpTemplatesInDb()),
    upsertRfpTemplate: (input) => mockReturn(upsertRfpTemplateInDb(input)),
    getPropertyRequirements: () => mockReturn(listPropertyRequirementsInDb()),
    convertRequirementToRfp: (requirementId) =>
      mockReturn(convertRequirementToRfpInDb(requirementId)),

    getAiCommandCenter: () => mockReturn(getAiCommandCenterInDb()),
    getAiAgents: () => mockReturn(readMockDb().aiAgents),
    updateAiAgent: (agentKey, input) => mockReturn(updateAiAgentInDb(agentKey, input)),
    getAiKnowledge: () => mockReturn(readMockDb().aiKnowledge),
    createAiKnowledge: (input) => mockReturn(createAiKnowledgeInDb(input)),
    getAiUsage: () => mockReturn(readMockDb().aiUsage),
    getAiApprovals: () => mockReturn(readMockDb().aiApprovals),
    reviewAiApproval: (id, decision, reviewedNote) =>
      mockReturn(reviewAiApprovalInDb(id, decision, reviewedNote)),
    getAiLeadScoring: () => mockReturn(getAiLeadScoringInDb()),
    aiDiscoverPublic: (input) => mockReturn(discoverPublicPropertiesInDb(input)),

    getPropertyMedia: (propertyId) => mockReturn(getPropertyMediaInDb(propertyId)),
    upsertPropertyMedia: (propertyId, input) =>
      mockReturn(upsertPropertyMediaInDb(propertyId, input)),
    deletePropertyMedia: (mediaId) => mockReturn(deletePropertyMediaInDb(mediaId)),
    getStorageSettings: () => {
      const defaults: StorageSettingsDto = {
        provider: 'minio',
        enabled: true,
        endpoint: 'http://127.0.0.1:9000',
        region: 'me-central-1',
        bucket: 'propcrm-media',
        accessKeyId: 'propcrm-minio-admin',
        hasSecretKey: true,
        maskedSecretKey: '••••9000',
        publicBaseUrl: 'https://cdn.castlenest.ae/media',
        maxUploadMb: 500,
        forcePathStyle: true,
      };
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem('propcrm_storage_cfg_v1');
          if (raw) return mockReturn({ ...defaults, ...(JSON.parse(raw) as Partial<StorageSettingsDto>) });
        } catch {
          // ignore
        }
      }
      return mockReturn(defaults);
    },
    updateStorageSettings: async (input) => {
      const next: StorageSettingsDto = {
        provider: input.provider,
        enabled: input.enabled,
        endpoint: input.endpoint,
        region: input.region,
        bucket: input.bucket,
        accessKeyId: input.accessKeyId,
        hasSecretKey: Boolean(input.secretAccessKey) || true,
        maskedSecretKey: input.secretAccessKey ? `••••${input.secretAccessKey.slice(-4)}` : '••••9000',
        publicBaseUrl: input.publicBaseUrl,
        maxUploadMb: input.maxUploadMb,
        forcePathStyle: input.forcePathStyle,
        updatedAt: new Date().toISOString(),
      };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('propcrm_storage_cfg_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return mockReturn(next);
    },
    testStorageSettings: () =>
      mockReturn({
        ok: true,
        provider: 'minio',
        message: 'Object storage bucket verified (SigV4 presign ready · max 500 MB per asset).',
        latencyMs: 18,
      }),
    presignPropertyMediaUpload: (input) => {
      const safe = input.filename.replace(/[^a-zA-Z0-9._-]+/g, '-') || 'asset.bin';
      const key = `tenants/demo/properties/${input.propertyId || 'draft'}/${Date.now()}-${safe}`;
      return mockReturn({
        method: 'LOCAL',
        uploadUrl: '',
        publicUrl: `https://cdn.castlenest.ae/media/${key}`,
        objectKey: key,
        provider: 'minio',
        expiresInSeconds: 900,
        headers: {},
      });
    },
    uploadMediaAssetFile: async (file, kind, propertyId) => {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-') || 'asset.bin';
      const key = `tenants/demo/properties/${propertyId || 'draft'}/${Date.now()}-${safe}`;
      if (kind === 'panorama_360') {
        return { url: '/media/sample-panorama.png', objectKey: key, provider: 'minio' };
      }
      if (kind === 'model_3d') {
        return { url: '/media/sample-residence.glb', objectKey: key, provider: 'minio' };
      }
      if (kind === 'floorplan_2d' || kind === 'floorplan_3d') {
        return { url: '/media/sample-floorplan.svg', objectKey: key, provider: 'minio' };
      }
      if (kind === 'image' && typeof URL !== 'undefined' && typeof file === 'object') {
        try {
          return { url: URL.createObjectURL(file), objectKey: key, provider: 'minio' };
        } catch {
          // ignore in non-DOM
        }
      }
      return { url: `https://cdn.castlenest.ae/media/${key}`, objectKey: key, provider: 'minio' };
    },
    getPropertyPriceHistory: (propertyId) => mockReturn(getPropertyPriceHistoryInDb(propertyId)),
    recordPropertyPriceChange: (propertyId, input) =>
      mockReturn(recordPropertyPriceChangeInDb(propertyId, input)),
    bulkImportProperties: (rows) => mockReturn(bulkImportPropertiesInDb(rows)),
  };
}

export const leadQuickFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required'),
  source: z.string().trim().min(1, 'Source is required'),
  projectName: z.string().trim().min(1, 'Project or property is required').optional(),
  unitType: z.string().trim().min(1).optional(),
  budgetMajor: z.number().nonnegative().optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'DPDP consent must be confirmed' }),
  }),
});

export type LeadQuickFormValues = z.infer<typeof leadQuickFormSchema>;

export const publicEnquiryFormSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  phone: z
    .string()
    .trim()
    .min(8, 'Enter a valid phone number with country/area code'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  preferredDate: z.string().trim().optional(),
  preferredSlot: z.string().trim().optional(),
  city: z.string().trim().optional(),
  requestType: z.string().trim().optional(),
  message: z.string().trim().max(500, 'Keep note under 500 characters').optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm DPDP contact consent' }),
  }),
});

export type PublicEnquiryFormValues = z.infer<typeof publicEnquiryFormSchema>;

export const publicPostPropertySchema = z.object({
  submitterRole: z.enum(['Owner', 'Broker']),
  variant: z.enum(['builder_unit', 'resale', 'rental', 'commercial', 'land']),
  transaction: z.enum(['Buy', 'Rent']),
  purpose: z.enum(['sell', 'rent', 'lease']).optional(),
  propertyCategory: z.enum(['residential', 'commercial', 'land']).optional(),
  title: z.string().trim().min(5, 'Listing headline must be at least 5 characters'),
  address: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  locality: z.string().trim().min(2, 'Locality is required'),
  pincode: z.string().trim().optional(),
  areaSqFt: z.coerce.number().positive('Area must be positive'),
  priceMajor: z.coerce.number().positive('Price or monthly rent must be positive'),
  securityDepositMajor: z.coerce.number().min(0).optional(),
  bedrooms: z.coerce.number().min(0).max(12),
  bathrooms: z.coerce.number().min(0).max(12),
  furnishing: z.string().trim().optional(),
  powerBackupKva: z.coerce.number().min(0).optional(),
  lockInMonths: z.coerce.number().min(0).optional(),
  plotFsi: z.string().trim().optional(),
  facing: z.string().trim().optional(),
  amenities: z.array(z.string()).optional(),
  description: z.string().trim().optional(),
  images: z.array(z.string()).optional(),
  documents: z.array(z.string()).optional(),
  ownerName: z.string().trim().min(2, 'Owner or broker name required'),
  phone: z.string().trim().min(8, 'Valid mobile number required'),
  ownerEmail: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  otpCode: z.string().trim().optional(),
  reraOrMandateRef: z.string().trim().optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Accept verification & DPDP terms' }),
  }),
});

export type PublicPostPropertyValues = z.infer<typeof publicPostPropertySchema>;

export const publicBrokerApplicationSchema = z.object({
  companyName: z.string().trim().min(2, 'Firm or agency name required'),
  contactName: z.string().trim().min(2, 'Primary contact name required'),
  phone: z.string().trim().min(8, 'Valid phone required'),
  email: z.string().trim().email('Valid email required'),
  city: z.string().trim().min(2, 'Operating city required'),
  reraAgentNumber: z.string().trim().min(4, 'RERA Agent registration ID required'),
  panOrGstin: z.string().trim().min(10, 'PAN or GSTIN required for TDS compliance'),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Confirm KYC verification terms' }),
  }),
});

export type PublicBrokerApplicationValues = z.infer<typeof publicBrokerApplicationSchema>;
