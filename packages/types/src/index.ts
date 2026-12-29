import type { components, paths } from './generated';

export type { components, paths };
export type * from './uae';
export type * from './enterprise';
import type { PropertyMediaAssetDto, RfpDto } from './enterprise';

export type HealthResponse = components['schemas']['HealthResponseDto'];
export type TenantSummary = components['schemas']['TenantSummaryDto'];
export type UserSession = components['schemas']['UserSessionDto'];
export type SessionContext = components['schemas']['SessionContextDto'];
export type DashboardKpi = components['schemas']['DashboardKpiDto'];
export type DashboardPipelineCount = components['schemas']['DashboardPipelineCountDto'];
export type DashboardTaskItem = components['schemas']['DashboardTaskItemDto'];
export type DashboardSummary = components['schemas']['DashboardSummaryDto'];
export type PublicSiteHealth = components['schemas']['PublicSiteHealthDto'];

export type TenantModuleKey =
  | 'module.builder'
  | 'module.brokerage'
  | 'module.rental'
  | 'module.commercial'
  | 'module.partners'
  | 'module.website'
  | 'module.postsales'
  | 'module.uae';

export type DashboardPersona =
  | 'agent'
  | 'manager'
  | 'admin'
  | 'accounts'
  | 'content_editor'
  | 'partner';

export type DataScope = 'own' | 'team' | 'project' | 'business_unit' | 'tenant';

export type PipelineStageKey =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'site_visit'
  | 'negotiation'
  | 'booked'
  | 'lost';

export type LeadTemperature = 'hot' | 'warm' | 'cold';

export type InventoryStatus =
  | 'available'
  | 'held'
  | 'under_offer'
  | 'booked'
  | 'sold'
  | 'rented';

export type TrustBadgeKey = 'active' | 'verified' | 'rera_registered';

export type PublishStatus = 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published';

export type SlaStatus = 'on_track' | 'at_risk' | 'sla_warning' | 'breached';

export type PublicPropertyVariant = 'builder_unit' | 'resale' | 'rental' | 'commercial' | 'land';

export type PublicTransactionType = 'Buy' | 'Rent';

export type PublicLocale = 'en' | 'ar' | 'hi' | 'bn';

export interface PublicMenuItemDto {
  label: string;
  href: string;
  children?: PublicMenuItemDto[];
}

export interface PublicHeroPriceRangeDto {
  label: string;
  minMinor: number;
  maxMinor: number;
}

export interface PublicHeroDto {
  headline: string;
  subheadline: string;
  imageUrl: string;
  imageAlt: string;
  featuredPropertyLabel: string;
  featuredPropertyHref: string;
  locations: string[];
  propertyTypes: { value: 'all' | PublicPropertyVariant; label: string }[];
  priceRanges: PublicHeroPriceRangeDto[];
}

export interface PublicListingSpecDto {
  label: string;
  value: string;
}

export interface PublicNeighborhoodHighlightDto {
  category: string;
  name: string;
  distance: string;
}

export interface PublicAdvisorDto {
  slug?: string;
  name: string;
  role: string;
  reraId?: string;
}

export interface PublicListingDto {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  variant: PublicPropertyVariant;
  variantLabel: string;
  transaction: PublicTransactionType;
  status: InventoryStatus;
  verified: boolean;
  reraRegistered: boolean;
  reraNumber?: string;
  locality: string;
  localitySlug?: string;
  city: string;
  citySlug?: string;
  projectSlug?: string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  priceMinor: number;
  pricePerSqFtMinor?: number;
  isPerMonth: boolean;
  depositMonths?: number;
  furnishing?: string;
  possessionLabel: string;
  amenities?: string[];
  isFeatured?: boolean;
  isTrending?: boolean;
  addedAt?: string;
  pincode?: string;
  heroImageUrl: string;
  heroImageAlt: string;
  galleryImages: { url: string; alt: string; caption: string }[];
  mediaAssets?: PropertyMediaAssetDto[];
  isOffPlan?: boolean;
  marketSource?: 'direct' | 'developer' | 'secondary' | 'provider';
  currency?: string;
  description: string;
  specs: PublicListingSpecDto[];
  neighborhoodHighlights: PublicNeighborhoodHighlightDto[];
  mapX: number;
  mapY: number;
  advisor: PublicAdvisorDto;
}

export interface PublicProjectUnitTypeDto {
  config: string;
  carpetAreaSqFt: number;
  priceMinor: number;
  availableCount: number;
}

export interface PublicProjectMilestoneDto {
  date: string;
  stage: string;
  percentComplete: number;
  summary: string;
}

