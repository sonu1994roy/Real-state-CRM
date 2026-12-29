import type {
  InventoryStatus,
  OwnerPropertySubmissionDto,
  PublishStatus,
} from '@propcrm/types';

export interface ProjectRecord {
  id: string;
  name: string;
  city: string;
  locality: string;
  reraNumber: string;
  reraValidUntil: string;
  possessionDate: string;
  towersCount: number;
  totalUnits: number;
  availableUnits: number;
  startingPriceMinor: number;
  publishStatus: PublishStatus;
  amenities: string[];
}

export interface UnitRecord {
  id: string;
  projectId: string;
  projectName: string;
  tower: string;
  floor: number;
  unitNumber: string;
  configuration: string;
  carpetAreaSqFt: number;
  facing: string;
  basePriceMinor: number;
  status: InventoryStatus;
  heldByLead?: string;
  holdExpiresAt?: string;
}

export interface PropertyListingRecord {
  id: string;
  title: string;
  type: 'builder_unit' | 'resale' | 'rental' | 'commercial' | 'land';
  transaction: 'Sale' | 'Rent' | 'Lease';
  city: string;
  locality: string;
  configuration: string;
  areaSqFt: number;
  priceMinor: number;
  currency?: string;
  isOffPlan?: boolean;
  marketSource?: 'direct' | 'developer' | 'secondary' | 'provider';
  mandateStatus: 'active' | 'expired' | 'not_required';
  verified: boolean;
  reraNumber?: string;
  bedrooms?: number;
  bathrooms?: number;
  furnishing?: string;
  depositMonths?: number;
  status?: InventoryStatus;
  publishStatus: PublishStatus;
  ownerName: string;
  lastCheckedAt: string;
}

export interface OwnerRecord {
  id: string;
  contactId: string;
  name: string;
  phone: string;
  city: string;
  propertiesCount: number;
  activeMandatesCount: number;
  kycStatus: 'verified' | 'pending';
}

export interface MandateRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  ownerName: string;
  type: 'sale' | 'rent' | 'lease';
  exclusive: boolean;
  commissionLabel: string;
  startDate: string;
  expiryDate: string;
  status: 'active' | 'draft' | 'expired' | 'terminated';
}

export interface VerificationRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  ownerName: string;
  checklistScore: string;
  inspector: string;
  lastAvailableConfirmed: string;
  status: 'verified' | 'due_check' | 'stale_unpublished';
}

export interface BookingRecord {
  id: string;
  leadId: string;
  customerName: string;
  unitId: string;
  unitLabel: string;
  projectName: string;
  totalValueMinor: number;
  tokenPaidMinor: number;
  discountPercent: number;
  stage: 'booking_requested' | 'approved' | 'token_received' | 'agreement' | 'handover' | 'cancelled';
  bookedAt: string;
}

export interface CollectionRecord {
  id: string;
  bookingId: string;
  customerName: string;
  unitLabel: string;
  milestone: string;
  dueDate: string;
  amountDueMinor: number;
  amountPaidMinor: number;
  receiptNumber?: string;
  status: 'paid' | 'due' | 'overdue';
}

export interface CostSheetRecord {
  id: string;
  unitLabel: string;
  projectName: string;
  customerName: string;
  basePriceMinor: number;
  floorRiseMinor: number;
  plcMinor: number;
  gstMinor: number;
  totalMinor: number;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  bookingId: string;
  customerName: string;
  unitLabel: string;
  reason: string;
  paidMinor: number;
  deductionMinor: number;
  netRefundMinor: number;
  approvalStatus: 'pending_manager' | 'pending_accounts' | 'processed';
}

export interface HandoverRecord {
  id: string;
  bookingId: string;
  customerName: string;
  unitLabel: string;
  snagStatus: 'cleared' | 'open_snags';
  duesCleared: boolean;
  possessionDate: string;
  status: 'ready' | 'handed_over' | 'in_progress';
}

export interface SupportTicketRecord {
  id: string;
  customerName: string;
  unitLabel: string;
  category: 'Plumbing' | 'Electrical' | 'Documentation' | 'Billing';
  subject: string;
  priority: 'High' | 'Medium' | 'Low';
  slaDue: string;
  status: 'open' | 'in_progress' | 'resolved';
}

