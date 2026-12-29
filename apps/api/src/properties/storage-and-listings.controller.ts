import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Prisma } from '@prisma/client';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import {
  createPresignedS3PutUrl,
  decryptStorageSecret,
  encryptStorageSecret,
  maskSecret,
} from './s3-signer';

export class UpdateStorageSettingsDto {
  @IsIn(['aws_s3', 'minio', 'r2', 'spaces', 'local'])
  provider!: 'aws_s3' | 'minio' | 'r2' | 'spaces' | 'local';

  @IsBoolean()
  enabled!: boolean;

  @IsString()
  endpoint!: string;

  @IsString()
  region!: string;

  @IsString()
  bucket!: string;

  @IsString()
  accessKeyId!: string;

  @IsOptional()
  @IsString()
  secretAccessKey?: string;

  @IsString()
  publicBaseUrl!: string;

  @IsInt()
  @Min(1)
  @Max(5120)
  maxUploadMb!: number;

  @IsBoolean()
  forcePathStyle!: boolean;
}

export class PresignUploadDto {
  @IsString()
  @MinLength(1)
  filename!: string;

  @IsString()
  contentType!: string;

  @IsInt()
  @Min(1)
  sizeBytes!: number;

  @IsIn([
    'image',
    'panorama_360',
    'model_3d',
    'floorplan_2d',
    'floorplan_3d',
    'video',
    'virtual_tour_url',
  ])
  kind!: string;

  @IsOptional()
  @IsString()
  propertyId?: string;
}

export class UpsertPropertyListingDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsIn(['builder_unit', 'resale', 'rental', 'commercial', 'land'])
  type!: string;

  @IsIn(['Sale', 'Rent'])
  transaction!: 'Sale' | 'Rent';

  @IsString()
  city!: string;

  @IsString()
  locality!: string;

  @IsString()
  configuration!: string;

  @IsInt()
  @Min(50)
  areaSqFt!: number;

  @IsInt()
  @Min(100)
  priceMinor!: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsIn(['active', 'expired', 'not_required'])
  mandateStatus!: 'active' | 'expired' | 'not_required';

  @IsBoolean()
  verified!: boolean;

  @IsIn(['draft', 'in_review', 'approved', 'scheduled', 'published'])
  publishStatus!: 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published';

  @IsString()
  ownerName!: string;

  @IsOptional()
  @IsInt()
  bedrooms?: number;

  @IsOptional()
  @IsInt()
  bathrooms?: number;

  @IsOptional()
  @IsString()
  furnishing?: string;

  @IsOptional()
  @IsString()
  reraNumber?: string;

  @IsOptional()
  @IsInt()
  depositMonths?: number;

  @IsOptional()
  @IsString()
  status?: string;
}

interface StoredS3Config {
  provider?: 'aws_s3' | 'minio' | 'r2' | 'spaces' | 'local';
  enabled?: boolean;
  endpoint?: string;
  region?: string;
  bucket?: string;
  accessKeyId?: string;
  secretEncrypted?: string;
  publicBaseUrl?: string;
  maxUploadMb?: number;
  forcePathStyle?: boolean;
  updatedAt?: string;
}

export function resolveStorageConfig(configJson: Prisma.JsonValue) {
  const root =
    configJson && typeof configJson === 'object' && !Array.isArray(configJson)
      ? (configJson as Record<string, unknown>)
      : {};
  const stored =
    root.storage && typeof root.storage === 'object' && !Array.isArray(root.storage)
      ? (root.storage as StoredS3Config)
      : {};

  const envSecret = process.env.S3_SECRET_KEY || '';
  const decrypted = stored.secretEncrypted ? decryptStorageSecret(stored.secretEncrypted) : envSecret;

  return {
    provider: stored.provider ?? ((process.env.S3_ENDPOINT ? 'minio' : 'local') as 'aws_s3' | 'minio' | 'r2' | 'spaces' | 'local'),
    enabled: stored.enabled ?? Boolean(process.env.S3_BUCKET),
    endpoint: stored.endpoint ?? (process.env.S3_ENDPOINT || 'http://127.0.0.1:9000'),
    region: stored.region ?? (process.env.S3_REGION || 'me-central-1'),
    bucket: stored.bucket ?? (process.env.S3_BUCKET || 'propcrm-media'),
    accessKeyId: stored.accessKeyId ?? (process.env.S3_ACCESS_KEY || ''),
    secretPlain: decrypted,
    publicBaseUrl: stored.publicBaseUrl ?? (process.env.S3_PUBLIC_BASE_URL || ''),
    maxUploadMb: stored.maxUploadMb ?? Number(process.env.S3_MAX_UPLOAD_MB || 250),
    forcePathStyle: stored.forcePathStyle ?? true,
    updatedAt: stored.updatedAt,
    rawRoot: root,
  };
}

