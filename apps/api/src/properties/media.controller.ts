import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
  BulkImportPropertiesDto,
  RecordPriceHistoryDto,
  UpsertPropertyMediaDto,
} from '../ai/ai.dto';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { createPresignedS3PutUrl } from './s3-signer';
import { PresignUploadDto, resolveStorageConfig } from './storage-and-listings.controller';

function mapMedia(row: {
  id: string;
  propertyId: string;
  kind: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  sceneGroup: string | null;
  floorLabel: string | null;
  hotspotsJson: Prisma.JsonValue;
  roomSpecsJson: Prisma.JsonValue;
  displayOrder: number;
  published: boolean;
  createdAt: Date;
}) {
  return {
    id: row.id,
    propertyId: row.propertyId,
    kind: row.kind,
    title: row.title,
    url: row.url,
    thumbnailUrl: row.thumbnailUrl,
    sceneGroup: row.sceneGroup,
    floorLabel: row.floorLabel,
    hotspots: Array.isArray(row.hotspotsJson) ? row.hotspotsJson : [],
    roomSpecs: Array.isArray(row.roomSpecsJson) ? row.roomSpecsJson : [],
    displayOrder: row.displayOrder,
    published: row.published,
    createdAt: row.createdAt.toISOString(),
  };
}

@ApiTags('Public Property Media & Virtual Experience')
@Controller('public/listings')
export class PropertyMediaPublicController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':idOrSlug/media')
  @ApiOperation({ summary: 'Get published 360 panoramas, 3D GLB models, floor plans & video assets' })
  async getPublicMedia(@Param('idOrSlug') idOrSlug: string) {
    const property = await this.prisma.propertyListing.findFirst({
      where: {
        publishStatus: 'published',
        deletedAt: null,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      select: { id: true },
    });
    if (!property) throw new NotFoundException('Published listing not found');
    const assets = await this.prisma.propertyMediaAsset.findMany({
      where: { propertyId: property.id, published: true },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return assets.map(mapMedia);
  }
}

@ApiTags('Central Property Media & History')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm/properties')
export class PropertyMediaAdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':propertyId/media')
  @RequirePermissions('listings:read')
  @ApiOperation({ summary: 'List all 360, 3D, floor plan & photo media assets for a property' })
  async listMedia(@Param('propertyId') propertyId: string, @Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.propertyMediaAsset.findMany({
      where: { tenantId: req.actor.tenantId, propertyId },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(mapMedia);
  }

  @Post('media/presign')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Generate direct-to-S3 pre-signed PUT upload URL for large 3D/360/video/image files' })
  async presignUpload(@Req() req: { actor: AuthenticatedActor }, @Body() dto: PresignUploadDto) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: req.actor.tenantId } });
    const cfg = tenant ? resolveStorageConfig(tenant.configJson) : resolveStorageConfig({});
    const maxBytes = (cfg.maxUploadMb || 250) * 1024 * 1024;
    if (dto.sizeBytes > maxBytes) {
      throw new BadRequestException(`File exceeds tenant S3 upload limit (${cfg.maxUploadMb} MB)`);
    }

    const safeFile = dto.filename.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 80) || 'asset.bin';
    const propSegment = dto.propertyId?.replace(/[^a-zA-Z0-9_-]/g, '') || 'draft';
    const objectKey = `tenants/${req.actor.tenantId}/properties/${propSegment}/${Date.now()}-${safeFile}`;

    if (cfg.enabled && cfg.provider !== 'local' && cfg.accessKeyId && cfg.secretPlain) {
      const uploadUrl = createPresignedS3PutUrl({
        endpoint: cfg.endpoint,
        region: cfg.region,
        bucket: cfg.bucket,
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretPlain,
        objectKey,
        forcePathStyle: cfg.forcePathStyle,
        expiresInSeconds: 900,
      });
      const base = cfg.publicBaseUrl.trim()
        ? cfg.publicBaseUrl.trim().replace(/\/$/, '')
        : `${cfg.endpoint.replace(/\/$/, '')}/${cfg.bucket}`;
      return {
        method: 'PUT',
        uploadUrl,
        publicUrl: `${base}/${objectKey}`,
        objectKey,
        provider: cfg.provider,
        expiresInSeconds: 900,
        headers: { 'Content-Type': dto.contentType || 'application/octet-stream' },
      };
    }

    return {
      method: 'LOCAL',
      uploadUrl: '',
      publicUrl: `/media/${objectKey}`,
      objectKey,
      provider: 'local',
      expiresInSeconds: 900,
      headers: {},
    };
  }

  @Post(':propertyId/media')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Attach a 360 panorama, 3D GLB/GLTF model, floor plan, or video asset' })
  async addMedia(
    @Param('propertyId') propertyId: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() body: UpsertPropertyMediaDto,
  ) {
    const prop = await this.prisma.propertyListing.findFirst({
      where: { id: propertyId, tenantId: req.actor.tenantId },
    });
    if (!prop) throw new NotFoundException('Property listing not found');

    const created = await this.prisma.propertyMediaAsset.create({
      data: {
        tenantId: req.actor.tenantId,
        propertyId,
        kind: body.kind,
        title: body.title.trim(),
        url: body.url.trim(),
        thumbnailUrl: body.thumbnailUrl?.trim() ?? null,
        sceneGroup: body.sceneGroup?.trim() ?? null,
        floorLabel: body.floorLabel?.trim() ?? null,
        hotspotsJson: (body.hotspots ?? []) as Prisma.InputJsonValue,
        roomSpecsJson: (body.roomSpecs ?? []) as Prisma.InputJsonValue,
        displayOrder: body.displayOrder ?? 0,
        published: body.published ?? true,
      },
    });
    return mapMedia(created);
  }

  @Patch('media/:id')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Update media metadata, order, hotspots, or published visibility' })
  async updateMedia(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() body: Partial<UpsertPropertyMediaDto>,
  ) {
    const existing = await this.prisma.propertyMediaAsset.findFirst({
      where: { id, tenantId: req.actor.tenantId },
    });
    if (!existing) throw new NotFoundException('Media asset not found');
    const updated = await this.prisma.propertyMediaAsset.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.url !== undefined && { url: body.url.trim() }),
        ...(body.sceneGroup !== undefined && { sceneGroup: body.sceneGroup?.trim() ?? null }),
        ...(body.floorLabel !== undefined && { floorLabel: body.floorLabel?.trim() ?? null }),
        ...(body.hotspots !== undefined && { hotspotsJson: body.hotspots as Prisma.InputJsonValue }),
        ...(body.roomSpecs !== undefined && {
          roomSpecsJson: body.roomSpecs as Prisma.InputJsonValue,
        }),
        ...(body.displayOrder !== undefined && { displayOrder: body.displayOrder }),
        ...(body.published !== undefined && { published: body.published }),
      },
    });
    return mapMedia(updated);
  }

  @Delete('media/:id')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Remove property media asset' })
  async deleteMedia(@Param('id') id: string, @Req() req: { actor: AuthenticatedActor }) {
    const existing = await this.prisma.propertyMediaAsset.findFirst({
      where: { id, tenantId: req.actor.tenantId },
    });
    if (!existing) throw new NotFoundException('Media asset not found');
    await this.prisma.propertyMediaAsset.delete({ where: { id } });
    return { deleted: true, id };
  }

  @Get(':propertyId/history')
  @RequirePermissions('listings:read')
  @ApiOperation({ summary: 'Get property price and status audit history' })
  async listHistory(@Param('propertyId') propertyId: string, @Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.propertyPriceHistory.findMany({
      where: { tenantId: req.actor.tenantId, propertyId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((h) => ({
      id: h.id,
      propertyId: h.propertyId,
      previousPriceMinor: h.previousPriceMinor !== null ? Number(h.previousPriceMinor) : null,
      newPriceMinor: Number(h.newPriceMinor),
      previousStatus: h.previousStatus,
      newStatus: h.newStatus,
      changedBy: h.changedBy,
      reason: h.reason,
      createdAt: h.createdAt.toISOString(),
    }));
  }

  @Post(':propertyId/history')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Update property price & status while recording price history' })
  async recordHistory(
    @Param('propertyId') propertyId: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() body: RecordPriceHistoryDto,
  ) {
    const prop = await this.prisma.propertyListing.findFirst({
      where: { id: propertyId, tenantId: req.actor.tenantId },
    });
    if (!prop) throw new NotFoundException('Property listing not found');

    const [entry] = await this.prisma.$transaction([
      this.prisma.propertyPriceHistory.create({
        data: {
          tenantId: req.actor.tenantId,
          propertyId,
          previousPriceMinor: prop.priceMinor,
          newPriceMinor: BigInt(body.newPriceMinor),
          previousStatus: prop.status,
          newStatus: body.newStatus,
          changedBy: req.actor.name,
          reason: body.reason?.trim() ?? null,
        },
      }),
      this.prisma.propertyListing.update({
        where: { id: propertyId },
        data: {
          priceMinor: BigInt(body.newPriceMinor),
          status: body.newStatus,
        },
      }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        tenantId: req.actor.tenantId,
        actor: req.actor.name,
        action: 'Update property price/status',
        entity: propertyId,
        details: `${Number(prop.priceMinor)} -> ${body.newPriceMinor} (${body.newStatus})`,
      },
    });

    return {
      id: entry.id,
      propertyId: entry.propertyId,
      previousPriceMinor: entry.previousPriceMinor !== null ? Number(entry.previousPriceMinor) : null,
      newPriceMinor: Number(entry.newPriceMinor),
      previousStatus: entry.previousStatus,
      newStatus: entry.newStatus,
      changedBy: entry.changedBy,
      reason: entry.reason,
      createdAt: entry.createdAt.toISOString(),
    };
  }

  @Post('bulk-import')
  @RequirePermissions('listings:write')
  @ApiOperation({ summary: 'Bulk import properties with duplicate detection' })
  async bulkImport(@Req() req: { actor: AuthenticatedActor }, @Body() body: BulkImportPropertiesDto) {
    let created = 0;
    let duplicates = 0;
    for (const item of body.items) {
      const existing = await this.prisma.propertyListing.findFirst({
        where: {
          tenantId: req.actor.tenantId,
          deletedAt: null,
          title: { equals: item.title.trim(), mode: 'insensitive' },
          locality: { equals: item.locality.trim(), mode: 'insensitive' },
        },
      });
      if (existing) {
        duplicates++;
        continue;
      }
      const slug = `${item.title}-${item.locality}-${Date.now()}-${created}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 100);
      await this.prisma.propertyListing.create({
        data: {
          tenantId: req.actor.tenantId,
          slug,
          variant: item.type,
          transaction: item.type === 'rental' ? 'Rent' : 'Buy',
          status: 'available',
          publishStatus: 'draft',
          verified: false,
          title: item.title.trim(),
          subtitle: `${item.locality}, ${item.city}`,
          address: `${item.locality}, ${item.city}`,
          locality: item.locality.trim(),
          city: item.city.trim(),
          areaSqFt: item.areaSqFt,
          priceMinor: BigInt(item.priceMinor),
          description: `${item.title.trim()} imported into central inventory.`,
          ownerName: item.ownerName?.trim() || 'Inventory Import',
          marketSource: item.type === 'builder_unit' ? 'developer' : 'secondary',
        },
      });
      created++;
    }
    return { created, duplicates };
  }
}