export const MOCK_PROJECTS: ProjectRecord[] = [
  { id: 'PRJ-01', name: 'Apex Horizon Towers', city: 'Bengaluru', locality: 'Whitefield', reraNumber: 'PRM/KA/RERA/1251/446/PR/202501', reraValidUntil: '2028-12-31', possessionDate: 'Dec 2027', towersCount: 3, totalUnits: 120, availableUnits: 46, startingPriceMinor: 1450000000, publishStatus: 'published', amenities: ['Clubhouse', 'EV Charging', 'Pool', 'Co-working Lounge'] },
  { id: 'PRJ-02', name: 'Horizon Emerald Villas', city: 'Bengaluru', locality: 'Sarjapur Road', reraNumber: 'PRM/KA/RERA/1251/446/PR/202514', reraValidUntil: '2027-09-30', possessionDate: 'Mar 2027', towersCount: 1, totalUnits: 42, availableUnits: 14, startingPriceMinor: 3100000000, publishStatus: 'published', amenities: ['Private Garden', 'Solar Roof', '24x7 Security'] },
  { id: 'PRJ-03', name: 'Salt Lake Skyway', city: 'Kolkata', locality: 'Salt Lake Sector V', reraNumber: 'WBRERA/P/NOR/2025/001122', reraValidUntil: '2029-03-31', possessionDate: 'Jun 2028', towersCount: 2, totalUnits: 96, availableUnits: 52, startingPriceMinor: 1120000000, publishStatus: 'published', amenities: ['Metro Walk', 'Sky Deck', 'Gym'] },
  { id: 'PRJ-04', name: 'BKC Trade Plaza', city: 'Mumbai', locality: 'Bandra Kurla Complex', reraNumber: 'P51800054109', reraValidUntil: '2028-06-30', possessionDate: 'Ready to Move', towersCount: 1, totalUnits: 64, availableUnits: 19, startingPriceMinor: 4200000000, publishStatus: 'approved', amenities: ['LEED Gold', 'Automated Parking', 'Helipad Access'] },
  { id: 'PRJ-05', name: 'New Town Crest', city: 'Kolkata', locality: 'Action Area II', reraNumber: 'WBRERA/P/NOR/2026/000491', reraValidUntil: '2029-12-31', possessionDate: 'Sep 2029', towersCount: 2, totalUnits: 80, availableUnits: 64, startingPriceMinor: 780000000, publishStatus: 'in_review', amenities: ['Central Park', 'Kids Play Zone'] },
];

export const MOCK_UNITS: UnitRecord[] = [
  { id: 'UNT-B1201', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 12, unitNumber: 'B-1201', configuration: '3 BHK', carpetAreaSqFt: 1420, facing: 'East', basePriceMinor: 1820000000, status: 'available' },
  { id: 'UNT-B1202', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 12, unitNumber: 'B-1202', configuration: '3 BHK', carpetAreaSqFt: 1460, facing: 'North', basePriceMinor: 1880000000, status: 'held', heldByLead: 'Rahul Menon', holdExpiresAt: '2026-12-17 10:15' },
  { id: 'UNT-B1203', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 12, unitNumber: 'B-1203', configuration: '2 BHK', carpetAreaSqFt: 1080, facing: 'West', basePriceMinor: 1380000000, status: 'booked' },
  { id: 'UNT-B1204', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 12, unitNumber: 'B-1204', configuration: '4 BHK', carpetAreaSqFt: 1980, facing: 'East', basePriceMinor: 2540000000, status: 'available' },
  { id: 'UNT-B1101', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 11, unitNumber: 'B-1101', configuration: '3 BHK', carpetAreaSqFt: 1420, facing: 'East', basePriceMinor: 1800000000, status: 'sold' },
  { id: 'UNT-B1102', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 11, unitNumber: 'B-1102', configuration: '3 BHK', carpetAreaSqFt: 1460, facing: 'North', basePriceMinor: 1860000000, status: 'available' },
  { id: 'UNT-B1103', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 11, unitNumber: 'B-1103', configuration: '2 BHK', carpetAreaSqFt: 1080, facing: 'West', basePriceMinor: 1360000000, status: 'booked' },
  { id: 'UNT-B1104', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 11, unitNumber: 'B-1104', configuration: '4 BHK', carpetAreaSqFt: 1980, facing: 'East', basePriceMinor: 2510000000, status: 'held', heldByLead: 'Aarav Sen', holdExpiresAt: '2026-12-16 18:00' },
  { id: 'UNT-B1001', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 10, unitNumber: 'B-1001', configuration: '3 BHK', carpetAreaSqFt: 1420, facing: 'East', basePriceMinor: 1780000000, status: 'available' },
  { id: 'UNT-B1002', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 10, unitNumber: 'B-1002', configuration: '3 BHK', carpetAreaSqFt: 1460, facing: 'North', basePriceMinor: 1840000000, status: 'sold' },
  { id: 'UNT-B1003', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 10, unitNumber: 'B-1003', configuration: '2 BHK', carpetAreaSqFt: 1080, facing: 'West', basePriceMinor: 1340000000, status: 'available' },
  { id: 'UNT-B1004', projectId: 'PRJ-01', projectName: 'Apex Horizon Towers', tower: 'Tower B', floor: 10, unitNumber: 'B-1004', configuration: '4 BHK', carpetAreaSqFt: 1980, facing: 'East', basePriceMinor: 2480000000, status: 'booked' },
];