export interface PublicProjectDto {
  id: string;
  slug: string;
  name: string;
  developer: string;
  city: string;
  citySlug: string;
  locality: string;
  localitySlug: string;
  launchStatus: 'New Launch' | 'Under Construction' | 'Ready to Move';
  possessionDate: string;
  reraNumber: string;
  reraValidUntil: string;
  startingPriceMinor: number;
  endingPriceMinor: number;
  towersCount: number;
  totalUnits: number;
  availableUnits: number;
  description: string;
  heroImageUrl: string;
  heroImageAlt: string;
  galleryImages: { url: string; alt: string; caption: string }[];
  unitTypes: PublicProjectUnitTypeDto[];
  floorPlans: { title: string; config: string; areaSqFt: number; imageUrl: string }[];
  constructionMilestones: PublicProjectMilestoneDto[];
  amenities: string[];
  offers: string[];
  brochureCode: string;
  advisor: PublicAdvisorDto;
}

export interface PublicAgentDto {
  id: string;
  slug: string;
  name: string;
  role: string;
  city: string;
  reraId: string;
  experienceYears: number;
  languages: string[];
  specialties: string[];
  bio: string;
  avatarInitials: string;
  verified: boolean;
}

export interface PublicBlogPostDto {
  id: string;
  slug: string;
  category: string;
  categorySlug: string;
  title: string;
  excerpt: string;
  body: string[];
  authorName: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  imageUrl: string;
  imageAlt: string;
}

