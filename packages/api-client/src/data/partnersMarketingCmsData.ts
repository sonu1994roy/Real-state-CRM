import type { PublishStatus } from '@propcrm/types';

export interface PartnerRecord {
  id: string;
  companyName: string;
  contactName: string;
  phone: string;
  reraAgentNumber: string;
  kycStatus: 'approved' | 'pending' | 'rejected';
  activeLeadsCount: number;
  closedDealsCount: number;
  commissionSlab: string;
}

export interface PartnerLeadRecord {
  id: string;
  partnerName: string;
  buyerName: string;
  buyerPhone: string;
  projectName: string;
  registeredAt: string;
  protectionExpiresAt: string;
  conflictStatus: 'protected' | 'conflict_review';
  stage: string;
}

export interface CommissionRecord {
  id: string;
  partnerName: string;
  bookingId: string;
  projectName: string;
  dealValueMinor: number;
  ratePercent: number;
  grossCommissionMinor: number;
  tdsMinor: number;
  netPayableMinor: number;
  status: 'accrued' | 'approved' | 'paid';
}

export interface PayoutRecord {
  id: string;
  partnerName: string;
  invoiceNumber: string;
  grossMinor: number;
  tdsMinor: number;
  netMinor: number;
  status: 'pending_approval' | 'approved' | 'disbursed';
  scheduledDate: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  channel: 'Meta Ads' | 'Google Ads' | '99acres' | 'MagicBricks' | 'Expo QR';
  spendMinor: number;
  leadsCount: number;
  visitsCount: number;
  bookingsCount: number;
  cplMinor: number;
  status: 'active' | 'paused';
}

export interface SourceRecord {
  id: string;
  name: string;
  method: 'Webhook' | 'Email Parser' | 'Portal API' | 'Manual / QR';
  leadsLast30d: number;
  dedupeRatePercent: number;
  health: 'healthy' | 'warning';
}

export interface AutomationSequenceRecord {
  id: string;
  name: string;
  trigger: string;
  stopCondition: string;
  active: boolean;
  enrolledCount: number;
  steps: { dayOffset: number; channel: string; templateName: string }[];
}

export interface MessageTemplateRecord {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'SMS' | 'Email';
  category: 'Utility' | 'Marketing' | 'Authentication';
  approvalStatus: 'approved' | 'pending';
  bodyPreview: string;
}

export interface WebsitePageRecord {
  id: string;
  title: string;
  slug: string;
  status: PublishStatus;
  version: number;
  updatedBy: string;
  updatedAt: string;
  sections: { id: string; type: string; heading: string; summary: string }[];
}

export interface MediaAssetRecord {
  id: string;
  fileName: string;
  folder: 'Projects' | 'Floor Plans' | 'Brochures' | 'Blog';
  mimeType: string;
  sizeLabel: string;
  altText: string;
  usedInCount: number;
}

export interface WebsiteMenuRecord {
  id: string;
  location: 'Header' | 'Footer' | 'Mobile';
  label: string;
  targetSlug: string;
  order: number;
}

export interface BlogFaqRecord {
  id: string;
  kind: 'Article' | 'FAQ' | 'Testimonial';
  title: string;
  category: string;
  status: PublishStatus;
  author: string;
}

export interface SeoRedirectRecord {
  id: string;
  fromPath: string;
  toPath: string;
  code: 301 | 302;
  canonicalSet: boolean;
}

export interface FormSubmissionRecord {
  id: string;
  formName: string;
  visitorName: string;
  phone: string;
  utmCampaign: string;
  consentVersion: string;
  routedLeadId: string;
  spamFlag: boolean;
  submittedAt: string;
}

export interface RoleMatrixRow {
  roleName: string;
  dataScope: string;
  leads: string;
  inventory: string;
  bookings: string;
  website: string;
  auditExport: string;
}

export interface IntegrationRecord {
  id: string;
  provider: string;
  category: 'Messaging' | 'Ad Leads' | 'Portal' | 'Telephony' | 'Storage';
  status: 'connected' | 'sandbox_mock' | 'action_required';
  lastSyncAt: string;
}

export interface ComplianceItemRecord {
  id: string;
  framework: 'RERA' | 'DPDP' | 'GST / TDS';
  subject: string;
  referenceId: string;
  validUntilOrDue: string;
  status: 'compliant' | 'expiring_soon' | 'action_required';
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  entity: string;
  details: string;
  timestamp: string;
}

