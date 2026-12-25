import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type PropertyListing } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import {
  UAE_STOCK_FRESHNESS_MS,
  parseBuyerPreferences,
  UaeDiscoveryInterpreter,
} from './uae-discovery';
import type { UaeDiscoveryDto, UaeSourceDto, UaeStockItemDto } from './uae.dto';
import { UaeTenantService, uaeTransaction } from './uae-tenant.service';

const PUBLIC_PAGE_SIZE = 12;
const STAFF_PAGE_SIZE = 30;

export function listableStock(
  tenantId: string,
  now = new Date(),
): Prisma.PropertyListingWhereInput {
  return {
    tenantId,
    deletedAt: null,
    uaeSource: { disabledAt: null },
    status: 'available',
    publishStatus: 'published',
    verified: true,
    sourceUpdatedAt: { gte: new Date(now.getTime() - UAE_STOCK_FRESHNESS_MS) },
    permitExpiresAt: { gt: now },
    permitNumber: { not: null },
    madmounUrl: { not: null },
    madmounQrUrl: { not: null },
  };
}

function catalogueItem(row: PropertyListing) {
  return {
    id: row.id,
    title: row.title,
    titleAr: row.titleAr,
    community: row.locality,
    communityAr: row.localityAr,
    description: row.description,
    descriptionAr: row.descriptionAr,
    transaction: row.transaction === 'Rent' ? ('rent' as const) : ('buy' as const),
    propertyType: row.variant === 'off_plan' ? ('off_plan' as const) : ('ready' as const),
    priceAed: Number(row.priceMinor) / 100,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    areaSqFt: row.areaSqFt,
    imageUrl: row.images[0] ?? null,
    permitNumber: row.permitNumber,
    madmounUrl: row.madmounUrl,
    madmounQrUrl: row.madmounQrUrl,
  };
}

function isDldLink(value: string) {
  const url = new URL(value);
  return (
    url.protocol === 'https:' &&
    (url.hostname === 'dubailand.gov.ae' || url.hostname.endsWith('.dubailand.gov.ae'))
  );
}

function stockFields(item: UaeStockItemDto) {
  return {
    title: item.title,
    titleAr: item.titleAr ?? null,
    locality: item.community,
    localityAr: item.communityAr ?? null,
    description: item.description,
    descriptionAr: item.descriptionAr ?? null,
    transaction: item.transaction === 'rent' ? 'Rent' : 'Buy',
    variant: item.propertyType,
    priceMinor: BigInt(item.priceAed) * 100n,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    areaSqFt: item.areaSqFt,
    images: item.images ?? [],
    permitNumber: item.permitNumber ?? null,
    permitExpiresAt: item.permitExpiresAt ? new Date(item.permitExpiresAt) : null,
    madmounUrl: item.madmounUrl ?? null,
    madmounQrUrl: item.madmounQrUrl ?? null,
  };
}

function sameStockFields(before: PropertyListing, current: ReturnType<typeof stockFields>) {
  return (Object.keys(current) as (keyof typeof current)[]).every((key) => {
    const original = before[key];
    const next = current[key];
    if (original instanceof Date && next instanceof Date)
      return original.getTime() === next.getTime();
    if (Array.isArray(original) && Array.isArray(next)) {
      return (
        original.length === next.length && original.every((value, index) => value === next[index])
      );
    }
    return original === next;
  });
}