export const MOCK_LISTINGS: PropertyListingRecord[] = [
  { id: 'LST-DXB-01', title: 'Marina Promenade 2BR Waterfront Residence', type: 'resale', transaction: 'Sale', city: 'Dubai', locality: 'Dubai Marina', configuration: '2 BHK', areaSqFt: 1420, priceMinor: 215000000, currency: 'AED', isOffPlan: false, marketSource: 'secondary', mandateStatus: 'active', verified: true, reraNumber: 'Trakheesi #71190442', publishStatus: 'published', ownerName: 'The Castle & Nest Properties LLC', lastCheckedAt: '2026-12-20' },
  { id: 'LST-DXB-02', title: 'Boulevard Point 3BR Burj View Sky Suite', type: 'builder_unit', transaction: 'Sale', city: 'Dubai', locality: 'Downtown Dubai', configuration: '3 BHK', areaSqFt: 2240, priceMinor: 495000000, currency: 'AED', isOffPlan: false, marketSource: 'developer', mandateStatus: 'not_required', verified: true, reraNumber: 'Trakheesi #71190811', publishStatus: 'published', ownerName: 'Emaar Authorised Desk', lastCheckedAt: '2026-12-20' },
  { id: 'LST-DXB-03', title: 'Dubai Hills Golfside Off-Plan Townhouse', type: 'builder_unit', transaction: 'Sale', city: 'Dubai', locality: 'Dubai Hills Estate', configuration: '4 BHK', areaSqFt: 2860, priceMinor: 385000000, currency: 'AED', isOffPlan: true, marketSource: 'developer', mandateStatus: 'not_required', verified: true, reraNumber: 'Trakheesi #71190903', publishStatus: 'published', ownerName: 'The Castle & Nest Properties LLC', lastCheckedAt: '2026-12-20' },
  { id: 'LST-DXB-04', title: 'Business Bay Canal Executive Floor (Yearly)', type: 'commercial', transaction: 'Lease', city: 'Dubai', locality: 'Business Bay', configuration: '3,100 sq.ft.', areaSqFt: 3100, priceMinor: 42000000, currency: 'AED', isOffPlan: false, marketSource: 'provider', mandateStatus: 'active', verified: true, reraNumber: 'Trakheesi #71191025', publishStatus: 'published', ownerName: 'Property Finder Sync', lastCheckedAt: '2026-12-19' },
  { id: 'LST-01', title: 'Indiranagar 100ft Road Corner 3 BHK', type: 'resale', transaction: 'Sale', city: 'Bengaluru', locality: 'Indiranagar', configuration: '3 BHK', areaSqFt: 1890, priceMinor: 2250000000, currency: 'INR', marketSource: 'secondary', mandateStatus: 'active', verified: true, publishStatus: 'published', ownerName: 'Dr. Arvind Ghosh', lastCheckedAt: '2026-12-12' },
  { id: 'LST-02', title: 'Apex Horizon Towers — Unit B-1201', type: 'builder_unit', transaction: 'Sale', city: 'Bengaluru', locality: 'Whitefield', configuration: '3 BHK', areaSqFt: 1780, priceMinor: 1820000000, currency: 'INR', marketSource: 'developer', mandateStatus: 'not_required', verified: true, reraNumber: 'PRM/KA/RERA/1251/446/PR/202501', publishStatus: 'published', ownerName: 'Apex Horizon Developers', lastCheckedAt: '2026-12-15' },
  { id: 'LST-03', title: 'Park Street Executive Furnished Suite', type: 'rental', transaction: 'Rent', city: 'Kolkata', locality: 'Park Street', configuration: '2 BHK', areaSqFt: 1240, priceMinor: 6500000, currency: 'INR', marketSource: 'direct', mandateStatus: 'active', verified: true, publishStatus: 'published', ownerName: 'Dr. Arvind Ghosh', lastCheckedAt: '2026-12-10' },
  { id: 'LST-04', title: 'BKC Trade Plaza Grade-A Office Floor', type: 'commercial', transaction: 'Lease', city: 'Mumbai', locality: 'BKC', configuration: '2,400 sq.ft.', areaSqFt: 2400, priceMinor: 48000000, currency: 'INR', marketSource: 'provider', mandateStatus: 'active', verified: true, publishStatus: 'published', ownerName: 'MetroPrime Commercial Desk', lastCheckedAt: '2026-12-11' },
  { id: 'LST-05', title: 'Koramangala 4th Block Independent Villa', type: 'resale', transaction: 'Sale', city: 'Bengaluru', locality: 'Koramangala', configuration: '4 BHK', areaSqFt: 3200, priceMinor: 4950000000, currency: 'INR', marketSource: 'secondary', mandateStatus: 'expired', verified: false, publishStatus: 'draft', ownerName: 'Sneha Kapoor', lastCheckedAt: '2026-11-18' },
];