export interface PublicFaqItemDto {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

export interface PublicTestimonialDto {
  id: string;
  clientName: string;
  clientRole: string;
  city: string;
  projectTitle: string;
  projectSlug: string;
  rating: number;
  quote: string;
}

export interface PublicLegalSectionDto {
  heading: string;
  paragraphs: string[];
}

export interface PublicLegalPageDto {
  slug:
    | 'privacy-policy'
    | 'terms-and-conditions'
    | 'disclaimer'
    | 'rera-disclosure'
    | 'cookie-policy'
    | 'refund-cancellation-policy'
    | 'grievance';
  title: string;
  version: string;
  effectiveDate: string;
  summary: string;
  sections: PublicLegalSectionDto[];
}

export interface PublicOfficeDto {
  city: string;
  name: string;
  address: string;
  hours: string;
  phone: string;
  email: string;
  mapLabel: string;
}

export interface PublicCitySummaryDto {
  slug: string;
  name: string;
  tagline: string;
  avgPricePerSqFtMinor: number;
  topLocalities: { slug: string; name: string; highlight: string }[];
}

export interface PublicCareerRoleDto {
  id: string;
  title: string;
  department: string;
  city: string;
  type: string;
  summary: string;
}

export interface PublicAboutDto {
  headline: string;
  lead: string;
  storyParagraphs: string[];
  stats: { label: string; value: string }[];
  leadership: { name: string; role: string; bio: string }[];
  recognitions: string[];
}

export interface PublicLocaleCopyDto {
  browseCta: string;
  exploreCta: string;
  postPropertyCta: string;
  whatsappCta: string;
  callAdvisorCta: string;
}

export interface PublicPortalBundleDto {
  siteName: string;
  tagline: string;
  whatsappNumber: string;
  supportPhone: string;
  announcement: {
    text: string;
    href: string;
    ctaLabel: string;
  };
  seo: {
    title: string;
    description: string;
    canonicalUrl: string;
  };
  headerMenus: PublicMenuItemDto[];
  moreMenus: PublicMenuItemDto[];
  footerColumns: {
    heading: string;
    links: PublicMenuItemDto[];
  }[];
  legalNotice: string;
  hero: PublicHeroDto;
  sections: {
    listingsHeading: string;
    listingsLead: string;
    projectsHeading: string;
    projectsLead: string;
    journalHeading: string;
    journalLead: string;
    testimonialsHeading: string;
    testimonialsLead: string;
    faqsHeading: string;
    faqsLead: string;
  };
  localeCopy: Partial<Record<PublicLocale, PublicLocaleCopyDto>> & { en: PublicLocaleCopyDto };
  currency?: string;
  defaultMarket?: string;
  publishedRfps?: RfpDto[];
  homepageSections?: PublicHomepageSectionConfigDto[];
  listings: PublicListingDto[];
  projects: PublicProjectDto[];
  agents: PublicAgentDto[];
  blogPosts: PublicBlogPostDto[];
  faqs: PublicFaqItemDto[];
  testimonials: PublicTestimonialDto[];
  legalPages: PublicLegalPageDto[];
  offices: PublicOfficeDto[];
  cities: PublicCitySummaryDto[];
  careers: PublicCareerRoleDto[];
  about: PublicAboutDto;
  grievanceOfficer: {
    name: string;
    designation: string;
    email: string;
    phone: string;
    officeAddress: string;
    responseSla: string;
  };
}

export interface PublicEnquiryPayloadDto {
  propertyId?: string;
  propertyTitle?: string;
  projectSlug?: string;
  formKind?: 'enquiry' | 'site_visit' | 'brochure' | 'contact' | 'nri' | 'grievance' | 'career';
  name: string;
  phone: string;
  email?: string;
  preferredDate?: string;
  preferredSlot?: string;
  city?: string;
  requestType?: string;
  message?: string;
  consentAccepted: boolean;
}

export interface PublicEnquiryReceiptDto {
  referenceId: string;
  submittedAt: string;
  assignedAdvisorName: string;
  message: string;
  routedLeadId?: string;
}

export type OwnerSubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'pending_review'
  | 'verification_in_progress'
  | 'more_info_required'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'temporarily_unavailable'
  | 'sold'
  | 'rented'
  | 'expired'
  | 'archived';

export interface OwnerPropertySubmissionDto {
  id: string;
  trackingCode: string;
  submitterRole: 'Owner' | 'Broker';
  purpose: 'sell' | 'rent' | 'lease';
  propertyCategory: 'residential' | 'commercial' | 'land';
  variant: PublicPropertyVariant;
  title: string;
  address: string;
  locality: string;
  city: string;
  pincode: string;
  areaSqFt: number;
  priceMinor: number;
  securityDepositMinor?: number;
  bedrooms?: number;
  bathrooms?: number;
  furnishing?: string;
  powerBackupKva?: number;
  lockInMonths?: number;
  plotFsi?: string;
  facing?: string;
  amenities: string[];
  description: string;
  images: string[];
  documents: string[];
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  otpVerified: boolean;
  consentAccepted: boolean;
  status: OwnerSubmissionStatus;
  duplicateFlag: boolean;
  duplicateMatchTitle?: string;
  assignedInspector: string;
  reviewNotes: string;
  correctionRequestReason?: string;
  rejectedReason?: string;
  approvedListingId?: string;
  validityDays: number;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPostPropertyPayloadDto {
  submitterRole: 'Owner' | 'Broker';
  variant: PublicPropertyVariant;
  transaction: PublicTransactionType;
  purpose?: 'sell' | 'rent' | 'lease';
  propertyCategory?: 'residential' | 'commercial' | 'land';
  title: string;
  address?: string;
  city: string;
  locality: string;
  pincode?: string;
  areaSqFt: number;
  priceMajor: number;
  securityDepositMajor?: number;
  bedrooms: number;
  bathrooms: number;
  furnishing?: string;
  powerBackupKva?: number;
  lockInMonths?: number;
  plotFsi?: string;
  facing?: string;
  amenities?: string[];
  description?: string;
  images?: string[];
  documents?: string[];
  ownerName: string;
  phone: string;
  ownerEmail?: string;
  otpCode?: string;
  reraOrMandateRef?: string;
  consentAccepted: boolean;
}

export interface PublicListingSearchQueryDto {
  q?: string;
  city?: string;
  locality?: string;
  transaction?: 'All' | PublicTransactionType;
  variant?: 'all' | PublicPropertyVariant;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  bedrooms?: number;
  bathrooms?: number;
  minAreaSqFt?: number;
  maxAreaSqFt?: number;
  furnishing?: string;
  amenity?: string;
  possession?: string;
  reraOnly?: boolean;
  verifiedOnly?: boolean;
  status?: InventoryStatus | 'all';
  sort?: 'relevance' | 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface PublicListingSearchResultDto {
  items: PublicListingDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  cityCounts: Record<string, number>;
}

export interface PublicLocationSuggestionDto {
  id: string;
  kind: 'city' | 'locality' | 'project' | 'landmark' | 'pincode';
  label: string;
  sublabel: string;
  city: string;
  locality?: string;
  count: number;
}

export interface PublicHomepageSectionConfigDto {
  id: string;
  key: 'featured' | 'trending' | 'localities' | 'projects' | 'recent' | 'categories' | 'sell_cta' | 'agents' | 'journal' | 'testimonials' | 'faqs';
  title: string;
  visible: boolean;
  order: number;
  startsAt?: string;
  endsAt?: string;
}

export interface PublicBrokerApplicationPayloadDto {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  reraAgentNumber: string;
  panOrGstin: string;
  consentAccepted: boolean;
}

export interface PublicCustomerSessionDto {
  loggedIn: boolean;
  phone: string;
  name: string;
  email: string;
  preferredCity: string;
  consentMarketing: boolean;
  consentWhatsApp: boolean;
}

export interface PublicCustomerAccountDto {
  session: PublicCustomerSessionDto;
  shortlistedIds: string[];
  savedSearches: {
    id: string;
    label: string;
    city: string;
    transaction: 'Buy' | 'Rent';
    maxBudgetMinor: number;
    frequency: 'Daily' | 'Weekly';
  }[];
  enquiries: {
    id: string;
    propertyTitle: string;
    submittedAt: string;
    status: string;
    advisorName: string;
  }[];
  visits: {
    id: string;
    propertyTitle: string;
    scheduledAt: string;
    slot: string;
    agentName: string;
    status: 'Confirmed' | 'Rescheduled' | 'Cancelled';
  }[];
  documents: {
    id: string;
    title: string;
    category: string;
    sharedAt: string;
    fileSize: string;
  }[];
  payments: {
    id: string;
    milestone: string;
    dueDate: string;
    amountMinor: number;
    status: 'Paid' | 'Due' | 'Upcoming';
    receiptNumber?: string;
  }[];
}
