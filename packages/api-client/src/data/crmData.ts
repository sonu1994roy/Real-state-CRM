import type { LeadTemperature, PipelineStageKey, SlaStatus } from '@propcrm/types';

export type ContactRoleType =
  | 'buyer'
  | 'seller'
  | 'owner'
  | 'tenant'
  | 'landlord'
  | 'broker'
  | 'investor';

export interface CrmUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  team: string;
  dataScope: 'own' | 'team' | 'project' | 'business_unit' | 'tenant';
  active: boolean;
  blockedAt?: string;
  blockedReason?: string;
  lastLoginAt?: string;
  targetMinor: number;
  achievedMinor: number;
}

export interface CrmContactRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  country: string;
  isNri: boolean;
  roles: ContactRoleType[];
  organization?: string;
  linkedLeadsCount: number;
  consentVersion: string;
  createdAt: string;
}

export interface CrmLeadRecord {
  id: string;
  contactId: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  campaign: string;
  utmSource: string;
  utmCampaign: string;
  pipeline: 'builder_sale' | 'resale_buyer' | 'seller_owner' | 'rental' | 'commercial';
  projectId?: string;
  projectName: string;
  unitType: string;
  budgetMinor: number;
  currency: string;
  buyingTimeline: string;
  isNri: boolean;
  country: string;
  stage: PipelineStageKey;
  score: LeadTemperature;
  scorePoints: number;
  slaStatus: SlaStatus;
  ownerId: string;
  ownerName: string;
  tags: string[];
  lastContactedAt: string;
  nextFollowUpAt: string;
  createdAt: string;
}