export const MOCK_PARTNERS: PartnerRecord[] = [
  { id: 'PRT-01', companyName: 'BridgeCapital Realty', contactName: 'Arjun Malhotra', phone: '+91 98100 30011', reraAgentNumber: 'PRM/KA/RERA/AGT/2025/0921', kycStatus: 'approved', activeLeadsCount: 19, closedDealsCount: 4, commissionSlab: '2.0% Base / 2.5% > ₹5 Cr' },
  { id: 'PRT-02', companyName: 'EastBay Property Advisors', contactName: 'Sanjay Banerjee', phone: '+91 98300 77410', reraAgentNumber: 'WBRERA/A/KOL/2025/00381', kycStatus: 'approved', activeLeadsCount: 11, closedDealsCount: 2, commissionSlab: '2.0% Flat' },
  { id: 'PRT-03', companyName: 'NRI Wealth Estates', contactName: 'Tariq Al-Mansoor', phone: '+971 55 881 2093', reraAgentNumber: 'Pending Verification', kycStatus: 'pending', activeLeadsCount: 3, closedDealsCount: 0, commissionSlab: '1.75% Intro' },
];

export const MOCK_PARTNER_LEADS: PartnerLeadRecord[] = [
  { id: 'PLD-01', partnerName: 'BridgeCapital Realty', buyerName: 'Siddharth Malhotra', buyerPhone: '+91 99001 77412', projectName: 'Apex Horizon Towers', registeredAt: '2026-12-04', protectionExpiresAt: '2027-03-04', conflictStatus: 'protected', stage: 'Negotiation' },
  { id: 'PLD-02', partnerName: 'EastBay Property Advisors', buyerName: 'Meenakshi Iyer', buyerPhone: '+65 9123 7781', projectName: 'Salt Lake Skyway', registeredAt: '2026-12-15', protectionExpiresAt: '2027-03-15', conflictStatus: 'conflict_review', stage: 'Portal Dedupe Hold' },
];

export const MOCK_COMMISSIONS: CommissionRecord[] = [
  { id: 'COM-01', partnerName: 'BridgeCapital Realty', bookingId: 'BKG-202', projectName: 'Apex Horizon Towers', dealValueMinor: 2685000000, ratePercent: 2.0, grossCommissionMinor: 53700000, tdsMinor: 2685000, netPayableMinor: 51015000, status: 'approved' },
  { id: 'COM-02', partnerName: 'EastBay Property Advisors', bookingId: 'BKG-180', projectName: 'Salt Lake Skyway', dealValueMinor: 1420000000, ratePercent: 2.0, grossCommissionMinor: 28400000, tdsMinor: 1420000, netPayableMinor: 26980000, status: 'paid' },
];

export const MOCK_PAYOUTS: PayoutRecord[] = [
  { id: 'PAY-01', partnerName: 'BridgeCapital Realty', invoiceNumber: 'INV-BC-2026-112', grossMinor: 53700000, tdsMinor: 2685000, netMinor: 51015000, status: 'pending_approval', scheduledDate: '2026-12-25' },
  { id: 'PAY-02', partnerName: 'EastBay Property Advisors', invoiceNumber: 'INV-EB-2026-084', grossMinor: 28400000, tdsMinor: 1420000, netMinor: 26980000, status: 'disbursed', scheduledDate: '2026-12-05' },
];

export const MOCK_CAMPAIGNS: CampaignRecord[] = [
  { id: 'CMP-01', name: 'NRI Tower B Launch', channel: 'Meta Ads', spendMinor: 42000000, leadsCount: 148, visitsCount: 24, bookingsCount: 5, cplMinor: 283784, status: 'active' },
  { id: 'CMP-02', name: 'Whitefield Luxury Search', channel: 'Google Ads', spendMinor: 38000000, leadsCount: 94, visitsCount: 31, bookingsCount: 6, cplMinor: 404255, status: 'active' },
  { id: 'CMP-03', name: 'Salt Lake Skyway Featured', channel: '99acres', spendMinor: 21000000, leadsCount: 82, visitsCount: 16, bookingsCount: 2, cplMinor: 256098, status: 'active' },
  { id: 'CMP-04', name: 'Mumbai NRI Property Expo', channel: 'Expo QR', spendMinor: 65000000, leadsCount: 112, visitsCount: 19, bookingsCount: 3, cplMinor: 580357, status: 'paused' },
];

