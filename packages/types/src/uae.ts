export type UaeLocale = 'en' | 'ar';
export type UaeTransaction = 'buy' | 'rent';
export type UaePropertyType = 'ready' | 'off_plan';
export type UaeContactChannel = 'phone' | 'email' | 'whatsapp';
export type UaeBuyerStage = 'new' | 'contacted' | 'qualified' | 'lost';
export type UaeInvestorStage = 'research' | 'qualified' | 'presented' | 'won' | 'closed';
export type UaeSourceKind = 'developer' | 'secondary' | 'provider';

export interface UaeFilters {
  transaction?: UaeTransaction;
  propertyType?: UaePropertyType;
  community?: string;
  bedrooms?: number;
  maxPriceAed?: number;
}

export interface UaeDiscoveryInput extends UaeFilters {
  query?: string;
  page?: number;
}

export interface UaeCatalogueListing {
  id: string;
  title: string;
  titleAr: string | null;
  community: string;
  communityAr: string | null;
  description: string;
  descriptionAr: string | null;
  transaction: UaeTransaction;
  propertyType: UaePropertyType;
  priceAed: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  imageUrl: string | null;
  permitNumber: string | null;
  madmounUrl: string | null;
  madmounQrUrl: string | null;
}

interface UaePagination {
  page: number;
  pageSize: number;
  total: number;
}

export interface UaeDiscoveryResult extends UaePagination {
  items: UaeCatalogueListing[];
  filters: UaeFilters;
  interpretation: 'filters' | 'rules' | 'model';
}

export interface UaeEnquiryInput {
  requestId: string;
  name: string;
  phone: string;
  email?: string;
  contactChannel: UaeContactChannel;
  locale: UaeLocale;
  consentAccepted: boolean;
  requirements?: UaeFilters;
  listingId?: string;
  viewingAt?: string;
}

export interface UaeEnquiryReceipt {
  reference: string;
  receivedAt: string;
}

export interface UaeSourceInput {
  code: string;
  name: string;
  kind: UaeSourceKind;
  termsRef: string;
}

export interface UaeSource extends UaeSourceInput {
  id: string;
  disabledAt: string | null;
  lastSyncAt: string | null;
}

export interface UaeInventoryRow extends UaeCatalogueListing {
  sourceId: string;
  externalId: string;
  sourceUpdatedAt: string;
  permitExpiresAt: string | null;
  publishStatus: 'published' | 'draft' | 'unpublished';
  status: 'available' | 'held' | 'sold' | 'rented' | 'withdrawn';
}

export interface UaeInventory extends UaePagination {
  publicTotal: number;
  sources: UaeSource[];
  rows: UaeInventoryRow[];
}

export interface UaeInventoryUpdateResult {
  created: number;
  updated: number;
  ignored: number;
}

export interface UaeViewingUpdate {
  status: 'scheduled' | 'cancelled' | 'completed';
  scheduledAt?: string;
}

export interface UaeViewing {
  id: string;
  status: UaeViewingUpdate['status'] | 'requested';
  scheduledAt: string;
  agentName: string;
  uaeNotices?: { scheduledAt: string; status: 'sending' | 'accepted' | 'unconfirmed' }[];
}

export interface UaeBuyer {
  id: string;
  requirements: UaeFilters;
  contactChannel: UaeContactChannel;
  noticeVersion: string;
  consentAt: string;
  scoreReasons: string[];
  lead: {
    name: string;
    phone: string;
    email: string;
    projectName: string;
    stage: UaeBuyerStage;
    score: 'cold' | 'warm' | 'hot';
    scorePoints: number;
    ownerName: string;
    nextFollowUpAt: string;
    lostReason: string | null;
    siteVisits: UaeViewing[];
  };
}

export interface UaeBuyers extends UaePagination {
  rows: UaeBuyer[];
  open: number;
  viewingRequests: number;
}

export interface UaeInvestorInput {
  investorName: string;
  evidenceUrl: string;
  mandate: string;
  budgetAed?: number;
  horizonMonths?: number;
  listingId?: string;
}

export interface UaeInvestorUpdate extends UaeInvestorInput {
  stage: UaeInvestorStage;
}

export interface UaeInvestor extends Omit<
  UaeInvestorUpdate,
  'budgetAed' | 'horizonMonths' | 'listingId'
> {
  id: string;
  budgetAed: number | null;
  horizonMonths: number | null;
  listingId: string | null;
  score: number;
  updatedAt: string;
}

export interface UaeInvestors extends UaePagination {
  rows: UaeInvestor[];
  stages: Partial<Record<UaeInvestorStage, number>>;
}

export interface UaeMatchedListing extends UaeCatalogueListing {
  fitScore: number;
  matchReasons: string[];
}

export interface UaeBuyerMatchResult {
  buyerId: string;
  aiScore: number;
  intentSummary: string;
  matches: UaeMatchedListing[];
  suggestedReply: string;
}

export interface UaeConversationMessage {
  id: string;
  sender: 'buyer' | 'ai_agent' | 'adviser';
  body: string;
  channel: 'whatsapp' | 'email' | 'internal';
  providerMessageId: string | null;
  createdAt: string;
}

export interface UaeConversation {
  id: string;
  leadId: string | null;
  phone: string;
  customerName: string;
  locale: UaeLocale;
  channel: 'whatsapp' | 'web' | 'email';
  status: 'ai_active' | 'human_handoff' | 'closed' | 'opted_out';
  aiScore: number;
  intentSummary: string | null;
  assignedTo: string | null;
  lastInboundAt: string | null;
  windowExpiresAt: string | null;
  windowOpen24h: boolean;
  optedOutAt: string | null;
  updatedAt: string;
  messages: UaeConversationMessage[];
}

export interface UaeConversations extends UaePagination {
  rows: UaeConversation[];
  aiActiveCount: number;
  handoffCount: number;
  windowOpenCount: number;
}

export type UaeFeedProvider = 'developer_feed' | 'property_finder' | 'bayut';
export type UaeExternalCrmProvider = 'propspace' | 'hubspot' | 'webhook';

export interface UaeConnectorStatus {
  code: string;
  name: string;
  category: 'inventory_feed' | 'crm_sync' | 'messaging' | 'compliance';
  configured: boolean;
  mode: 'live' | 'sandbox';
  details: string;
}

export interface UaeConnectorRun {
  id: string;
  connectorCode: string;
  direction: 'inbound_inventory' | 'outbound_crm';
  status: 'success' | 'partial' | 'failed';
  summary: string;
  recordsCount: number;
  triggeredBy: string;
  createdAt: string;
}

export interface UaeConnectorsOverview {
  connectors: UaeConnectorStatus[];
  runs: UaeConnectorRun[];
}

export interface UaeInvestorMatchResult {
  investorId: string;
  score: number;
  diligenceChecklist: string[];
  matches: UaeMatchedListing[];
}

export interface UaeAnalyticsSummary {
  publishedStockCount: number;
  totalStockCount: number;
  expiringPermitsSoonCount: number;
  buyersTotal: number;
  buyersHotCount: number;
  buyersWarmCount: number;
  buyersColdCount: number;
  avgBuyerScore: number;
  requestedViewingsCount: number;
  scheduledViewingsCount: number;
  investorOpportunitiesCount: number;
  investorMandateTotalAed: number;
  aiActiveConversationsCount: number;
  humanHandoffConversationsCount: number;
  openWhatsappWindowCount: number;
  recentSyncRunsCount: number;
}
