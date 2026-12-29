import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { toPlainJson } from '../common/json-helper';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';

export class PublicEnquiryInputDto {
  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsOptional()
  @IsString()
  propertyTitle?: string;

  @IsOptional()
  @IsString()
  formKind?: string;

  @IsString()
  name!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  preferredDate?: string;

  @IsOptional()
  @IsString()
  preferredSlot?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsBoolean()
  consentAccepted!: boolean;
}

export class PublicSubmitPropertyInputDto {
  @IsOptional()
  @IsString()
  submitterRole?: string;

  @IsString()
  purpose!: string;

  @IsString()
  propertyCategory!: string;

  @IsString()
  variant!: string;

  @IsString()
  title!: string;

  @IsString()
  address!: string;

  @IsString()
  city!: string;

  @IsString()
  locality!: string;

  @IsOptional()
  @IsString()
  pincode?: string;

  @IsInt()
  @Min(1)
  areaSqFt!: number;

  @IsInt()
  @Min(1)
  priceMajor!: number;

  @IsOptional()
  @IsInt()
  bedrooms?: number;

  @IsOptional()
  @IsInt()
  bathrooms?: number;

  @IsString()
  ownerName!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  ownerEmail?: string;

  @IsOptional()
  @IsString()
  otpCode?: string;

  @IsBoolean()
  consentAccepted!: boolean;
}

/**
 * Explicit Public DTO projection guaranteeing ZERO private CRM/owner fields leak.
 */
function projectPublicListing(l: {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  variant: string;
  transaction: string;
  status: string;
  verified: boolean;
  reraRegistered: boolean;
  reraNumber: string | null;
  locality: string;
  city: string;
  pincode: string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  priceMinor: bigint;
  isPerMonth: boolean;
  furnishing: string | null;
  possessionLabel: string;
  amenities: string[];
  images: string[];
  description: string;
  advisorName: string;
  isFeatured: boolean;
  isTrending: boolean;
  marketSource?: string | null;
  uaeSourceId?: string | null;
  mapX?: number | null;
  mapY?: number | null;
  tenant?: { currency?: string | null } | null;
  mediaAssets?: Array<{
    id: string;
    propertyId: string;
    kind: string;
    title: string;
    url: string;
    thumbnailUrl: string | null;
    sceneGroup: string | null;
    floorLabel: string | null;
    hotspotsJson: unknown;
    roomSpecsJson: unknown;
    displayOrder: number;
    published: boolean;
    createdAt: Date;
  }>;
}) {
  const mediaAssets = (l.mediaAssets ?? []).map((m) => ({
    id: m.id,
    propertyId: m.propertyId,
    kind: m.kind,
    title: m.title,
    url: m.url,
    thumbnailUrl: m.thumbnailUrl ?? undefined,
    sceneGroup: m.sceneGroup ?? undefined,
    floorLabel: m.floorLabel ?? undefined,
    hotspots: Array.isArray(m.hotspotsJson) ? m.hotspotsJson : [],
    roomSpecs: Array.isArray(m.roomSpecsJson) ? m.roomSpecsJson : [],
    displayOrder: m.displayOrder,
    published: m.published,
    createdAt: m.createdAt.toISOString(),
  }));
  const virtualTourUrl = mediaAssets.find((m) => m.kind === 'panorama_360')?.url ?? null;
  const model3dUrl = mediaAssets.find((m) => m.kind === 'model_3d')?.url ?? null;
  const floorPlanUrls = mediaAssets
    .filter((m) => m.kind === 'floorplan_2d' || m.kind === 'floorplan_3d')
    .map((m) => m.url);

  return {
    id: l.id,
    slug: l.slug,
    title: l.title,
    subtitle: l.subtitle,
    variant: l.variant,
    transaction: l.transaction,
    status: l.status,
    verified: l.verified,
    reraRegistered: l.reraRegistered,
    reraNumber: l.reraNumber,
    locality: l.locality,
    city: l.city,
    pincode: l.pincode,
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    areaSqFt: l.areaSqFt,
    priceMinor: Number(l.priceMinor),
    currency: l.tenant?.currency ?? 'AED',
    isPerMonth: l.isPerMonth,
    furnishing: l.furnishing,
    possessionLabel: l.possessionLabel,
    amenities: l.amenities,
    heroImageUrl: l.images[0] ?? '/images/prop-facade-tower.png',
    galleryImages: l.images,
    description: l.description,
    advisorName: l.advisorName,
    isFeatured: l.isFeatured,
    isTrending: l.isTrending,
    isOffPlan: l.variant === 'off_plan' || /off.?plan/i.test(l.possessionLabel),
    marketSource: l.marketSource ?? (l.uaeSourceId ? 'developer_feed' : 'direct'),
    mapX: l.mapX ?? undefined,
    mapY: l.mapY ?? undefined,
    mediaAssets,
    virtualTourUrl,
    model3dUrl,
    floorPlanUrls,
  };
}