export const MOCK_OWNERS: OwnerRecord[] = [
  { id: 'OWN-01', contactId: 'CNT-03', name: 'Dr. Arvind Ghosh', phone: '+91 98301 55920', city: 'Kolkata', propertiesCount: 2, activeMandatesCount: 2, kycStatus: 'verified' },
  { id: 'OWN-02', contactId: 'CNT-02', name: 'Sneha Kapoor', phone: '+91 98112 44019', city: 'Bengaluru', propertiesCount: 1, activeMandatesCount: 0, kycStatus: 'pending' },
];

export const MOCK_MANDATES: MandateRecord[] = [
  { id: 'MND-01', propertyId: 'LST-01', propertyTitle: 'Indiranagar 100ft Road Corner 3 BHK', ownerName: 'Dr. Arvind Ghosh', type: 'sale', exclusive: true, commissionLabel: '2.0%', startDate: '2026-10-01', expiryDate: '2027-03-31', status: 'active' },
  { id: 'MND-02', propertyId: 'LST-03', propertyTitle: 'Park Street Executive Furnished Suite', ownerName: 'Dr. Arvind Ghosh', type: 'rent', exclusive: false, commissionLabel: '1 Month Rent', startDate: '2026-11-01', expiryDate: '2027-04-30', status: 'active' },
  { id: 'MND-03', propertyId: 'LST-05', propertyTitle: 'Koramangala 4th Block Independent Villa', ownerName: 'Sneha Kapoor', type: 'sale', exclusive: true, commissionLabel: '1.5%', startDate: '2026-06-01', expiryDate: '2026-11-30', status: 'expired' },
];

export const MOCK_VERIFICATIONS: VerificationRecord[] = [
  { id: 'VER-01', propertyId: 'LST-01', propertyTitle: 'Indiranagar 100ft Road Corner 3 BHK', ownerName: 'Dr. Arvind Ghosh', checklistScore: '10/10 Checks', inspector: 'Kabir Mehta', lastAvailableConfirmed: '2026-12-12', status: 'verified' },
  { id: 'VER-02', propertyId: 'LST-05', propertyTitle: 'Koramangala 4th Block Independent Villa', ownerName: 'Sneha Kapoor', checklistScore: '6/10 Checks', inspector: 'Rohan Kulkarni', lastAvailableConfirmed: '2026-11-18', status: 'stale_unpublished' },
  { id: 'VER-03', propertyId: 'LST-03', propertyTitle: 'Park Street Executive Furnished Suite', ownerName: 'Dr. Arvind Ghosh', checklistScore: '9/10 Checks', inspector: 'Devika Rao', lastAvailableConfirmed: '2026-12-10', status: 'due_check' },
];

export const MOCK_BOOKINGS: BookingRecord[] = [
  { id: 'BKG-201', leadId: 'LD-1006', customerName: 'Vikramjit Das', unitId: 'UNT-B1203', unitLabel: 'Tower B · B-1203', projectName: 'Apex Horizon Towers', totalValueMinor: 1518000000, tokenPaidMinor: 100000000, discountPercent: 1.5, stage: 'agreement', bookedAt: '2026-12-08' },
  { id: 'BKG-202', leadId: 'LD-1004', customerName: 'Siddharth Malhotra', unitId: 'UNT-B1004', unitLabel: 'Tower B · B-1004', projectName: 'Apex Horizon Towers', totalValueMinor: 2685000000, tokenPaidMinor: 150000000, discountPercent: 2.0, stage: 'token_received', bookedAt: '2026-12-13' },
  { id: 'BKG-203', leadId: 'LD-1001', customerName: 'Rahul Menon', unitId: 'UNT-B1202', unitLabel: 'Tower B · B-1202', projectName: 'Apex Horizon Towers', totalValueMinor: 1992000000, tokenPaidMinor: 0, discountPercent: 0, stage: 'booking_requested', bookedAt: '2026-12-15' },
];