export interface CrmActivityRecord {
  id: string;
  leadId: string;
  leadName: string;
  type: 'call' | 'whatsapp' | 'stage_change' | 'visit' | 'note' | 'system';
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface CrmTaskRecord {
  id: string;
  leadId: string;
  leadName: string;
  title: string;
  type: 'call' | 'follow_up' | 'visit_prep' | 'document';
  dueAt: string;
  window: 'overdue' | 'today' | 'upcoming' | 'completed';
  priority: 'High' | 'Medium' | 'Low';
  assignee: string;
}

export interface CrmSiteVisitRecord {
  id: string;
  leadId: string;
  leadName: string;
  projectName: string;
  scheduledAt: string;
  agentName: string;
  pickupLocation: string;
  status: 'scheduled' | 'completed' | 'rescheduled' | 'no_show';
  feedback?: string;
}

export interface CrmConversationRecord {
  id: string;
  leadId: string;
  contactName: string;
  phone: string;
  channel: 'WhatsApp' | 'SMS' | 'Email';
  assignedTo: string;
  windowOpen24h: boolean;
  optInStatus: 'opted_in' | 'opted_out';
  unreadCount: number;
  lastMessageAt: string;
  lastMessagePreview: string;
  messages: {
    id: string;
    sender: 'customer' | 'agent' | 'bot';
    authorName: string;
    body: string;
    timestamp: string;
    isInternalNote?: boolean;
  }[];
}

export const MOCK_USERS: CrmUserRecord[] = [
  { id: 'USR-01', name: 'Vikramaditya Sen', email: 'vikram@apexhorizon.in', phone: '+91 98300 10001', role: 'Super Admin', team: 'Executive', dataScope: 'tenant', active: true, targetMinor: 0, achievedMinor: 0 },
  { id: 'USR-02', name: 'Ananya Chatterjee', email: 'ananya@apexhorizon.in', phone: '+91 98300 10002', role: 'Content Editor', team: 'Digital & CMS', dataScope: 'tenant', active: true, targetMinor: 0, achievedMinor: 0 },
  { id: 'USR-03', name: 'Meera Iyer', email: 'meera@apexhorizon.in', phone: '+91 98300 10003', role: 'Accounts Lead', team: 'Finance', dataScope: 'tenant', active: true, targetMinor: 0, achievedMinor: 0 },
  { id: 'USR-04', name: 'Priya Nair', email: 'priya@apexhorizon.in', phone: '+91 98450 20004', role: 'Sales Manager', team: 'South Luxury', dataScope: 'team', active: true, targetMinor: 25000000000, achievedMinor: 18400000000 },
  { id: 'USR-05', name: 'Rohan Kulkarni', email: 'rohan@apexhorizon.in', phone: '+91 98450 20005', role: 'Sales Agent', team: 'South Luxury', dataScope: 'own', active: true, targetMinor: 8000000000, achievedMinor: 6400000000 },
  { id: 'USR-06', name: 'Kabir Mehta', email: 'kabir@apexhorizon.in', phone: '+91 98200 20006', role: 'Sales Agent', team: 'South Luxury', dataScope: 'own', active: true, targetMinor: 8000000000, achievedMinor: 5200000000 },
  { id: 'USR-07', name: 'Sonia Deshmukh', email: 'sonia@apexhorizon.in', phone: '+91 98200 20007', role: 'Sales Manager', team: 'NRI Desk', dataScope: 'team', active: true, targetMinor: 20000000000, achievedMinor: 16200000000 },
  { id: 'USR-08', name: 'Devika Rao', email: 'devika@apexhorizon.in', phone: '+91 98450 20008', role: 'Sales Agent', team: 'NRI Desk', dataScope: 'own', active: true, targetMinor: 9000000000, achievedMinor: 7850000000 },
  { id: 'USR-09', name: 'Ritesh Bose', email: 'ritesh@apexhorizon.in', phone: '+91 98300 20009', role: 'Marketing Lead', team: 'Growth', dataScope: 'tenant', active: true, targetMinor: 0, achievedMinor: 0 },
  { id: 'USR-10', name: 'Neha Verma', email: 'neha@apexhorizon.in', phone: '+91 98110 20010', role: 'Admin', team: 'Operations', dataScope: 'tenant', active: true, targetMinor: 0, achievedMinor: 0 },
  { id: 'USR-11', name: 'Arjun Malhotra', email: 'arjun@bridgecapital.in', phone: '+91 98100 30011', role: 'Channel Partner', team: 'Partner Network', dataScope: 'own', active: true, targetMinor: 6000000000, achievedMinor: 4500000000 },
  { id: 'USR-12', name: 'Farhan Siddiqui', email: 'farhan@apexhorizon.in', phone: '+91 98450 20012', role: 'Sales Agent', team: 'Brokerage Resale', dataScope: 'own', active: false, blockedAt: '2026-12-10T09:00:00Z', blockedReason: 'Offboarding & access review hold', targetMinor: 5000000000, achievedMinor: 1200000000 },
];

export const MOCK_CONTACTS: CrmContactRecord[] = [
  { id: 'CNT-01', name: 'Rahul Menon', phone: '+971 50 123 4821', email: 'rahul.menon@example.com', city: 'Bengaluru', country: 'UAE', isNri: true, roles: ['buyer', 'investor'], organization: 'Emirates Tech Holdings', linkedLeadsCount: 2, consentVersion: 'DPDP-v1.2', createdAt: '2026-12-02T09:10:00Z' },
  { id: 'CNT-02', name: 'Sneha Kapoor', phone: '+91 98112 44019', email: 'sneha.kapoor@example.com', city: 'Bengaluru', country: 'India', isNri: false, roles: ['buyer', 'seller'], linkedLeadsCount: 2, consentVersion: 'DPDP-v1.2', createdAt: '2026-12-03T11:20:00Z' },
  { id: 'CNT-03', name: 'Dr. Arvind Ghosh', phone: '+91 98301 55920', email: 'arvind.ghosh@example.com', city: 'Kolkata', country: 'India', isNri: false, roles: ['owner', 'landlord'], linkedLeadsCount: 1, consentVersion: 'DPDP-v1.2', createdAt: '2026-11-28T14:00:00Z' },
  { id: 'CNT-04', name: 'Meenakshi Iyer', phone: '+65 9123 7781', email: 'meenakshi@example.sg', city: 'Bengaluru', country: 'Singapore', isNri: true, roles: ['investor'], linkedLeadsCount: 1, consentVersion: 'DPDP-v1.2', createdAt: '2026-12-06T08:15:00Z' },
  { id: 'CNT-05', name: 'Arjun Malhotra', phone: '+91 98100 30011', email: 'arjun@bridgecapital.in', city: 'Mumbai', country: 'India', isNri: false, roles: ['broker'], organization: 'BridgeCapital Realty', linkedLeadsCount: 6, consentVersion: 'DPDP-v1.2', createdAt: '2026-11-15T10:00:00Z' },
  { id: 'CNT-06', name: 'Riya Bannerjee', phone: '+91 98312 88210', email: 'riya.b@example.com', city: 'Kolkata', country: 'India', isNri: false, roles: ['tenant'], linkedLeadsCount: 1, consentVersion: 'DPDP-v1.2', createdAt: '2026-12-10T16:30:00Z' },
];

export const MOCK_LEADS: CrmLeadRecord[] = [
  {
    id: 'LD-1001',
    contactId: 'CNT-01',
    name: 'Rahul Menon',
    phone: '+971 50 123 4821',
    email: 'rahul.menon@example.com',
    source: 'Meta Ads',
    campaign: 'NRI Tower B Launch',
    utmSource: 'facebook',
    utmCampaign: 'nri_q4_launch',
    pipeline: 'builder_sale',
    projectId: 'PRJ-01',
    projectName: 'Apex Horizon Towers',
    unitType: '3 BHK',
    budgetMinor: 1850000000,
    currency: 'INR',
    buyingTimeline: '1-3 months',
    isNri: true,
    country: 'UAE',
    stage: 'qualified',
    score: 'hot',
    scorePoints: 88,
    slaStatus: 'on_track',
    ownerId: 'USR-04',
    ownerName: 'Priya Nair',
    tags: ['NRI', 'Tower B', 'Pre-approved Loan'],
    lastContactedAt: '2026-12-15T09:15:00Z',
    nextFollowUpAt: '2026-12-15T19:00:00+05:30',
    createdAt: '2026-12-10T02:14:00Z',
  },
  {
    id: 'LD-1002',
    contactId: 'CNT-02',
    name: 'Sneha Kapoor',
    phone: '+91 98112 44019',
    email: 'sneha.kapoor@example.com',
    source: 'Website',
    campaign: 'Whitefield Villas SEO',
    utmSource: 'google_organic',
    utmCampaign: 'whitefield_villas',
    pipeline: 'builder_sale',
    projectId: 'PRJ-02',
    projectName: 'Horizon Emerald Villas',
    unitType: '4 BHK Villa',
    budgetMinor: 3400000000,
    currency: 'INR',
    buyingTimeline: 'Immediate',
    isNri: false,
    country: 'India',
    stage: 'site_visit',
    score: 'hot',
    scorePoints: 92,
    slaStatus: 'on_track',
    ownerId: 'USR-05',
    ownerName: 'Rohan Kulkarni',
    tags: ['Corner Plot', 'Weekend Visit'],
    lastContactedAt: '2026-12-14T15:30:00Z',
    nextFollowUpAt: '2026-12-16T10:30:00+05:30',
    createdAt: '2026-12-11T08:05:00Z',
  },
  {
    id: 'LD-1003',
    contactId: 'CNT-04',
    name: 'Meenakshi Iyer',
    phone: '+65 9123 7781',
    email: 'meenakshi@example.sg',
    source: '99acres',
    campaign: 'Salt Lake Skyway',
    utmSource: '99acres',
    utmCampaign: 'kolkata_skyway',
    pipeline: 'builder_sale',
    projectId: 'PRJ-03',
    projectName: 'Salt Lake Skyway',
    unitType: '3 BHK',
    budgetMinor: 1450000000,
    currency: 'INR',
    buyingTimeline: '3-6 months',
    isNri: true,
    country: 'Singapore',
    stage: 'new',
    score: 'warm',
    scorePoints: 64,
    slaStatus: 'breached',
    ownerId: 'USR-08',
    ownerName: 'Devika Rao',
    tags: ['NRI', 'SLA Alert'],
    lastContactedAt: '2026-12-14T11:00:00Z',
    nextFollowUpAt: '2026-12-15T15:30:00+05:30',
    createdAt: '2026-12-15T06:20:00Z',
  },
  {
    id: 'LD-1004',
    contactId: 'CNT-02',
    name: 'Siddharth Malhotra',
    phone: '+91 99001 77412',
    email: 'siddharth.m@example.com',
    source: 'Channel Partner',
    campaign: 'BridgeCapital Referral',
    utmSource: 'partner',
    utmCampaign: 'bridge_q4',
    pipeline: 'resale_buyer',
    projectId: 'PRJ-01',
    projectName: 'Indiranagar 100ft Resale',
    unitType: '3 BHK Resale',
    budgetMinor: 2250000000,
    currency: 'INR',
    buyingTimeline: '1-3 months',
    isNri: false,
    country: 'India',
    stage: 'negotiation',
    score: 'hot',
    scorePoints: 86,
    slaStatus: 'on_track',
    ownerId: 'USR-04',
    ownerName: 'Priya Nair',
    tags: ['Partner Protected 90d', 'Mandate Verified'],
    lastContactedAt: '2026-12-15T10:40:00Z',
    nextFollowUpAt: '2026-12-16T14:00:00+05:30',
    createdAt: '2026-12-04T12:15:00Z',
  },
  {
    id: 'LD-1005',
    contactId: 'CNT-06',
    name: 'Riya Bannerjee',
    phone: '+91 98312 88210',
    email: 'riya.b@example.com',
    source: 'Housing.com',
    campaign: 'Park Street Rentals',
    utmSource: 'housing',
    utmCampaign: 'rental_dec',
    pipeline: 'rental',
    projectName: 'Park Street Executive Flat',
    unitType: '2 BHK Furnished',
    budgetMinor: 6500000,
    currency: 'INR',
    buyingTimeline: 'Immediate',
    isNri: false,
    country: 'India',
    stage: 'contacted',
    score: 'warm',
    scorePoints: 58,
    slaStatus: 'at_risk',
    ownerId: 'USR-06',
    ownerName: 'Kabir Mehta',
    tags: ['Corporate Lease'],
    lastContactedAt: '2026-12-14T18:00:00Z',
    nextFollowUpAt: '2026-12-15T17:00:00+05:30',
    createdAt: '2026-12-13T10:10:00Z',
  },
  {
    id: 'LD-1006',
    contactId: 'CNT-03',
    name: 'Vikramjit Das',
    phone: '+91 98305 11920',
    email: 'vikramjit@example.com',
    source: 'Google Ads',
    campaign: 'Apex Horizon Booked',
    utmSource: 'google_ads',
    utmCampaign: 'brand_search',
    pipeline: 'builder_sale',
    projectId: 'PRJ-01',
    projectName: 'Apex Horizon Towers',
    unitType: '3 BHK',
    budgetMinor: 1920000000,
    currency: 'INR',
    buyingTimeline: 'Booked',
    isNri: false,
    country: 'India',
    stage: 'booked',
    score: 'hot',
    scorePoints: 98,
    slaStatus: 'on_track',
    ownerId: 'USR-05',
    ownerName: 'Rohan Kulkarni',
    tags: ['Unit A-1402', 'Token Paid'],
    lastContactedAt: '2026-12-14T16:20:00Z',
    nextFollowUpAt: '2026-12-20T11:00:00+05:30',
    createdAt: '2026-11-22T09:00:00Z',
  },
  {
    id: 'LD-1007',
    contactId: 'CNT-03',
    name: 'Karan Johar (Investor)',
    phone: '+91 98209 33102',
    email: 'karan.inv@example.com',
    source: 'Expo QR',
    campaign: 'Mumbai Property Expo',
    utmSource: 'expo_qr',
    utmCampaign: 'mumbai_2026',
    pipeline: 'commercial',
    projectId: 'PRJ-04',
    projectName: 'BKC Trade Plaza',
    unitType: 'Grade-A Office 2400 sqft',
    budgetMinor: 4800000000,
    currency: 'INR',
    buyingTimeline: '6+ months',
    isNri: false,
    country: 'India',
    stage: 'lost',
    score: 'cold',
    scorePoints: 28,
    slaStatus: 'on_track',
    ownerId: 'USR-06',
    ownerName: 'Kabir Mehta',
    tags: ['Lost: Budget Gap'],
    lastContactedAt: '2026-12-08T12:00:00Z',
    nextFollowUpAt: '2027-01-10T10:00:00+05:30',
    createdAt: '2026-11-30T11:00:00Z',
  },
];

export const MOCK_ACTIVITIES: CrmActivityRecord[] = [
  { id: 'ACT-01', leadId: 'LD-1001', leadName: 'Rahul Menon', type: 'whatsapp', title: 'Sent Tower B 3 BHK Floor Plans', description: 'Delivered via approved WhatsApp template `brochure_tower_b`.', actor: 'Priya Nair', timestamp: '2026-12-15 10:15' },
  { id: 'ACT-02', leadId: 'LD-1001', leadName: 'Rahul Menon', type: 'call', title: 'Outbound Discovery Call (8m 40s)', description: 'Confirmed ₹1.85 Cr budget, prefers east-facing 12th floor.', actor: 'Priya Nair', timestamp: '2026-12-14 19:20' },
  { id: 'ACT-03', leadId: 'LD-1002', leadName: 'Sneha Kapoor', type: 'visit', title: 'Site Visit Scheduled for Horizon Emerald Villas', description: 'Saturday 10:30 AM slot assigned to Rohan Kulkarni.', actor: 'Rohan Kulkarni', timestamp: '2026-12-14 15:30' },
  { id: 'ACT-04', leadId: 'LD-1004', leadName: 'Siddharth Malhotra', type: 'stage_change', title: 'Moved to Negotiation', description: 'Offer submitted at ₹2.18 Cr against ₹2.25 Cr ask; mandate verified.', actor: 'Priya Nair', timestamp: '2026-12-15 10:40' },
  { id: 'ACT-05', leadId: 'LD-1003', leadName: 'Meenakshi Iyer', type: 'system', title: '15m SLA Breach Alert Sent', description: 'Escalated to Sales Manager Sonia Deshmukh.', actor: 'SLA Engine', timestamp: '2026-12-15 06:36' },
];

export const MOCK_TASKS: CrmTaskRecord[] = [
  { id: 'TSK-01', leadId: 'LD-1001', leadName: 'Rahul Menon', title: 'Dubai evening callback — review Unit B-1204 cost sheet', type: 'call', dueAt: '2026-12-15 19:00', window: 'today', priority: 'High', assignee: 'Priya Nair' },
  { id: 'TSK-02', leadId: 'LD-1003', leadName: 'Meenakshi Iyer', title: 'First response call (SLA breached >15m)', type: 'call', dueAt: '2026-12-15 06:35', window: 'overdue', priority: 'High', assignee: 'Devika Rao' },
  { id: 'TSK-03', leadId: 'LD-1002', leadName: 'Sneha Kapoor', title: 'Prepare villa specification booklet & site gate pass', type: 'visit_prep', dueAt: '2026-12-16 09:30', window: 'upcoming', priority: 'Medium', assignee: 'Rohan Kulkarni' },
  { id: 'TSK-04', leadId: 'LD-1006', leadName: 'Vikramjit Das', title: 'Collect PAN & KYC for Unit A-1402 allotment letter', type: 'document', dueAt: '2026-12-15 17:30', window: 'today', priority: 'High', assignee: 'Rohan Kulkarni' },
];

export const MOCK_SITE_VISITS: CrmSiteVisitRecord[] = [
  { id: 'VST-01', leadId: 'LD-1002', leadName: 'Sneha Kapoor', projectName: 'Horizon Emerald Villas', scheduledAt: '2026-12-16 10:30', agentName: 'Rohan Kulkarni', pickupLocation: 'Whitefield Main Gate', status: 'scheduled' },
  { id: 'VST-02', leadId: 'LD-1004', leadName: 'Siddharth Malhotra', projectName: 'Indiranagar 100ft Resale', scheduledAt: '2026-12-14 16:00', agentName: 'Priya Nair', pickupLocation: 'Property Site', status: 'completed', feedback: 'Liked natural light; negotiating ₹2.18 Cr offer.' },
  { id: 'VST-03', leadId: 'LD-1001', leadName: 'Rahul Menon', projectName: 'Apex Horizon Towers (Virtual 360)', scheduledAt: '2026-12-17 18:00', agentName: 'Priya Nair', pickupLocation: 'Zoom / Virtual Tour', status: 'scheduled' },
  { id: 'VST-04', leadId: 'LD-1005', leadName: 'Riya Bannerjee', projectName: 'Park Street Executive Flat', scheduledAt: '2026-12-15 15:00', agentName: 'Kabir Mehta', pickupLocation: 'Park Street Metro', status: 'rescheduled', feedback: 'Moved to Friday 4 PM per tenant request.' },
];

export const MOCK_CONVERSATIONS: CrmConversationRecord[] = [
  {
    id: 'CNV-01',
    leadId: 'LD-1001',
    contactName: 'Rahul Menon',
    phone: '+971 50 123 4821',
    channel: 'WhatsApp',
    assignedTo: 'Priya Nair',
    windowOpen24h: true,
    optInStatus: 'opted_in',
    unreadCount: 1,
    lastMessageAt: '10:18 AM',
    lastMessagePreview: 'Thanks Priya, please share Tower B 12th floor facing details.',
    messages: [
      { id: 'M1', sender: 'bot', authorName: 'PropCRM Assistant', body: 'Hello Rahul! Thank you for enquiring about Apex Horizon Towers. Priya Nair is assisting you.', timestamp: '10:02 AM' },
      { id: 'M2', sender: 'agent', authorName: 'Priya Nair', body: 'Hi Rahul, sharing the 3 BHK (1,780 sq.ft.) Tower B brochure and floor plan PDF.', timestamp: '10:15 AM' },
      { id: 'M3', sender: 'agent', authorName: 'Priya Nair', body: 'Internal note: Prefers NRI home loan via HDFC Dubai desk.', timestamp: '10:16 AM', isInternalNote: true },
      { id: 'M4', sender: 'customer', authorName: 'Rahul Menon', body: 'Thanks Priya, please share Tower B 12th floor facing details.', timestamp: '10:18 AM' },
    ],
  },
  {
    id: 'CNV-02',
    leadId: 'LD-1002',
    contactName: 'Sneha Kapoor',
    phone: '+91 98112 44019',
    channel: 'WhatsApp',
    assignedTo: 'Rohan Kulkarni',
    windowOpen24h: false,
    optInStatus: 'opted_in',
    unreadCount: 0,
    lastMessageAt: 'Yesterday',
    lastMessagePreview: 'Confirmed for Saturday 10:30 AM site visit.',
    messages: [
      { id: 'M5', sender: 'agent', authorName: 'Rohan Kulkarni', body: 'Hi Sneha, your visit for Horizon Emerald Villas is confirmed for Saturday 10:30 AM.', timestamp: 'Yesterday 3:35 PM' },
      { id: 'M6', sender: 'customer', authorName: 'Sneha Kapoor', body: 'Confirmed for Saturday 10:30 AM site visit.', timestamp: 'Yesterday 3:42 PM' },
    ],
  },
  {
    id: 'CNV-03',
    leadId: 'LD-1007',
    contactName: 'Karan Johar',
    phone: '+91 98209 33102',
    channel: 'WhatsApp',
    assignedTo: 'Kabir Mehta',
    windowOpen24h: false,
    optInStatus: 'opted_out',
    unreadCount: 0,
    lastMessageAt: '08 Dec',
    lastMessagePreview: 'STOP',
    messages: [
      { id: 'M7', sender: 'customer', authorName: 'Karan Johar', body: 'STOP', timestamp: '08 Dec 12:04 PM' },
    ],
  },
];