@ApiTags('Public Portal API (DTO Filtered)')
@Controller('public')
export class PublicController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  @Get('portal-config')
  @ApiOperation({ summary: 'Public portal configuration & active default market/currency (DTO filtered)' })
  async getPortalConfig() {
    const primarySlug = process.env.UAE_TENANT_SLUG || 'castle-and-nest-dubai';
    const primaryTenant =
      (await this.prisma.tenant.findFirst({ where: { slug: primarySlug } })) ??
      (await this.prisma.tenant.findFirst({ orderBy: { createdAt: 'asc' } }));
    const publishedRfps = await this.prisma.rfp.count({
      where: { status: { in: ['published', 'evaluation'] } },
    });
    return {
      brandName: primaryTenant?.name ?? 'The Castle & Nest Properties LLC',
      defaultMarket: 'AE',
      currency: primaryTenant?.currency ?? 'AED',
      supportedLocales: ['en', 'ar', 'hi', 'bn'],
      publishedRfps,
    };
  }

  @Get('listings')
  @ApiOperation({ summary: 'Published public property listings only (never unapproved submissions)' })
  async getListings(@Query('market') market?: string) {
    const rows = await this.prisma.propertyListing.findMany({
      where: {
        publishStatus: 'published',
        deletedAt: null,
        ...(market === 'AE' ? { tenant: { currency: 'AED' } } : {}),
      },
      include: {
        tenant: { select: { currency: true } },
        mediaAssets: {
          where: { published: true },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(projectPublicListing);
  }

  @Get('listings/search')
  @ApiOperation({ summary: 'Paginated, sorted, multi-facet public property search' })
  async searchListings(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('transaction') transaction?: string,
    @Query('variant') variant?: string,
    @Query('bhk') bhk?: string,
    @Query('sort') sort = 'relevance',
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '9',
  ) {
    const p = Math.max(1, Number(page) || 1);
    const size = Math.max(1, Math.min(24, Number(pageSize) || 9));
    const where: Record<string, unknown> = {
      publishStatus: 'published',
      deletedAt: null,
    };
    if (city && city !== 'All Cities') where.city = { equals: city, mode: 'insensitive' };
    if (transaction && transaction !== 'All') where.transaction = transaction;
    if (variant && variant !== 'all') where.variant = variant;
    if (bhk && Number(bhk) > 0) where.bedrooms = { gte: Number(bhk) };
    if (q?.trim()) {
      where.OR = [
        { title: { contains: q.trim(), mode: 'insensitive' } },
        { locality: { contains: q.trim(), mode: 'insensitive' } },
        { city: { contains: q.trim(), mode: 'insensitive' } },
        { pincode: { contains: q.trim() } },
      ];
    }

    const orderBy =
      sort === 'price_asc'
        ? { priceMinor: 'asc' as const }
        : sort === 'price_desc'
          ? { priceMinor: 'desc' as const }
          : sort === 'newest'
            ? { createdAt: 'desc' as const }
            : [{ isFeatured: 'desc' as const }, { createdAt: 'desc' as const }];

    const [total, items] = await this.prisma.$transaction([
      this.prisma.propertyListing.count({ where }),
      this.prisma.propertyListing.findMany({
        where,
        include: {
          tenant: { select: { currency: true } },
          mediaAssets: {
            where: { published: true },
            orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
          },
        },
        orderBy,
        skip: (p - 1) * size,
        take: size,
      }),
    ]);

    return {
      items: items.map(projectPublicListing),
      total,
      page: p,
      pageSize: size,
      totalPages: Math.max(1, Math.ceil(total / size)),
    };
  }

  @Get('listings/:idOrSlug')
  @ApiOperation({ summary: 'Public detail view by ID or SEO slug' })
  async getListingDetail(@Param('idOrSlug') idOrSlug: string) {
    const row = await this.prisma.propertyListing.findFirst({
      where: {
        publishStatus: 'published',
        deletedAt: null,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        tenant: { select: { currency: true } },
        mediaAssets: {
          where: { published: true },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!row) throw new NotFoundException('Published listing not found');
    return projectPublicListing(row);
  }

  @Post('enquiries')
  @ApiOperation({ summary: 'Capture public enquiry, dedupe Customer 360 contact & create CRM Lead' })
  async createEnquiry(@Body() dto: PublicEnquiryInputDto) {
    if (!dto.consentAccepted) {
      throw new BadRequestException('DPDP privacy consent must be accepted');
    }
    const tenant = await this.prisma.tenant.findFirst({
      where: process.env.UAE_TENANT_SLUG ? { slug: { not: process.env.UAE_TENANT_SLUG } } : undefined,
      orderBy: { createdAt: 'asc' },
    });
    if (!tenant) throw new BadRequestException('Tenant missing');

    const cleanPhone = dto.phone.trim();
    const contact = await this.prisma.contact.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone: cleanPhone } },
      update: { name: dto.name.trim(), ...(dto.email ? { email: dto.email.trim() } : {}) },
      create: {
        tenantId: tenant.id,
        name: dto.name.trim(),
        phone: cleanPhone,
        email: dto.email?.trim() || 'visitor@propcrm.demo',
        city: dto.city?.trim() || 'Mumbai',
        roles: ['buyer'],
      },
    });

    const lead = await this.prisma.lead.create({
      data: {
        tenantId: tenant.id,
        contactId: contact.id,
        name: dto.name.trim(),
        phone: cleanPhone,
        email: contact.email,
        source: 'Website',
        campaign: dto.formKind ?? 'website_enquiry',
        utmSource: 'propcrm_web',
        utmCampaign: dto.formKind ?? 'enquiry',
        propertyId: dto.propertyId,
        projectName: dto.propertyTitle ?? 'Apex Horizon Portfolio',
        unitType: '3 BHK',
        budgetMinor: BigInt(2500000000),
        ownerName: 'Priya Nair',
        tags: ['Website Capture'],
      },
    });

    await this.prisma.leadActivity.create({
      data: {
        tenantId: tenant.id,
        leadId: lead.id,
        type: 'system',
        title: `Public ${dto.formKind ?? 'enquiry'} captured`,
        description: dto.message ?? `Requested follow-up on ${lead.projectName}`,
        actor: 'Website Form Router',
      },
    });

    return {
      referenceId: `ENQ-${lead.id.slice(-6).toUpperCase()}`,
      submittedAt: new Date().toISOString(),
      assignedAdvisorName: lead.ownerName,
      routedLeadId: lead.id,
      message: `Enquiry logged cleanly and assigned to ${lead.ownerName}.`,
    };
  }

  @Post('post-property/otp')
  @ApiOperation({ summary: 'Send OTP challenge for Journey A Sell/Rent property verification' })
  sendSubmissionOtp(@Body() body: { phone: string }) {
    return this.auth.sendOtp(body.phone, 'owner_submission');
  }

  @Post('post-property')
  @ApiOperation({ summary: 'Submit owner property for Admin verification (not auto-published)' })
  async submitProperty(@Body() dto: PublicSubmitPropertyInputDto) {
    if (!dto.consentAccepted) {
      throw new BadRequestException('DPDP & verification consent required');
    }
    const tenant = await this.prisma.tenant.findFirst({
      where: process.env.UAE_TENANT_SLUG ? { slug: { not: process.env.UAE_TENANT_SLUG } } : undefined,
      orderBy: { createdAt: 'asc' },
    });
    if (!tenant) throw new BadRequestException('Tenant missing');

    if (dto.otpCode) {
      await this.auth.verifyOtp(dto.phone, dto.otpCode, 'owner_submission');
    }

    const trackingCode = `SUB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const dup = await this.prisma.propertyListing.findFirst({
      where: {
        tenantId: tenant.id,
        city: { equals: dto.city, mode: 'insensitive' },
        locality: { equals: dto.locality, mode: 'insensitive' },
        areaSqFt: { gte: dto.areaSqFt - 25, lte: dto.areaSqFt + 25 },
      },
    });

    const sub = await this.prisma.ownerPropertySubmission.create({
      data: {
        tenantId: tenant.id,
        trackingCode,
        submitterRole: dto.submitterRole ?? 'Owner',
        purpose: dto.purpose,
        propertyCategory: dto.propertyCategory,
        variant: dto.variant,
        title: dto.title.trim(),
        address: dto.address.trim(),
        locality: dto.locality.trim(),
        city: dto.city.trim(),
        pincode: dto.pincode?.trim() || '400001',
        areaSqFt: dto.areaSqFt,
        priceMinor: BigInt(dto.priceMajor * 100),
        bedrooms: dto.bedrooms ?? 0,
        bathrooms: dto.bathrooms ?? 0,
        description: `${dto.submitterRole ?? 'Owner'}-submitted listing pending verification`,
        ownerName: dto.ownerName.trim(),
        ownerPhone: dto.phone.trim(),
        ownerEmail: dto.ownerEmail?.trim(),
        otpVerified: Boolean(dto.otpCode),
        status: 'submitted',
        duplicateFlag: Boolean(dup),
        duplicateMatchTitle: dup?.title,
      },
    });

    return {
      submissionId: sub.id,
      trackingCode: sub.trackingCode,
      status: sub.status,
      message: `Submission ${sub.trackingCode} logged in verification queue. It remains non-public until Admin approves it.`,
    };
  }

  @Get('submissions/track')
  @ApiOperation({ summary: 'Track owner submission review status by trackingCode' })
  async trackSubmission(@Query('code') code: string) {
    const sub = await this.prisma.ownerPropertySubmission.findUnique({
      where: { trackingCode: (code ?? '').trim().toUpperCase() },
    });
    if (!sub) throw new NotFoundException('Submission tracking code not found');
    return toPlainJson({
      trackingCode: sub.trackingCode,
      title: sub.title,
      city: sub.city,
      locality: sub.locality,
      status: sub.status,
      otpVerified: sub.otpVerified,
      correctionRequestReason: sub.correctionRequestReason,
      assignedInspector: sub.assignedInspector,
      updatedAt: sub.updatedAt,
    });
  }
}