export const MOCK_SOURCES: SourceRecord[] = [
  { id: 'SRC-01', name: 'Public Website Forms', method: 'Webhook', leadsLast30d: 164, dedupeRatePercent: 14, health: 'healthy' },
  { id: 'SRC-02', name: 'Meta Lead Ads', method: 'Webhook', leadsLast30d: 148, dedupeRatePercent: 9, health: 'healthy' },
  { id: 'SRC-03', name: '99acres & MagicBricks', method: 'Email Parser', leadsLast30d: 135, dedupeRatePercent: 22, health: 'healthy' },
  { id: 'SRC-04', name: 'Housing.com Feed', method: 'Portal API', leadsLast30d: 68, dedupeRatePercent: 18, health: 'warning' },
];

export const MOCK_AUTOMATIONS: AutomationSequenceRecord[] = [
  {
    id: 'AUT-01',
    name: 'New NRI Lead Nurture (30-Day)',
    trigger: 'Lead Created (isNri = true)',
    stopCondition: 'Buyer replies, books site visit, or marked Lost',
    active: true,
    enrolledCount: 62,
    steps: [
      { dayOffset: 0, channel: 'WhatsApp', templateName: 'welcome_nri_instant' },
      { dayOffset: 1, channel: 'WhatsApp', templateName: 'brochure_tower_b' },
      { dayOffset: 7, channel: 'Email', templateName: 'nri_loan_faq_guide' },
      { dayOffset: 30, channel: 'WhatsApp', templateName: 'virtual_tour_invite' },
    ],
  },
  {
    id: 'AUT-02',
    name: 'Post Site-Visit Feedback & Cost Sheet',
    trigger: 'Site Visit Status -> Completed',
    stopCondition: 'Booking requested or marked Lost',
    active: true,
    enrolledCount: 28,
    steps: [
      { dayOffset: 0, channel: 'WhatsApp', templateName: 'visit_thank_you' },
      { dayOffset: 2, channel: 'Task', templateName: 'Agent Call: Share Cost Sheet' },
    ],
  },
];

export const MOCK_TEMPLATES: MessageTemplateRecord[] = [
  { id: 'TPL-01', name: 'welcome_nri_instant', channel: 'WhatsApp', category: 'Utility', approvalStatus: 'approved', bodyPreview: 'Hello {{name}}, thank you for exploring {{project}}. Your dedicated advisor {{agent}} will connect shortly.' },
  { id: 'TPL-02', name: 'brochure_tower_b', channel: 'WhatsApp', category: 'Marketing', approvalStatus: 'approved', bodyPreview: 'Hi {{name}}, attached is the Tower B floor plan & RERA disclosure for {{project}}.' },
  { id: 'TPL-03', name: 'visit_reminder_2h', channel: 'SMS', category: 'Utility', approvalStatus: 'approved', bodyPreview: 'Reminder: Your PropCRM site visit at {{project}} is scheduled in 2 hours.' },
];