export const MOCK_COLLECTIONS: CollectionRecord[] = [
  { id: 'COL-01', bookingId: 'BKG-201', customerName: 'Vikramjit Das', unitLabel: 'Tower B · B-1203', milestone: 'Token Allotment (10%)', dueDate: '2026-12-08', amountDueMinor: 151800000, amountPaidMinor: 151800000, receiptNumber: 'RCP-2026-0891', status: 'paid' },
  { id: 'COL-02', bookingId: 'BKG-201', customerName: 'Vikramjit Das', unitLabel: 'Tower B · B-1203', milestone: 'Plinth Completion (15%)', dueDate: '2026-12-20', amountDueMinor: 227700000, amountPaidMinor: 0, status: 'due' },
  { id: 'COL-03', bookingId: 'BKG-202', customerName: 'Siddharth Malhotra', unitLabel: 'Tower B · B-1004', milestone: 'Agreement Execution (10%)', dueDate: '2026-12-10', amountDueMinor: 268500000, amountPaidMinor: 150000000, receiptNumber: 'RCP-2026-0894', status: 'overdue' },
];

export const MOCK_COST_SHEETS: CostSheetRecord[] = [
  { id: 'CS-401', unitLabel: 'Tower B · B-1202 (3 BHK)', projectName: 'Apex Horizon Towers', customerName: 'Rahul Menon', basePriceMinor: 1880000000, floorRiseMinor: 36000000, plcMinor: 25000000, gstMinor: 97050000, totalMinor: 2038050000, createdAt: '2026-12-15' },
  { id: 'CS-402', unitLabel: 'Tower B · B-1203 (2 BHK)', projectName: 'Apex Horizon Towers', customerName: 'Vikramjit Das', basePriceMinor: 1380000000, floorRiseMinor: 28000000, plcMinor: 15000000, gstMinor: 71150000, totalMinor: 1494150000, createdAt: '2026-12-08' },
];

export const MOCK_REFUNDS: RefundRecord[] = [
  { id: 'RFD-01', bookingId: 'BKG-189', customerName: 'Nikhil Rao', unitLabel: 'Tower A · A-504', reason: 'Home loan eligibility shortfall', paidMinor: 100000000, deductionMinor: 5000000, netRefundMinor: 95000000, approvalStatus: 'pending_accounts' },
];

export const MOCK_HANDOVERS: HandoverRecord[] = [
  { id: 'HND-01', bookingId: 'BKG-150', customerName: 'Anirudh Sen', unitLabel: 'BKC Plaza · Suite 402', snagStatus: 'cleared', duesCleared: true, possessionDate: '2026-12-18', status: 'ready' },
  { id: 'HND-02', bookingId: 'BKG-151', customerName: 'Kavita Krishnan', unitLabel: 'Tower A · A-101', snagStatus: 'open_snags', duesCleared: true, possessionDate: '2026-12-28', status: 'in_progress' },
];

export const MOCK_SUPPORT_TICKETS: SupportTicketRecord[] = [
  { id: 'TKT-01', customerName: 'Anirudh Sen', unitLabel: 'BKC Plaza · Suite 402', category: 'Documentation', subject: 'Request attested copy of OC and completion certificate', priority: 'Medium', slaDue: '2026-12-16 18:00', status: 'open' },
  { id: 'TKT-02', customerName: 'Kavita Krishnan', unitLabel: 'Tower A · A-101', category: 'Plumbing', subject: 'Master bathroom mixer valve pressure check', priority: 'High', slaDue: '2026-12-15 17:00', status: 'in_progress' },
];