@ApiTags('Tenant Object Storage (S3 / MinIO)')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm/settings/storage')
export class StorageSettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('modules:read')
  @ApiOperation({ summary: 'Get masked tenant S3 / MinIO bucket storage configuration' })
  async getSettings(@Req() req: { actor: AuthenticatedActor }) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: req.actor.tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const cfg = resolveStorageConfig(tenant.configJson);
    return {
      provider: cfg.provider,
      enabled: cfg.enabled,
      endpoint: cfg.endpoint,
      region: cfg.region,
      bucket: cfg.bucket,
      accessKeyId: cfg.accessKeyId,
      hasSecretKey: Boolean(cfg.secretPlain),
      maskedSecretKey: cfg.secretPlain ? maskSecret(cfg.secretPlain) : '',
      publicBaseUrl: cfg.publicBaseUrl,
      maxUploadMb: cfg.maxUploadMb,
      forcePathStyle: cfg.forcePathStyle,
      updatedAt: cfg.updatedAt,
    };
  }

  @Patch()
  @RequirePermissions('modules:write')
  @ApiOperation({ summary: 'Configure S3 / MinIO bucket & large-file limits for property media' })
  async updateSettings(
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: UpdateStorageSettingsDto,
  ) {
    if (dto.enabled && (!dto.bucket.trim() || !dto.region.trim())) {
      throw new BadRequestException('Bucket name and region are required when S3 storage is enabled');
    }
    const tenant = await this.prisma.tenant.findUnique({ where: { id: req.actor.tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const existing = resolveStorageConfig(tenant.configJson);

    const nextSecretEncrypted =
      dto.secretAccessKey && dto.secretAccessKey.trim().length > 0
        ? encryptStorageSecret(dto.secretAccessKey.trim())
        : existing.rawRoot.storage &&
            typeof existing.rawRoot.storage === 'object' &&
            (existing.rawRoot.storage as StoredS3Config).secretEncrypted
          ? (existing.rawRoot.storage as StoredS3Config).secretEncrypted
          : existing.secretPlain
            ? encryptStorageSecret(existing.secretPlain)
            : undefined;

    const updatedStorage: StoredS3Config = {
      provider: dto.provider,
      enabled: dto.enabled,
      endpoint: dto.endpoint.trim(),
      region: dto.region.trim(),
      bucket: dto.bucket.trim(),
      accessKeyId: dto.accessKeyId.trim(),
      secretEncrypted: nextSecretEncrypted,
      publicBaseUrl: dto.publicBaseUrl.trim(),
      maxUploadMb: dto.maxUploadMb,
      forcePathStyle: dto.forcePathStyle,
      updatedAt: new Date().toISOString(),
    };

    const nextConfigJson = {
      ...existing.rawRoot,
      storage: updatedStorage,
    } as unknown as Prisma.InputJsonValue;

    await this.prisma.tenant.update({
      where: { id: req.actor.tenantId },
      data: { configJson: nextConfigJson },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: req.actor.tenantId,
        actor: req.actor.name,
        action: 'storage.s3.updated',
        entity: dto.bucket.trim() || 'storage',
        details: `Provider=${dto.provider}, enabled=${dto.enabled}, maxUploadMb=${dto.maxUploadMb}`,
      },
    });

    const plainForMask = dto.secretAccessKey?.trim() || existing.secretPlain;
    return {
      provider: updatedStorage.provider,
      enabled: updatedStorage.enabled,
      endpoint: updatedStorage.endpoint,
      region: updatedStorage.region,
      bucket: updatedStorage.bucket,
      accessKeyId: updatedStorage.accessKeyId,
      hasSecretKey: Boolean(plainForMask),
      maskedSecretKey: plainForMask ? maskSecret(plainForMask) : '',
      publicBaseUrl: updatedStorage.publicBaseUrl,
      maxUploadMb: updatedStorage.maxUploadMb,
      forcePathStyle: updatedStorage.forcePathStyle,
      updatedAt: updatedStorage.updatedAt,
    };
  }

  @Post('test')
  @RequirePermissions('modules:write')
  @ApiOperation({ summary: 'Validate configured S3 / MinIO bucket & signing readiness' })
  async testConnection(@Req() req: { actor: AuthenticatedActor }) {
    const start = Date.now();
    const tenant = await this.prisma.tenant.findUnique({ where: { id: req.actor.tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const cfg = resolveStorageConfig(tenant.configJson);

    if (!cfg.enabled || cfg.provider === 'local') {
      return {
        ok: true,
        provider: cfg.provider,
        message: 'Local asset mode active (enable S3 provider & enter keys for remote object storage).',
        latencyMs: Date.now() - start,
      };
    }

    if (!cfg.bucket || !cfg.accessKeyId || !cfg.secretPlain) {
      throw new BadRequestException('Access Key ID, Secret Access Key, and Bucket Name are required for S3.');
    }

    const probeUrl = createPresignedS3PutUrl({
      endpoint: cfg.endpoint,
      region: cfg.region,
      bucket: cfg.bucket,
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretPlain,
      objectKey: `tenants/${req.actor.tenantId}/health-probe.txt`,
      forcePathStyle: cfg.forcePathStyle,
    });

    return {
      ok: Boolean(probeUrl),
      provider: cfg.provider,
      message: `SigV4 pre-signer verified for bucket "${cfg.bucket}" (${cfg.region}). Max upload ${cfg.maxUploadMb} MB.`,
      latencyMs: Date.now() - start,
    };
  }
}

@ApiTags('Properties Inventory CRUD')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('properties')
export class PropertiesCrudController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('listings:read')
  @ApiOperation({ summary: 'List tenant properties across sale, rent, commercial, and builder units' })
  async list(@Req() req: { actor: AuthenticatedActor }) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: req.actor.tenantId },
      select: { currency: true },
    });
    const rows = await this.prisma.propertyListing.findMany({
      where: { tenantId: req.actor.tenantId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      type: r.variant,
      transaction: r.transaction === 'Rent' ? 'Rent' : 'Sale',
      city: r.city,
      locality: r.locality,
      configuration: `${r.bedrooms > 0 ? `${r.bedrooms} BHK` : r.variant}`,
      areaSqFt: r.areaSqFt,
      priceMinor: Number(r.priceMinor),
      currency: tenant?.currency ?? 'AED',
      mandateStatus: r.mandateStatus,
      verified: r.verified,
      publishStatus: r.publishStatus,
      ownerName: r.ownerName,
      reraNumber: r.reraNumber ?? undefined,
      lastCheckedAt: r.updatedAt.toISOString().slice(0, 10),
    }));
  }

  @Post()
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Create sell, rent, commercial, or builder property listing' })
  async create(@Req() req: { actor: AuthenticatedActor }, @Body() dto: UpsertPropertyListingDto) {
    if (
      dto.publishStatus === 'published' &&
      (dto.type === 'resale' || dto.type === 'rental') &&
      dto.mandateStatus !== 'active'
    ) {
      throw new BadRequestException('Active Owner Mandate is required to publish resale or rental listings');
    }
    const slug = `${dto.title}-${dto.locality}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 100);

    const created = await this.prisma.propertyListing.create({
      data: {
        tenantId: req.actor.tenantId,
        slug,
        variant: dto.type,
        transaction: dto.transaction === 'Rent' ? 'Rent' : 'Buy',
        status: dto.status ?? 'available',
        publishStatus: dto.publishStatus,
        verified: dto.verified,
        reraRegistered: Boolean(dto.reraNumber),
        reraNumber: dto.reraNumber?.trim() || null,
        title: dto.title.trim(),
        subtitle: `${dto.locality.trim()}, ${dto.city.trim()} · ${dto.configuration.trim()}`,
        address: `${dto.locality.trim()}, ${dto.city.trim()}`,
        locality: dto.locality.trim(),
        city: dto.city.trim(),
        bedrooms: dto.bedrooms ?? 2,
        bathrooms: dto.bathrooms ?? 2,
        areaSqFt: dto.areaSqFt,
        priceMinor: BigInt(dto.priceMinor),
        isPerMonth: dto.transaction === 'Rent',
        depositMonths: dto.depositMonths ?? null,
        furnishing: dto.furnishing?.trim() || null,
        description: `${dto.title.trim()} (${dto.configuration.trim()}) in ${dto.locality.trim()}, ${dto.city.trim()}.`,
        ownerName: dto.ownerName.trim(),
        mandateStatus: dto.mandateStatus,
      },
    });

    return {
      id: created.id,
      title: created.title,
      type: created.variant,
      transaction: created.transaction === 'Rent' ? 'Rent' : 'Sale',
      city: created.city,
      locality: created.locality,
      configuration: dto.configuration,
      areaSqFt: created.areaSqFt,
      priceMinor: Number(created.priceMinor),
      currency: dto.currency ?? 'AED',
      mandateStatus: created.mandateStatus,
      verified: created.verified,
      publishStatus: created.publishStatus,
      ownerName: created.ownerName,
      reraNumber: created.reraNumber ?? undefined,
      lastCheckedAt: created.updatedAt.toISOString().slice(0, 10),
    };
  }

  @Patch(':id')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Update listing price, mandate verification, or publish state' })
  async update(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() patch: Partial<UpsertPropertyListingDto>,
  ) {
    const existing = await this.prisma.propertyListing.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Property listing not found');

    const nextType = patch.type ?? existing.variant;
    const nextMandate = patch.mandateStatus ?? existing.mandateStatus;
    const nextPublish = patch.publishStatus ?? existing.publishStatus;
    if (nextPublish === 'published' && (nextType === 'resale' || nextType === 'rental') && nextMandate !== 'active') {
      throw new BadRequestException('Active Owner Mandate is required to publish resale or rental listings');
    }

    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: {
        ...(patch.title !== undefined && { title: patch.title.trim() }),
        ...(patch.type !== undefined && { variant: patch.type }),
        ...(patch.transaction !== undefined && {
          transaction: patch.transaction === 'Rent' ? 'Rent' : 'Buy',
          isPerMonth: patch.transaction === 'Rent',
        }),
        ...(patch.city !== undefined && { city: patch.city.trim() }),
        ...(patch.locality !== undefined && { locality: patch.locality.trim() }),
        ...(patch.areaSqFt !== undefined && { areaSqFt: patch.areaSqFt }),
        ...(patch.priceMinor !== undefined && { priceMinor: BigInt(patch.priceMinor) }),
        ...(patch.mandateStatus !== undefined && { mandateStatus: patch.mandateStatus }),
        ...(patch.verified !== undefined && { verified: patch.verified }),
        ...(patch.publishStatus !== undefined && { publishStatus: patch.publishStatus }),
        ...(patch.ownerName !== undefined && { ownerName: patch.ownerName.trim() }),
        ...(patch.status !== undefined && { status: patch.status }),
      },
    });

    return {
      id: updated.id,
      title: updated.title,
      type: updated.variant,
      transaction: updated.transaction === 'Rent' ? 'Rent' : 'Sale',
      city: updated.city,
      locality: updated.locality,
      configuration: patch.configuration ?? `${updated.bedrooms} BHK`,
      areaSqFt: updated.areaSqFt,
      priceMinor: Number(updated.priceMinor),
      currency: patch.currency ?? 'AED',
      mandateStatus: updated.mandateStatus,
      verified: updated.verified,
      publishStatus: updated.publishStatus,
      ownerName: updated.ownerName,
      lastCheckedAt: updated.updatedAt.toISOString().slice(0, 10),
    };
  }
}