export const MOCK_WEBSITE_PAGES: WebsitePageRecord[] = [
  {
    id: 'PG-01',
    title: 'Home Page',
    slug: '/',
    status: 'published',
    version: 14,
    updatedBy: 'Ananya Chatterjee',
    updatedAt: '2026-12-15 09:30',
    sections: [
      { id: 'SEC-1', type: 'hero', heading: 'Find RERA-Verified Homes & Direct Builder Projects', summary: 'Buy / Rent / Projects search bar with city selector' },
      { id: 'SEC-2', type: 'listing-carousel', heading: 'Featured New Launches', summary: '4 published builder projects synced from Inventory' },
      { id: 'SEC-3', type: 'grid', heading: 'Popular Localities & Price Per Sq.Ft.', summary: 'Whitefield, Sarjapur, Salt Lake, BKC' },
      { id: 'SEC-4', type: 'testimonial', heading: 'Verified Buyer Stories', summary: '3 approved customer reviews' },
      { id: 'SEC-5', type: 'faq', heading: 'RERA, Home Loan & NRI Buying FAQs', summary: '6 published FAQs with schema.org markup' },
    ],
  },
  {
    id: 'PG-02',
    title: 'NRI Investment Desk',
    slug: '/nri-desk',
    status: 'in_review',
    version: 3,
    updatedBy: 'Ananya Chatterjee',
    updatedAt: '2026-12-14 18:10',
    sections: [
      { id: 'SEC-6', type: 'hero', heading: 'Invest in Indian Real Estate from UAE, Singapore & UK', summary: 'Virtual 360 tours + FEMA/NRI loan advisory' },
      { id: 'SEC-7', type: 'cta', heading: 'Book a Video Site Tour', summary: 'Enquiry form routed to NRI Desk' },
    ],
  },
  {
    id: 'PG-03',
    title: 'RERA Disclosures & Legal',
    slug: '/legal/rera-disclosures',
    status: 'published',
    version: 5,
    updatedBy: 'Neha Verma',
    updatedAt: '2026-12-10 14:00',
    sections: [
      { id: 'SEC-8', type: 'text', heading: 'State RERA Registration Numbers & Validity', summary: 'Karnataka, West Bengal, Maharashtra disclosures' },
    ],
  },
];

export const MOCK_MEDIA_ASSETS: MediaAssetRecord[] = [
  { id: 'MED-01', fileName: 'apex-horizon-aerial-hero.webp', folder: 'Projects', mimeType: 'image/webp', sizeLabel: '340 KB', altText: 'Apex Horizon Towers Whitefield exterior elevation', usedInCount: 4 },
  { id: 'MED-02', fileName: 'tower-b-3bhk-floorplan.pdf', folder: 'Floor Plans', mimeType: 'application/pdf', sizeLabel: '1.8 MB', altText: 'Tower B 3 BHK 1780 sqft unit floor plan', usedInCount: 2 },
  { id: 'MED-03', fileName: 'emerald-villas-clubhouse.webp', folder: 'Projects', mimeType: 'image/webp', sizeLabel: '295 KB', altText: 'Horizon Emerald Villas landscaped clubhouse courtyard', usedInCount: 3 },
];

export const MOCK_WEBSITE_MENUS: WebsiteMenuRecord[] = [
  { id: 'MNU-01', location: 'Header', label: 'Buy', targetSlug: '/search?type=sale', order: 1 },
  { id: 'MNU-02', location: 'Header', label: 'Rent', targetSlug: '/search?type=rent', order: 2 },
  { id: 'MNU-03', location: 'Header', label: 'New Projects', targetSlug: '/projects', order: 3 },
  { id: 'MNU-04', location: 'Footer', label: 'RERA Disclosures', targetSlug: '/legal/rera-disclosures', order: 1 },
];

export const MOCK_BLOG_FAQS: BlogFaqRecord[] = [
  { id: 'BLG-01', kind: 'Article', title: 'Whitefield Metro Phase 2 Price Appreciation Outlook 2027', category: 'Market Insights', status: 'published', author: 'Ananya Chatterjee' },
  { id: 'BLG-02', kind: 'FAQ', title: 'How does 48-hour unit reservation work on PropCRM?', category: 'Booking Process', status: 'published', author: 'Neha Verma' },
  { id: 'BLG-03', kind: 'Testimonial', title: 'Smooth Dubai-to-Bengaluru purchase — Rahul & Meera', category: 'NRI Buyers', status: 'approved', author: 'Priya Nair' },
];

export const MOCK_SEO_REDIRECTS: SeoRedirectRecord[] = [
  { id: 'SEO-01', fromPath: '/projects/horizon-phase-1', toPath: '/projects/apex-horizon-towers', code: 301, canonicalSet: true },
  { id: 'SEO-02', fromPath: '/kolkata-flats', toPath: '/buy/flats-for-sale-in-salt-lake-kolkata', code: 301, canonicalSet: true },
];

export const MOCK_FORM_SUBMISSIONS: FormSubmissionRecord[] = [
  { id: 'FRM-01', formName: 'Project Brochure Gate', visitorName: 'Sneha Kapoor', phone: '+91 98112 44019', utmCampaign: 'whitefield_villas', consentVersion: 'DPDP-v1.2', routedLeadId: 'LD-1002', spamFlag: false, submittedAt: '2026-12-11 08:05' },
  { id: 'FRM-02', formName: 'Callback Request', visitorName: 'Bot Probe 99', phone: '+91 00000 00000', utmCampaign: 'none', consentVersion: 'none', routedLeadId: 'Blocked', spamFlag: true, submittedAt: '2026-12-15 04:12' },
];