export const MOCK_OWNER_SUBMISSIONS: OwnerPropertySubmissionDto[] = [
  {
    id: 'OSUB-1001',
    trackingCode: 'SUB-2026-1001',
    submitterRole: 'Owner',
    purpose: 'sell',
    propertyCategory: 'residential',
    variant: 'resale',
    title: 'Pali Hill Corner Terrace 3 BHK',
    address: '14 Nargis Dutt Road, Pali Hill, Bandra West',
    locality: 'Pali Hill',
    city: 'Mumbai',
    pincode: '400050',
    areaSqFt: 1920,
    priceMinor: 7200000000,
    bedrooms: 3,
    bathrooms: 3,
    furnishing: 'Semi-Furnished',
    facing: 'West (Sea Glimpse)',
    amenities: ['Private Terrace', '2 Covered Parking', 'Society Gym'],
    description: 'Sunlit southwest corner residence with clear share certificate and renovated kitchen.',
    images: ['/images/prop-worli-villa.png', '/images/prop-interior-stone.png'],
    documents: ['Share Certificate.pdf', 'Index II Copy.pdf'],
    ownerName: 'Vikramaditya Mehta',
    ownerPhone: '+91 98201 77112',
    ownerEmail: 'vikram.mehta@example.com',
    otpVerified: true,
    consentAccepted: true,
    status: 'verification_in_progress',
    duplicateFlag: false,
    assignedInspector: 'Kabir Mehta',
    reviewNotes: 'Identity verified via Aadhaar mask; physical inspection scheduled for tomorrow.',
    validityDays: 90,
    createdAt: '2026-12-14T10:15:00Z',
    updatedAt: '2026-12-15T14:20:00Z',
  },
  {
    id: 'OSUB-1002',
    trackingCode: 'SUB-2026-1002',
    submitterRole: 'Owner',
    purpose: 'rent',
    propertyCategory: 'residential',
    variant: 'rental',
    title: 'Sadashivanagar Tree-Lined 3 BHK Lease',
    address: '9th Main Road, Sadashivanagar',
    locality: 'Sadashivanagar',
    city: 'Bengaluru',
    pincode: '560080',
    areaSqFt: 2150,
    priceMinor: 14500000,
    securityDepositMinor: 87000000,
    bedrooms: 3,
    bathrooms: 3,
    furnishing: 'Fully Furnished',
    facing: 'North',
    amenities: ['100% Power Backup', 'Servant Room', '2 Covered Bays'],
    description: 'Boutique 1-per-floor apartment suited for corporate expats or embassy tenants.',
    images: ['/images/prop-indiranagar-villa.png'],
    documents: ['Khata Extract.pdf'],
    ownerName: 'Dr. Meera Subramanian',
    ownerPhone: '+91 98451 66021',
    ownerEmail: 'meera.sub@example.com',
    otpVerified: true,
    consentAccepted: true,
    status: 'pending_review',
    duplicateFlag: false,
    assignedInspector: 'Devika Rao',
    reviewNotes: 'OTP verified. Awaiting owner tax paid receipt confirmation.',
    validityDays: 60,
    createdAt: '2026-12-15T09:05:00Z',
    updatedAt: '2026-12-15T16:10:00Z',
  },
  {
    id: 'OSUB-1003',
    trackingCode: 'SUB-2026-1003',
    submitterRole: 'Owner',
    purpose: 'lease',
    propertyCategory: 'commercial',
    variant: 'commercial',
    title: 'Whitefield ITPL Main Rd Managed Floor',
    address: 'Plot 28, EPIP Zone Phase II, Whitefield',
    locality: 'Whitefield',
    city: 'Bengaluru',
    pincode: '560066',
    areaSqFt: 4800,
    priceMinor: 38400000,
    securityDepositMinor: 230400000,
    powerBackupKva: 250,
    lockInMonths: 36,
    facing: 'East',
    amenities: ['LEED Gold', 'Central Chiller HVAC', 'Freight Lift'],
    description: 'Warm-shell commercial plate with 80 workstations capacity and dual ISP risers.',
    images: ['/images/prop-commercial-bkc.png'],
    documents: ['Occupancy Certificate.pdf'],
    ownerName: 'Suresh Pai',
    ownerPhone: '+91 99001 44510',
    otpVerified: true,
    consentAccepted: true,
    status: 'more_info_required',
    duplicateFlag: false,
    assignedInspector: 'Priya Nair',
    reviewNotes: 'OC uploaded, fire NOC missing updated FY26 stamp.',
    correctionRequestReason: 'Please upload the FY26 Fire NOC renewal and signed Landlord Mandate authorization.',
    validityDays: 90,
    createdAt: '2026-12-12T11:40:00Z',
    updatedAt: '2026-12-14T18:00:00Z',
  },
  {
    id: 'OSUB-1004',
    trackingCode: 'SUB-2026-1004',
    submitterRole: 'Broker',
    purpose: 'sell',
    propertyCategory: 'land',
    variant: 'land',
    title: 'Indiranagar 100ft Rd Corner NA Plot',
    address: 'Survey 112, Indiranagar 2nd Stage',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    pincode: '560038',
    areaSqFt: 4100,
    priceMinor: 6400000000,
    plotFsi: '2.25 Residential/Mixed',
    facing: 'North-East Corner',
    amenities: ['40ft Approach Road', 'BWSSB Water Connection', 'Clear Title'],
    description: 'Freehold corner land parcel verified with 30-year EC.',
    images: ['/images/prop-courtyard-terrace.png'],
    documents: ['Mother Deed.pdf', 'EC 30-Year.pdf'],
    ownerName: 'Arjun Malhotra',
    ownerPhone: '+91 98100 30011',
    otpVerified: true,
    consentAccepted: true,
    status: 'submitted',
    duplicateFlag: true,
    duplicateMatchTitle: 'Indiranagar Courtyard Villa',
    assignedInspector: 'Rohan Kulkarni',
    reviewNotes: 'Flagged possible duplicate against existing Indiranagar listing by address/area match.',
    validityDays: 90,
    createdAt: '2026-12-15T17:30:00Z',
    updatedAt: '2026-12-15T17:30:00Z',
  },
  {
    id: 'OSUB-1005',
    trackingCode: 'SUB-2026-1005',
    submitterRole: 'Owner',
    purpose: 'sell',
    propertyCategory: 'residential',
    variant: 'resale',
    title: 'Indiranagar 100ft Road Corner 3 BHK',
    address: '12th Main, HAL 2nd Stage, Indiranagar',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    pincode: '560038',
    areaSqFt: 1890,
    priceMinor: 2250000000,
    bedrooms: 3,
    bathrooms: 3,
    furnishing: 'Semi-Furnished',
    facing: 'East',
    amenities: ['Private Lawn', 'Clubhouse Access', 'EV Charger'],
    description: 'Verified resale home published into active brokerage inventory.',
    images: ['/images/prop-indiranagar-villa.png'],
    documents: ['Sale Deed.pdf', 'Mandate Signed.pdf'],
    ownerName: 'Dr. Arvind Ghosh',
    ownerPhone: '+91 98301 55920',
    otpVerified: true,
    consentAccepted: true,
    status: 'published',
    duplicateFlag: false,
    assignedInspector: 'Kabir Mehta',
    reviewNotes: 'All 10 verification checks cleared. Minted into public inventory.',
    approvedListingId: 'LST-01',
    validityDays: 120,
    expiresAt: '2027-04-12',
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-12T10:00:00Z',
  },
];