@Injectable()
export class UaeInventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
    private readonly interpreter: UaeDiscoveryInterpreter,
  ) {}

  async discover({ query, page = 1, ...explicit }: UaeDiscoveryDto) {
    const tenantId = await this.tenant.publicTenantId();
    const publicStock = listableStock(tenantId);
    let interpretation: 'model' | 'rules' | 'filters' = 'filters';
    let inferred: Omit<UaeDiscoveryDto, 'query' | 'page'> = {};
    if (query) {
      const locations = await this.prisma.propertyListing.findMany({
        where: publicStock,
        select: { locality: true, localityAr: true },
        distinct: ['locality', 'localityAr'],
        take: 500,
      });
      const communities = locations.flatMap(({ locality, localityAr }) =>
        localityAr ? [locality, localityAr] : [locality],
      );
      const modelFilters = await this.interpreter.fromModel(query);
      interpretation = modelFilters && Object.keys(modelFilters).length ? 'model' : 'rules';
      inferred = { ...parseBuyerPreferences(query, communities), ...modelFilters };
    }

    const filters = {
      ...inferred,
      ...Object.fromEntries(Object.entries(explicit).filter(([, v]) => v != null)),
    };
    const { community, transaction, propertyType, bedrooms, maxPriceAed } = filters;
    // Ask for a structured preference when no part of the query can be interpreted.
    if (query && !Object.keys(filters).length) {
      return { items: [], filters, total: 0, page, pageSize: PUBLIC_PAGE_SIZE, interpretation };
    }
    const where: Prisma.PropertyListingWhereInput = {
      ...publicStock,
      ...(community && {
        OR: [
          { locality: { contains: community, mode: 'insensitive' } },
          { localityAr: { contains: community, mode: 'insensitive' } },
        ],
      }),
      ...(transaction && { transaction: transaction === 'rent' ? 'Rent' : 'Buy' }),
      ...(propertyType && { variant: propertyType }),
      ...(bedrooms != null && { bedrooms }),
      ...(maxPriceAed && { priceMinor: { lte: BigInt(maxPriceAed) * 100n } }),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.propertyListing.count({ where }),
      this.prisma.propertyListing.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { sourceUpdatedAt: 'desc' }, { id: 'asc' }],
        take: PUBLIC_PAGE_SIZE,
        skip: (page - 1) * PUBLIC_PAGE_SIZE,
      }),
    ]);
    return {
      items: items.map(catalogueItem),
      filters,
      total,
      page,
      pageSize: PUBLIC_PAGE_SIZE,
      interpretation,
    };
  }

  async getStaffStock(actor: AuthenticatedActor, page: number) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const where = { tenantId, uaeSourceId: { not: null }, deletedAt: null };
    const [sources, total, publicTotal, rows] = await this.prisma.$transaction([
      this.prisma.uaeInventorySource.findMany({ where: { tenantId }, orderBy: { name: 'asc' } }),
      this.prisma.propertyListing.count({ where }),
      this.prisma.propertyListing.count({ where: listableStock(tenantId) }),
      this.prisma.propertyListing.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * STAFF_PAGE_SIZE,
        take: STAFF_PAGE_SIZE,
      }),
    ]);
    return {
      sources,
      total,
      publicTotal,
      page,
      pageSize: STAFF_PAGE_SIZE,
      rows: rows.map((row) => ({
        ...catalogueItem(row),
        sourceId: row.uaeSourceId,
        externalId: row.externalId,
        sourceUpdatedAt: row.sourceUpdatedAt,
        publishStatus: row.publishStatus,
        permitExpiresAt: row.permitExpiresAt,
        status: row.status,
      })),
    };
  }

  async registerSource(actor: AuthenticatedActor, input: UaeSourceDto) {
    const tenantId = await this.tenant.staffTenantId(actor);
    return uaeTransaction(this.prisma, async (tx) => {
      const existing = await tx.uaeInventorySource.findUnique({
        where: { tenantId_code: { tenantId, code: input.code } },
      });
      if (existing) throw new ConflictException('This source code is already registered');
      const source = await tx.uaeInventorySource.create({ data: { tenantId, ...input } });
      await tx.auditLog.create({
        data: {
          tenantId,
          actor: actor.name,
          action: 'Register inventory source',
          entity: source.id,
          details: input.code,
        },
      });
      return source;
    });
  }

  async setSourceActive(actor: AuthenticatedActor, code: string, active: boolean) {
    const tenantId = await this.tenant.staffTenantId(actor);
    return uaeTransaction(this.prisma, async (tx) => {
      const source = await tx.uaeInventorySource.findUnique({
        where: { tenantId_code: { tenantId, code } },
      });
      if (!source) throw new NotFoundException('Inventory source not found');
      if (active === !source.disabledAt) return source;

      const updated = await tx.uaeInventorySource.update({
        where: { id: source.id },
        data: { disabledAt: active ? null : new Date() },
      });
      if (!active) {
        await tx.propertyListing.updateMany({
          where: { tenantId, uaeSourceId: source.id, publishStatus: 'published' },
          data: { publishStatus: 'unpublished', verified: false },
        });
      }
      await tx.auditLog.create({
        data: {
          tenantId,
          actor: actor.name,
          action: active ? 'Enable inventory source' : 'Disable inventory source',
          entity: source.id,
          details: code,
        },
      });
      return updated;
    });
  }

  async sync(actor: AuthenticatedActor, code: string, items: UaeStockItemDto[]) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const now = new Date();
    if (!items.length || new Set(items.map((item) => item.externalId)).size !== items.length) {
      throw new BadRequestException('Provide a non-empty batch with unique external IDs');
    }
    for (const item of items) {
      if (new Date(item.observedAt) > now) {
        throw new BadRequestException('Inventory observation times must be in the past');
      }
      if (item.madmounUrl && !isDldLink(item.madmounUrl)) {
        throw new BadRequestException(
          'Madmoun verification links must point to Dubai Land Department',
        );
      }
    }

    return uaeTransaction(this.prisma, async (tx) => {
      const source = await tx.uaeInventorySource.findUnique({
        where: { tenantId_code: { tenantId, code } },
      });
      if (!source || source.disabledAt)
        throw new NotFoundException('Active inventory source not found');
      const existing = await tx.propertyListing.findMany({
        where: {
          tenantId,
          uaeSourceId: source.id,
          externalId: { in: items.map((item) => item.externalId) },
        },
      });
      const byExternalId = new Map(existing.map((row) => [row.externalId, row]));
      const counts = { created: 0, updated: 0, ignored: 0 };
      for (const item of items) {
        const row = byExternalId.get(item.externalId);
        const observedAt = new Date(item.observedAt);
        if (row?.deletedAt || (row?.sourceUpdatedAt && row.sourceUpdatedAt >= observedAt)) {
          counts.ignored++;
          continue;
        }
        const fields = stockFields(item);
        if (!row) {
          await tx.propertyListing.create({
            data: {
              ...fields,
              tenantId,
              city: 'Dubai',
              slug: 'dubai-' + source.id + '-' + encodeURIComponent(item.externalId),
              pincode: '',
              subtitle: '',
              address: item.community,
              ownerName: source.name,
              advisorName: 'Advisory desk',
              amenities: [],
              externalId: item.externalId,
              uaeSourceId: source.id,
              sourceUpdatedAt: observedAt,
              status: item.status,
              publishStatus: 'draft',
              verified: false,
            },
          });
          counts.created++;
          continue;
        }
        const needsReview =
          !sameStockFields(row, fields) ||
          item.status !== 'available' ||
          row.status !== 'available';
        await tx.propertyListing.update({
          where: { id: row.id },
          data: {
            ...fields,
            status: item.status,
            sourceUpdatedAt: observedAt,
            ...(needsReview && { publishStatus: 'draft', verified: false }),
          },
        });
        counts.updated++;
      }
      await tx.uaeInventorySource.update({
        where: { id: source.id },
        data: { lastSyncAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          actor: actor.name,
          action: 'Sync inventory source',
          entity: source.id,
          details: JSON.stringify(counts),
        },
      });
      return counts;
    });
  }

  async setPublication(actor: AuthenticatedActor, id: string, publish: boolean) {
    const tenantId = await this.tenant.staffTenantId(actor);
    return uaeTransaction(this.prisma, async (tx) => {
      const row = await tx.propertyListing.findFirst({
        where: { id, tenantId, uaeSourceId: { not: null }, deletedAt: null },
        include: { uaeSource: true },
      });
      if (!row) throw new NotFoundException('Dubai listing not found');
      const now = Date.now();
      const publishable =
        row.uaeSource &&
        !row.uaeSource.disabledAt &&
        row.status === 'available' &&
        row.sourceUpdatedAt &&
        row.sourceUpdatedAt.getTime() >= now - UAE_STOCK_FRESHNESS_MS &&
        row.permitNumber &&
        row.permitExpiresAt &&
        row.permitExpiresAt.getTime() > now &&
        row.madmounUrl &&
        isDldLink(row.madmounUrl) &&
        row.madmounQrUrl;
      if (publish && !publishable) {
        throw new ConflictException(
          'Publication requires available, current stock and a valid permit with its Madmoun QR',
        );
      }

      const publishStatus = publish ? 'published' : 'unpublished';
      if (row.publishStatus !== publishStatus) {
        await tx.propertyListing.update({
          where: { id },
          data: { publishStatus, verified: publish },
        });
        await tx.auditLog.create({
          data: {
            tenantId,
            actor: actor.name,
            action: publish ? 'Approve Dubai listing' : 'Unpublish Dubai listing',
            entity: id,
            details: row.permitNumber ?? 'No permit recorded',
          },
        });
      }
      return { id, publishStatus };
    });
  }
}