export const MOCK_ROLES_MATRIX: RoleMatrixRow[] = [
  { roleName: 'Super Admin', dataScope: 'Tenant', leads: 'All + Export', inventory: 'Full + Approve', bookings: 'Full + Refund', website: 'Publish + Settings', auditExport: 'Yes' },
  { roleName: 'Sales Manager', dataScope: 'Team', leads: 'Team + Reassign', inventory: 'Read + Hold Approve', bookings: 'Request + 2% Disc.', website: 'None', auditExport: 'Team Only' },
  { roleName: 'Sales Agent', dataScope: 'Own', leads: 'Own Only (Masked)', inventory: 'Read + Request Hold', bookings: 'Request Only', website: 'None', auditExport: 'No' },
  { roleName: 'Content Editor', dataScope: 'Tenant', leads: 'None', inventory: 'Read Published', bookings: 'None', website: 'Draft & Submit Review', auditExport: 'No' },
  { roleName: 'Channel Partner', dataScope: 'Own', leads: 'Own Partner Leads', inventory: 'Read Published', bookings: 'View Own Deals', website: 'None', auditExport: 'No' },
];

export const MOCK_INTEGRATIONS: IntegrationRecord[] = [
  { id: 'INT-01', provider: 'Meta WhatsApp Cloud API', category: 'Messaging', status: 'sandbox_mock', lastSyncAt: '2026-12-15 10:18' },
  { id: 'INT-02', provider: 'Meta Lead Ads Webhook', category: 'Ad Leads', status: 'connected', lastSyncAt: '2026-12-15 10:12' },
  { id: 'INT-03', provider: '99acres / MagicBricks Parser', category: 'Portal', status: 'connected', lastSyncAt: '2026-12-15 09:55' },
  { id: 'INT-04', provider: 'S3 / MinIO Media Storage', category: 'Storage', status: 'sandbox_mock', lastSyncAt: '2026-12-15 08:00' },
];

export const MOCK_COMPLIANCE: ComplianceItemRecord[] = [
  { id: 'CMP-R1', framework: 'RERA', subject: 'Apex Horizon Towers Project Registration', referenceId: 'PRM/KA/RERA/1251/446/PR/202501', validUntilOrDue: '2028-12-31', status: 'compliant' },
  { id: 'CMP-R2', framework: 'RERA', subject: 'NRI Wealth Estates Agent RERA', referenceId: 'Pending Renewal', validUntilOrDue: '2026-12-22', status: 'action_required' },
  { id: 'CMP-D1', framework: 'DPDP', subject: 'Website & CRM Consent Notice v1.2', referenceId: 'DPDP-v1.2', validUntilOrDue: 'Active', status: 'compliant' },
  { id: 'CMP-D2', framework: 'DPDP', subject: 'Data Erasure Request #PRV-2026-04', referenceId: 'PRV-2026-04', validUntilOrDue: '2026-12-19', status: 'expiring_soon' },
];

export const MOCK_AUDIT_LOGS: AuditLogRecord[] = [
  { id: 'AUD-901', actor: 'Priya Nair', action: 'unit.hold.created', entity: 'Unit B-1202', details: 'Placed 48h hold for Rahul Menon (LD-1001).', timestamp: '2026-12-15 10:15:22' },
  { id: 'AUD-902', actor: 'Ananya Chatterjee', action: 'website.page.published', entity: 'Home Page (v14)', details: 'Approved & published hero update; triggered ISR revalidation.', timestamp: '2026-12-15 09:30:11' },
  { id: 'AUD-903', actor: 'Vikramaditya Sen', action: 'tenant.module.updated', entity: 'module.partners', details: 'Enabled Channel Partners & Commission tracking.', timestamp: '2026-12-14 17:44:05' },
  { id: 'AUD-904', actor: 'System', action: 'listing.unpublished', entity: 'LST-05 (Koramangala Villa)', details: 'Mandate MND-03 expired; listing moved to draft.', timestamp: '2026-12-01 00:05:00' },
];