export type PaymentPurpose =
  | 'SALE_TOKEN'
  | 'SALE_INSTALMENT'
  | 'RENTAL_DEPOSIT'
  | 'MONTHLY_RENT'
  | 'MAINTENANCE'
  | 'REFUND'
  | 'ADJUSTMENT';

export type RentInvoiceStatus =
  | 'draft'
  | 'issued'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled'
  | 'adjusted';

export interface RentalLeaseRecord {
  id: string;
  contactId: string;
  tenantName: string;
  tenantPhone: string;
  propertyId: string;
  propertyTitle: string;
  monthlyRentMinor: number;
  maintenanceMinor: number;
  securityDepositMinor: number;
  advanceRentMinor: number;
  lateFeePercent: number;
  dueDayOfMonth: number;
  startDate: string;
  endDate: string;
  escalationPercent: number;
  moveInDate: string;
  moveOutDate?: string;
  depositSettledMinor: number;
  status: 'draft' | 'active' | 'expiring_soon' | 'renewed' | 'moved_out' | 'terminated';
}

export interface RentInvoiceRecord {
  id: string;
  leaseId: string;
  contactId: string;
  tenantName: string;
  propertyTitle: string;
  invoiceNumber: string;
  billingPeriod: string;
  rentMinor: number;
  maintenanceMinor: number;
  otherChargesMinor: number;
  taxMinor: number;
  discountMinor: number;
  lateFeeMinor: number;
  totalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  dueDate: string;
  status: RentInvoiceStatus;
}

export interface PaymentTransactionRecord {
  id: string;
  contactId: string;
  customerName: string;
  bookingId?: string;
  leaseId?: string;
  rentInvoiceId?: string;
  purpose: PaymentPurpose;
  channel: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';
  gatewayVerified: boolean;
  receiptNumber: string;
  referenceNo: string;
  amountMinor: number;
  status: 'pending' | 'verified' | 'failed' | 'reversed';
  notes: string;
  paidAt: string;
}

export const MOCK_RENTAL_LEASES: RentalLeaseRecord[] = [
  {
    id: 'LSE-501',
    contactId: 'CNT-03',
    tenantName: 'Dr. Arvind Ghosh',
    tenantPhone: '+91 98301 55920',
    propertyId: 'LST-03',
    propertyTitle: 'Park Street Executive Furnished Suite',
    monthlyRentMinor: 6500000,
    maintenanceMinor: 550000,
    securityDepositMinor: 39000000,
    advanceRentMinor: 6500000,
    lateFeePercent: 2.0,
    dueDayOfMonth: 5,
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    escalationPercent: 5.0,
    moveInDate: '2026-04-01',
    depositSettledMinor: 0,
    status: 'active',
  },
  {
    id: 'LSE-502',
    contactId: 'CNT-01',
    tenantName: 'Rahul Menon',
    tenantPhone: '+91 98450 11223',
    propertyId: 'LST-04',
    propertyTitle: 'BKC Trade Plaza Grade-A Office Floor',
    monthlyRentMinor: 48000000,
    maintenanceMinor: 3200000,
    securityDepositMinor: 288000000,
    advanceRentMinor: 0,
    lateFeePercent: 2.0,
    dueDayOfMonth: 5,
    startDate: '2026-02-01',
    endDate: '2027-01-15',
    escalationPercent: 7.0,
    moveInDate: '2026-02-01',
    depositSettledMinor: 0,
    status: 'expiring_soon',
  },
];

