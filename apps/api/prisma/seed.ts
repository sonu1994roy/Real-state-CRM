import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function runSeed() {
  const passwordHash = await bcrypt.hash('PropCrm@2026', 10);

  // 1. Unified Builder + Brokerage Tenants (feature-flagged, same database/codebase)
  const builderTenant = await prisma.tenant.upsert({
    where: { slug: 'apex-horizon' },
    update: {},
    create: {
      id: 'ten_builder_01',
      slug: 'apex-horizon',
      name: 'Apex Horizon Developers',
      businessModel: 'hybrid',
      currency: 'INR',
      modulesJson: {
        'module.builder': true,
        'module.brokerage': true,
        'module.rental': true,
        'module.commercial': true,
        'module.partners': true,
        'module.website': true,
        'module.postsales': true,
      },
      configJson: {
        holdHours: 48,
        lateFeePercent: 2.0,
        invoicePrefix: 'INV-RENT',
        receiptPrefix: 'RCP',
        defaultListingValidityDays: 90,
      },
    },
  });

  await prisma.tenant.upsert({
    where: { slug: 'metroprime-realty' },
    update: {},
    create: {
      id: 'ten_brokerage_01',
      slug: 'metroprime-realty',
      name: 'MetroPrime Realty Advisors',
      businessModel: 'brokerage',
      currency: 'INR',
      modulesJson: {
        'module.builder': false,
        'module.brokerage': true,
        'module.rental': true,
        'module.commercial': true,
        'module.partners': true,
        'module.website': true,
        'module.postsales': false,
      },
      configJson: {
        holdHours: 24,
        lateFeePercent: 1.5,
        invoicePrefix: 'MP-RENT',
        receiptPrefix: 'MP-RCP',
        defaultListingValidityDays: 60,
      },
    },
  });

  // 2. RBAC Demo Users across Scopes (admin, manager, two isolated own-scope agents, accounts, editor, partner)
  const users = [
    {
      id: 'usr_admin_01',
      tenantId: builderTenant.id,
      email: 'admin@apexhorizon.in',
      phone: '+91 98300 10001',
      name: 'Vikramaditya Sen',
      roleLabel: 'Super Admin',
      persona: 'admin',
      dataScope: 'tenant',
      teamName: 'Executive',
      permissions: ['*:*'],
      mfaEnabled: false,
    },
    {
      id: 'usr_mgr_01',
      tenantId: builderTenant.id,
      email: 'priya@apexhorizon.in',
      phone: '+91 98450 20004',
      name: 'Priya Nair',
      roleLabel: 'Sales Manager',
      persona: 'manager',
      dataScope: 'team',
      teamName: 'South Luxury',
      permissions: [
        'leads:read',
        'leads:write',
        'leads:reassign',
        'contacts:read',
        'contacts:write',
        'listings:read',
        'listings:write',
        'submissions:review',
        'projects:read',
        'inventory:read',
        'bookings:read',
        'bookings:write',
        'rentals:read',
        'reports:read',
        'rfp:view',
        'rfp:create',
        'rfp:edit',
        'rfp:invite',
        'rfp:evaluate',
        'proposal:view',
        'proposal:review',
        'proposal:score',
      ],
      mfaEnabled: false,
    },
    {
      id: 'usr_agent_01',
      tenantId: builderTenant.id,
      email: 'rohan@apexhorizon.in',
      phone: '+91 98450 20005',
      name: 'Rohan Kulkarni',
      roleLabel: 'Sales Executive',
      persona: 'agent',
      dataScope: 'own',
      teamName: 'South Luxury',
      permissions: [
        'leads:read',
        'leads:write',
        'contacts:read',
        'visits:read',
        'visits:write',
        'rfp:view',
        'proposal:view',
      ],
      mfaEnabled: false,
    },
    {
      id: 'usr_agent_02',
      tenantId: builderTenant.id,
      email: 'kabir@apexhorizon.in',
      phone: '+91 98200 20006',
      name: 'Kabir Mehta',
      roleLabel: 'Sales Executive',
      persona: 'agent',
      dataScope: 'own',
      teamName: 'West Advisory',
      permissions: ['leads:read', 'leads:write', 'contacts:read'],
      mfaEnabled: false,
    },
    {
      id: 'usr_acc_01',
      tenantId: builderTenant.id,
      email: 'meera@apexhorizon.in',
      phone: '+91 98300 10003',
      name: 'Meera Iyer',
      roleLabel: 'Accounts Lead',
      persona: 'accounts',
      dataScope: 'tenant',
      teamName: 'Finance',
      permissions: ['bookings:read', 'payments:read', 'payments:write', 'rentals:read', 'rentals:write', 'reports:read'],
      mfaEnabled: false,
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { tenantId_email: { tenantId: u.tenantId, email: u.email } },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  // 3. Unified Customer 360 Contacts
  const rahul = await prisma.contact.upsert({
    where: { tenantId_phone: { tenantId: builderTenant.id, phone: '+971 50 123 4821' } },
    update: {},
    create: {
      id: 'CNT-01',
      tenantId: builderTenant.id,
      name: 'Rahul Menon',
      phone: '+971 50 123 4821',
      email: 'rahul.menon@example.com',
      city: 'Mumbai',
      country: 'UAE',
      isNri: true,
      roles: ['buyer', 'investor', 'tenant'],
      organization: 'Emirates Tech Holdings',
      kycVerified: true,
      shortlistedIds: ['PUB-01', 'PUB-02'],
    },
  });

  const arvind = await prisma.contact.upsert({
    where: { tenantId_phone: { tenantId: builderTenant.id, phone: '+91 98301 55920' } },
    update: {},
    create: {
      id: 'CNT-03',
      tenantId: builderTenant.id,
      name: 'Dr. Arvind Ghosh',
      phone: '+91 98301 55920',
      email: 'arvind.ghosh@example.com',
      city: 'Bengaluru',
      country: 'India',
      roles: ['owner', 'landlord'],
      kycVerified: true,
    },
  });

  // 4. Scoped Leads (Rohan vs Kabir)
  await prisma.lead.upsert({
    where: { id: 'LD-1001' },
    update: {},
    create: {
      id: 'LD-1001',
      tenantId: builderTenant.id,
      contactId: rahul.id,
      name: rahul.name,
      phone: rahul.phone,
      email: rahul.email,
      source: 'Website',
      campaign: 'Worli Sea View Launch',
      utmSource: 'propcrm_web',
      utmCampaign: 'horizon_reserve',
      pipeline: 'builder_sale',
      projectName: 'Horizon Reserve Sky Villa',
      unitType: '4 BHK',
      budgetMinor: BigInt(7850000000),
      isNri: true,
      country: 'UAE',
      stage: 'qualified',
      score: 'hot',
      scorePoints: 90,
      ownerId: 'usr_agent_01',
      ownerName: 'Rohan Kulkarni',
      tags: ['NRI', 'Sky Villa'],
    },
  });

  await prisma.lead.upsert({
    where: { id: 'LD-1002' },
    update: {},
    create: {
      id: 'LD-1002',
      tenantId: builderTenant.id,
      contactId: arvind.id,
      name: 'Sneha Kapoor',
      phone: '+91 98112 44019',
      email: 'sneha.kapoor@example.com',
      source: 'Meta Ads',
      pipeline: 'resale_buyer',
      projectName: 'Indiranagar Courtyard Villa',
      unitType: '4 BHK',
      budgetMinor: BigInt(6400000000),
      stage: 'site_visit',
      score: 'warm',
      ownerId: 'usr_agent_02',
      ownerName: 'Kabir Mehta',
      tags: ['Resale'],
    },
  });

  // 5. Project + Units + Approved Property Listing + Unapproved Owner Submission
  const proj = await prisma.project.upsert({
    where: { tenantId_slug: { tenantId: builderTenant.id, slug: 'horizon-reserve-worli' } },
    update: {},
    create: {
      id: 'PRJ-01',
      tenantId: builderTenant.id,
      slug: 'horizon-reserve-worli',
      name: 'Horizon Reserve Worli',
      developer: 'Apex Horizon Developers',
      city: 'Mumbai',
      locality: 'Worli Sea Face',
      reraNumber: 'P51900048210',
      reraValidUntil: '2028-12-31',
      possessionDate: 'Dec 2027',
      towersCount: 2,
      totalUnits: 64,
      availableUnits: 18,
      startingPriceMinor: BigInt(6500000000),
      endingPriceMinor: BigInt(9200000000),
      amenities: ['25m Sea Lap Pool', 'Private Lift Foyer', 'EV Bays'],
      description: 'Ultra-low density sea-facing tower on Worli Sea Face.',
    },
  });

  await prisma.unit.upsert({
    where: { projectId_tower_unitNumber: { projectId: proj.id, tower: 'Tower A', unitNumber: '3401' } },
    update: {},
    create: {
      id: 'UNT-A3401',
      tenantId: builderTenant.id,
      projectId: proj.id,
      tower: 'Tower A',
      floor: 34,
      unitNumber: '3401',
      configuration: '4 BHK Sky Villa',
      carpetAreaSqFt: 3240,
      facing: 'West (Sea View)',
      basePriceMinor: BigInt(7850000000),
      status: 'available',
    },
  });

  await prisma.ownerPropertySubmission.upsert({
    where: { trackingCode: 'SUB-2026-1001' },
    update: {},
    create: {
      id: 'OSUB-1001',
      tenantId: builderTenant.id,
      trackingCode: 'SUB-2026-1001',
      submitterRole: 'Owner',
      purpose: 'sell',
      propertyCategory: 'residential',
      variant: 'resale',
      title: 'Pali Hill Corner Terrace 3 BHK',
      address: '14 Nargis Dutt Rd, Bandra West',
      locality: 'Pali Hill',
      city: 'Mumbai',
      pincode: '400050',
      areaSqFt: 1920,
      priceMinor: BigInt(7200000000),
      bedrooms: 3,
      bathrooms: 3,
      furnishing: 'Semi-Furnished',
      amenities: ['Private Terrace', '2 Covered Parking'],
      description: 'Verified owner submission awaiting final publish sign-off.',
      images: ['/images/prop-worli-villa.png'],
      documents: ['Share Certificate.pdf'],
      ownerName: 'Vikramaditya Mehta',
      ownerPhone: '+91 98201 77112',
      otpVerified: true,
      status: 'verification_in_progress',
      assignedInspector: 'Kabir Mehta',
      reviewNotes: 'Ownership papers checked; scheduled physical inspection.',
    },
  });

  await prisma.propertyListing.upsert({
    where: { tenantId_slug: { tenantId: builderTenant.id, slug: 'horizon-reserve-sky-villa-worli' } },
    update: {},
    create: {
      id: 'PUB-01',
      tenantId: builderTenant.id,
      slug: 'horizon-reserve-sky-villa-worli',
      variant: 'builder_unit',
      transaction: 'Buy',
      status: 'available',
      publishStatus: 'published',
      verified: true,
      reraRegistered: true,
      reraNumber: 'P51900048210',
      title: 'Horizon Reserve Sky Villa',
      subtitle: 'Full-floor corner residence overlooking the Arabian Sea',
      address: 'Worli Sea Face, Mumbai 400018',
      locality: 'Worli Sea Face',
      city: 'Mumbai',
      pincode: '400018',
      bedrooms: 4,
      bathrooms: 4,
      areaSqFt: 3240,
      priceMinor: BigInt(7850000000),
      furnishing: 'Architectural Shell + Stone',
      possessionLabel: 'Possession Dec 2027',
      amenities: ['Private Lift Foyer', '25m Sea Lap Pool', '3 EV Bays'],
      images: ['/images/prop-worli-villa.png'],
      description: 'Honed travertine sea-facing residence with private lift lobby.',
      ownerName: 'Apex Horizon Developers',
      isFeatured: true,
      isTrending: true,
    },
  });

  // 6. Booking + Purpose-Scoped Sale Token Transaction + Rental Lease + Rent Invoice
  const booking = await prisma.booking.upsert({
    where: { id: 'BKG-201' },
    update: {},
    create: {
      id: 'BKG-201',
      tenantId: builderTenant.id,
      contactId: rahul.id,
      leadId: 'LD-1001',
      customerName: rahul.name,
      projectName: 'Horizon Reserve Worli',
      unitLabel: 'Tower A · 3401',
      totalValueMinor: BigInt(7850000000),
      tokenPaidMinor: BigInt(500000000),
      stage: 'token_received',
      bookedAt: '2026-12-10',
    },
  });

  const lease = await prisma.rentalLease.upsert({
    where: { id: 'LSE-501' },
    update: {},
    create: {
      id: 'LSE-501',
      tenantId: builderTenant.id,
      contactId: rahul.id,
      tenantName: rahul.name,
      propertyTitle: 'Park Street Executive Suite (Corporate Pad)',
      monthlyRentMinor: BigInt(12500000),
      maintenanceMinor: BigInt(1200000),
      securityDepositMinor: BigInt(75000000),
      advanceRentMinor: BigInt(12500000),
      dueDayOfMonth: 5,
      startDate: '2026-10-01',
      endDate: '2027-09-30',
      moveInDate: '2026-10-01',
      status: 'active',
    },
  });

  const inv = await prisma.rentInvoice.upsert({
    where: { invoiceNumber: 'INV-RENT-2026-12-001' },
    update: {},
    create: {
      id: 'RINV-101',
      tenantId: builderTenant.id,
      leaseId: lease.id,
      contactId: rahul.id,
      invoiceNumber: 'INV-RENT-2026-12-001',
      billingPeriod: 'December 2026',
      rentMinor: BigInt(12500000),
      maintenanceMinor: BigInt(1200000),
      totalMinor: BigInt(13700000),
      paidMinor: BigInt(13700000),
      balanceMinor: BigInt(0),
      dueDate: '2026-12-05',
      status: 'paid',
    },
  });

  await prisma.paymentTransaction.upsert({
    where: { receiptNumber: 'RCP-SALE-2026-001' },
    update: {},
    create: {
      id: 'TXN-SALE-01',
      tenantId: builderTenant.id,
      contactId: rahul.id,
      bookingId: booking.id,
      purpose: 'SALE_TOKEN',
      channel: 'MANUAL_BANK',
      gatewayVerified: false,
      receiptNumber: 'RCP-SALE-2026-001',
      referenceNo: 'HDFC-RTGS-992184',
      amountMinor: BigInt(500000000),
      status: 'verified',
      notes: 'Allotment token for Unit 3401',
      paidAt: '2026-12-10',
    },
  });

  await prisma.paymentTransaction.upsert({
    where: { receiptNumber: 'RCP-RENT-2026-001' },
    update: {},
    create: {
      id: 'TXN-RENT-01',
      tenantId: builderTenant.id,
      contactId: rahul.id,
      leaseId: lease.id,
      rentInvoiceId: inv.id,
      purpose: 'MONTHLY_RENT',
      channel: 'UPI',
      gatewayVerified: true,
      receiptNumber: 'RCP-RENT-2026-001',
      referenceNo: 'UPI-4091287712',
      amountMinor: BigInt(13700000),
      status: 'verified',
      notes: 'December 2026 Rent + Maintenance',
      paidAt: '2026-12-04',
    },
  });

  return { builderTenant };
}

if (require.main === module) {
  runSeed()
    .then(() => {
      console.log('Seeded Builder + Brokerage tenants, RBAC users, Customer 360, Owner Submissions, Booking, and Rental Ledger.');
    })
    .finally(() => prisma.$disconnect());
}