export const MOCK_RENT_INVOICES: RentInvoiceRecord[] = [
  {
    id: 'RINV-101',
    leaseId: 'LSE-501',
    contactId: 'CNT-03',
    tenantName: 'Dr. Arvind Ghosh',
    propertyTitle: 'Park Street Executive Furnished Suite',
    invoiceNumber: 'INV-RENT-2026-011',
    billingPeriod: 'Nov 2026',
    rentMinor: 6500000,
    maintenanceMinor: 550000,
    otherChargesMinor: 0,
    taxMinor: 0,
    discountMinor: 0,
    lateFeeMinor: 0,
    totalMinor: 7050000,
    paidMinor: 7050000,
    balanceMinor: 0,
    dueDate: '2026-11-05',
    status: 'paid',
  },
  {
    id: 'RINV-102',
    leaseId: 'LSE-501',
    contactId: 'CNT-03',
    tenantName: 'Dr. Arvind Ghosh',
    propertyTitle: 'Park Street Executive Furnished Suite',
    invoiceNumber: 'INV-RENT-2026-012',
    billingPeriod: 'Dec 2026',
    rentMinor: 6500000,
    maintenanceMinor: 550000,
    otherChargesMinor: 0,
    taxMinor: 0,
    discountMinor: 0,
    lateFeeMinor: 141000,
    totalMinor: 7191000,
    paidMinor: 3500000,
    balanceMinor: 3691000,
    dueDate: '2026-12-05',
    status: 'partially_paid',
  },
  {
    id: 'RINV-103',
    leaseId: 'LSE-502',
    contactId: 'CNT-01',
    tenantName: 'Rahul Menon',
    propertyTitle: 'BKC Trade Plaza Grade-A Office Floor',
    invoiceNumber: 'INV-RENT-2026-013',
    billingPeriod: 'Dec 2026',
    rentMinor: 48000000,
    maintenanceMinor: 3200000,
    otherChargesMinor: 0,
    taxMinor: 9216000,
    discountMinor: 0,
    lateFeeMinor: 1024000,
    totalMinor: 61440000,
    paidMinor: 0,
    balanceMinor: 61440000,
    dueDate: '2026-12-05',
    status: 'overdue',
  },
];

export const MOCK_PAYMENT_TRANSACTIONS: PaymentTransactionRecord[] = [
  {
    id: 'TXN-01',
    contactId: 'CNT-03',
    customerName: 'Dr. Arvind Ghosh',
    leaseId: 'LSE-501',
    purpose: 'RENTAL_DEPOSIT',
    channel: 'MANUAL_BANK',
    gatewayVerified: true,
    receiptNumber: 'RCP-DEP-2026-001',
    referenceNo: 'NEFT-DEP-8812',
    amountMinor: 39000000,
    status: 'verified',
    notes: '6-month refundable security deposit for Park Street Executive Suite',
    paidAt: '2026-04-01',
  },
  {
    id: 'TXN-02',
    contactId: 'CNT-03',
    customerName: 'Dr. Arvind Ghosh',
    leaseId: 'LSE-501',
    rentInvoiceId: 'RINV-102',
    purpose: 'MONTHLY_RENT',
    channel: 'UPI',
    gatewayVerified: true,
    receiptNumber: 'RCP-RNT-2026-012A',
    referenceNo: 'UPI-663109',
    amountMinor: 3500000,
    status: 'verified',
    notes: 'Partial Dec 2026 rent & maintenance instalment',
    paidAt: '2026-12-06',
  },
  {
    id: 'TXN-03',
    contactId: 'CNT-01',
    customerName: 'Rahul Menon',
    bookingId: 'BKG-203',
    purpose: 'SALE_TOKEN',
    channel: 'MANUAL_BANK',
    gatewayVerified: true,
    receiptNumber: 'RCP-TOK-2026-203',
    referenceNo: 'RTGS-TOK-1202',
    amountMinor: 50000000,
    status: 'verified',
    notes: 'Initial booking hold & token reserve for Tower B B-1202',
    paidAt: '2026-12-15',
  },
  {
    id: 'TXN-04',
    contactId: 'CNT-01',
    customerName: 'Rahul Menon',
    leaseId: 'LSE-502',
    purpose: 'RENTAL_DEPOSIT',
    channel: 'MANUAL_BANK',
    gatewayVerified: true,
    receiptNumber: 'RCP-DEP-2026-002',
    referenceNo: 'RTGS-DEP-4410',
    amountMinor: 288000000,
    status: 'verified',
    notes: 'Corporate lease security deposit for BKC Trade Plaza',
    paidAt: '2026-02-01',
  },
];
