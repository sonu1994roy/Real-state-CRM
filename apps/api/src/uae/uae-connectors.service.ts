import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { listableStock, UaeInventoryService } from './uae-inventory.service';
import { UaeTenantService } from './uae-tenant.service';
import type {
  UaeConnectorPullDto,
  UaeExternalCrmSyncDto,
  UaeStockItemDto,
} from './uae.dto';

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.startsWith('10.') ||
    lower.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(lower) ||
    lower.startsWith('169.254.')
  ) {
    return true;
  }
  return false;
}

/**
 * Translates external developer, Property Finder, or Bayut JSON payloads into normalized UaeStockItemDto items.
 */
export function normalizeExternalFeedItems(
  provider: 'developer_feed' | 'property_finder' | 'bayut',
  rawItems: Record<string, unknown>[],
  nowIso = new Date().toISOString(),
): UaeStockItemDto[] {
  return rawItems.map((raw, idx) => {
    const str = (keys: string[], fallback = '') => {
      for (const k of keys) {
        const val = raw[k];
        if (typeof val === 'string' && val.trim()) return val.trim();
      }
      return fallback;
    };
    const num = (keys: string[], fallback = 0) => {
      for (const k of keys) {
        const val = raw[k];
        if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
        if (typeof val === 'string' && val.trim() && Number.isFinite(Number(val))) {
          return Math.round(Number(val));
        }
      }
      return fallback;
    };

    const rawTx = str(['transaction', 'offering_type', 'purpose']).toLowerCase();
    const transaction: 'buy' | 'rent' =
      rawTx.includes('rent') || rawTx === 'rr' || rawTx === 'for-rent' ? 'rent' : 'buy';

    const rawType = str(['propertyType', 'completion_status', 'completionStatus']).toLowerCase();
    const propertyType: 'ready' | 'off_plan' = rawType.includes('off') ? 'off_plan' : 'ready';

    const rawStatus = str(['status']).toLowerCase();
    const status: UaeStockItemDto['status'] =
      rawStatus === 'held' || rawStatus === 'sold' || rawStatus === 'rented' || rawStatus === 'withdrawn'
        ? rawStatus
        : 'available';

    const fallbackExt = `${provider}-${idx + 1}`;
    const externalId = str(['externalId', 'reference_number', 'externalID', 'id'], fallbackExt);
    const title = str(['title', 'title_en', 'name'], `${provider} Listing ${externalId}`);
    const community = str(['community', 'community_name', 'location'], 'Dubai Marina');
    const description = str(['description', 'description_en'], `${title} in ${community}, Dubai.`);

    const images = Array.isArray(raw.images)
      ? raw.images.filter((x): x is string => typeof x === 'string' && x.startsWith('https://'))
      : undefined;

    return {
      externalId,
      observedAt: str(['observedAt', 'updated_at', 'timestamp'], nowIso),
      status,
      transaction,
      propertyType,
      title,
      ...(str(['titleAr', 'title_ar', 'title_l1']) ? { titleAr: str(['titleAr', 'title_ar', 'title_l1']) } : {}),
      community,
      ...(str(['communityAr', 'community_ar']) ? { communityAr: str(['communityAr', 'community_ar']) } : {}),
      description,
      ...(str(['descriptionAr', 'description_ar']) ? { descriptionAr: str(['descriptionAr', 'description_ar']) } : {}),
      bedrooms: Math.max(0, num(['bedrooms', 'bedrooms_count', 'rooms'], 2)),
      bathrooms: Math.max(1, num(['bathrooms', 'bathrooms_count', 'baths'], 2)),
      areaSqFt: Math.max(100, num(['areaSqFt', 'size_sqft', 'area'], 1150)),
      priceAed: Math.max(1000, num(['priceAed', 'price_aed', 'price'], 1850000)),
      ...(images?.length ? { images } : {}),
      ...(str(['permitNumber', 'trakheesi_permit'])
        ? { permitNumber: str(['permitNumber', 'trakheesi_permit']) }
        : {}),
      ...(str(['permitExpiresAt', 'permit_expiry', 'permitValidUntil'])
        ? { permitExpiresAt: str(['permitExpiresAt', 'permit_expiry', 'permitValidUntil']) }
        : {}),
      ...(str(['madmounUrl', 'dld_madmoun_url', 'madmounLink'])
        ? { madmounUrl: str(['madmounUrl', 'dld_madmoun_url', 'madmounLink']) }
        : {}),
      ...(str(['madmounQrUrl', 'dld_qr_url', 'madmounQr'])
        ? { madmounQrUrl: str(['madmounQrUrl', 'dld_qr_url', 'madmounQr']) }
        : {}),
    };
  });
}

@Injectable()
export class UaeConnectorsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UaeConnectorsService.name);
  private syncTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
    private readonly inventory: UaeInventoryService,
  ) {}

  onModuleInit(): void {
    const intervalMs = Number(process.env.UAE_AUTO_SYNC_INTERVAL_MS ?? 0);
    if (intervalMs >= 60_000) {
      this.syncTimer = setInterval(() => {
        void this.runScheduledHealthCheck();
      }, intervalMs);
    }
  }

  onModuleDestroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
    }
  }

  async runScheduledHealthCheck(): Promise<void> {
    try {
      const tenantId = await this.tenant.publicTenantId();
      const staleCutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
      const expired = await this.prisma.propertyListing.updateMany({
        where: {
          tenantId,
          uaeSourceId: { not: null },
          publishStatus: 'published',
          OR: [{ sourceUpdatedAt: { lt: staleCutoff } }, { permitExpiresAt: { lte: new Date() } }],
        },
        data: { publishStatus: 'unpublished', verified: false },
      });
      await this.prisma.uaeConnectorRun.create({
        data: {
          tenantId,
          connectorCode: 'developer_feed',
          direction: 'inbound_inventory',
          status: 'success',
          summary: `Scheduled DLD permit & freshness sweep unpublished ${expired.count} stale records`,
          recordsCount: expired.count,
          triggeredBy: 'scheduler',
        },
      });
    } catch (err) {
      this.logger.warn(
        `UAE scheduled freshness sweep skipped: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async pullFromSource(actor: AuthenticatedActor, code: string, dto: UaeConnectorPullDto) {
    const tenantId = await this.tenant.staffTenantId(actor);
    let rawItems: Record<string, unknown>[] = dto.items ?? [];

    if (dto.feedUrl) {
      const parsed = new URL(dto.feedUrl);
      if (parsed.protocol !== 'https:' || isPrivateOrLocalHost(parsed.hostname)) {
        throw new BadRequestException('Feed URL must use HTTPS on a public host');
      }
      const res = await fetch(dto.feedUrl, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        await this.prisma.uaeConnectorRun.create({
          data: {
            tenantId,
            connectorCode: dto.provider,
            direction: 'inbound_inventory',
            status: 'failed',
            summary: `HTTP ${res.status} pulling feed for ${code}`,
            recordsCount: 0,
            triggeredBy: actor.email,
          },
        });
        throw new BadRequestException(`External provider feed returned HTTP ${res.status}`);
      }
      const json = (await res.json()) as unknown;
      rawItems = Array.isArray(json)
        ? (json as Record<string, unknown>[])
        : Array.isArray((json as { items?: unknown }).items)
          ? ((json as { items: Record<string, unknown>[] }).items)
          : [];
    }

    if (!rawItems.length) {
      throw new BadRequestException('Provide either feedUrl returning items or a non-empty items array');
    }

    const normalized = normalizeExternalFeedItems(dto.provider, rawItems);
    const result = await this.inventory.sync(actor, code, normalized);

    await this.prisma.uaeConnectorRun.create({
      data: {
        tenantId,
        connectorCode: dto.provider,
        direction: 'inbound_inventory',
        status: 'success',
        summary: `Source ${code} (${dto.provider}): ${result.created} added, ${result.updated} updated, ${result.ignored} ignored`,
        recordsCount: normalized.length,
        triggeredBy: actor.email,
      },
    });

    return { ...result, provider: dto.provider, processed: normalized.length };
  }

  async syncBuyerToExternalCrm(
    actor: AuthenticatedActor,
    buyerId: string,
    dto: UaeExternalCrmSyncDto,
  ) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const buyer = await this.prisma.uaeBuyerRequest.findFirst({
      where: { id: buyerId, tenantId },
      include: { lead: true },
    });
    if (!buyer) throw new NotFoundException('Dubai buyer enquiry not found');

    const webhookUrl = process.env.UAE_EXTERNAL_CRM_WEBHOOK_URL;
    const payload = {
      provider: dto.provider,
      reference: `DXB-${buyer.leadId.slice(-10).toUpperCase()}`,
      leadId: buyer.leadId,
      name: buyer.lead.name,
      phone: buyer.lead.phone,
      email: buyer.lead.email,
      stage: buyer.lead.stage,
      scorePoints: buyer.lead.scorePoints,
      requirements: buyer.requirements,
      locale: buyer.locale,
      syncedAt: new Date().toISOString(),
    };

    let mode: 'live' | 'sandbox' = 'sandbox';
    if (webhookUrl) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.UAE_EXTERNAL_CRM_API_KEY
            ? { Authorization: `Bearer ${process.env.UAE_EXTERNAL_CRM_API_KEY}` }
            : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        await this.prisma.uaeConnectorRun.create({
          data: {
            tenantId,
            connectorCode: dto.provider,
            direction: 'outbound_crm',
            status: 'failed',
            summary: `CRM push failed (${res.status}) for ${buyer.lead.name}`,
            recordsCount: 0,
            triggeredBy: actor.email,
          },
        });
        throw new BadRequestException(`External CRM adapter rejected sync (${res.status})`);
      }
      mode = 'live';
    }

    await this.prisma.$transaction([
      this.prisma.uaeConnectorRun.create({
        data: {
          tenantId,
          connectorCode: dto.provider,
          direction: 'outbound_crm',
          status: 'success',
          summary: `Synced ${buyer.lead.name} to ${dto.provider} (${mode})`,
          recordsCount: 1,
          triggeredBy: actor.email,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          tenantId,
          actor: actor.email,
          action: 'UAE_EXTERNAL_CRM_SYNC',
          entity: `Lead:${buyer.leadId}`,
          details: `Exported to ${dto.provider} via ${mode} adapter`,
        },
      }),
    ]);

    return { synced: true, provider: dto.provider, mode, reference: payload.reference };
  }

  async listConnectors(actor: AuthenticatedActor) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const runs = await this.prisma.uaeConnectorRun.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const whatsappLive = Boolean(
      process.env.UAE_WHATSAPP_PHONE_NUMBER_ID && process.env.UAE_WHATSAPP_TOKEN,
    );
    const externalCrmLive = Boolean(process.env.UAE_EXTERNAL_CRM_WEBHOOK_URL);
    const openAiLive = Boolean(process.env.OPENAI_API_KEY && process.env.UAE_OPENAI_MODEL);

    return {
      connectors: [
        {
          code: 'property_finder',
          name: 'Property Finder XML/JSON Adapter',
          category: 'inventory_feed' as const,
          configured: true,
          mode: 'live' as const,
          details: 'Normalizes Trakheesi permit, Madmoun QR, and EN/AR listing metadata.',
        },
        {
          code: 'bayut',
          name: 'Bayut / Dubizzle Feed Adapter',
          category: 'inventory_feed' as const,
          configured: true,
          mode: 'live' as const,
          details: 'Maps Bayut/Dubizzle sale and yearly AED rental payloads into verified drafts.',
        },
        {
          code: 'propspace',
          name: 'External UAE CRM Bridge (PropSpace / HubSpot)',
          category: 'crm_sync' as const,
          configured: externalCrmLive,
          mode: externalCrmLive ? ('live' as const) : ('sandbox' as const),
          details: externalCrmLive
            ? 'Streaming buyer & score payloads to UAE_EXTERNAL_CRM_WEBHOOK_URL.'
            : 'Sandbox audit logging active; set UAE_EXTERNAL_CRM_WEBHOOK_URL for live push.',
        },
        {
          code: 'whatsapp_cloud',
          name: 'Meta WhatsApp Cloud API + Two-Way Bot',
          category: 'messaging' as const,
          configured: whatsappLive,
          mode: whatsappLive ? ('live' as const) : ('sandbox' as const),
          details: whatsappLive
            ? '24h session replies + approved EN/AR viewing templates enabled.'
            : 'Webhook ingestion active; configure UAE_WHATSAPP_TOKEN for outbound delivery.',
        },
        {
          code: 'openai_concierge',
          name: 'AI Discovery, Scoring & Investor Intelligence',
          category: 'compliance' as const,
          configured: openAiLive,
          mode: openAiLive ? ('live' as const) : ('sandbox' as const),
          details: openAiLive
            ? 'OpenAI structured schema active with PII scrubbing.'
            : 'Deterministic EN/AR parser & rule scoring fallback active.',
        },
      ],
      runs: runs.map((r) => ({
        id: r.id,
        connectorCode: r.connectorCode,
        direction: r.direction as 'inbound_inventory' | 'outbound_crm',
        status: r.status as 'success' | 'partial' | 'failed',
        summary: r.summary,
        recordsCount: r.recordsCount,
        triggeredBy: r.triggeredBy,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async getAnalytics(actor: AuthenticatedActor) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const now = new Date();
    const soon = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const dubaiWhere = { tenantId, uaeSourceId: { not: null }, deletedAt: null };

    const [
      publishedStockCount,
      totalStockCount,
      expiringPermitsSoonCount,
      buyers,
      requestedViewingsCount,
      scheduledViewingsCount,
      investorAgg,
      aiActiveConversationsCount,
      humanHandoffConversationsCount,
      openWhatsappWindowCount,
      recentSyncRunsCount,
    ] = await this.prisma.$transaction([
      this.prisma.propertyListing.count({ where: listableStock(tenantId, now) }),
      this.prisma.propertyListing.count({ where: dubaiWhere }),
      this.prisma.propertyListing.count({
        where: {
          ...dubaiWhere,
          publishStatus: 'published',
          permitExpiresAt: { gt: now, lte: soon },
        },
      }),
      this.prisma.lead.findMany({
        where: { tenantId, deletedAt: null, uaeBuyerRequest: { isNot: null } },
        select: { score: true, scorePoints: true },
      }),
      this.prisma.siteVisit.count({ where: { tenantId, status: 'requested' } }),
      this.prisma.siteVisit.count({ where: { tenantId, status: 'scheduled' } }),
      this.prisma.investorOpportunity.aggregate({
        where: { tenantId },
        _count: { _all: true },
        _sum: { budgetMinor: true },
      }),
      this.prisma.uaeConversation.count({ where: { tenantId, status: 'ai_active' } }),
      this.prisma.uaeConversation.count({ where: { tenantId, status: 'human_handoff' } }),
      this.prisma.uaeConversation.count({
        where: { tenantId, windowExpiresAt: { gt: now }, status: { not: 'opted_out' } },
      }),
      this.prisma.uaeConnectorRun.count({ where: { tenantId } }),
    ]);

    const buyersTotal = buyers.length;
    const buyersHotCount = buyers.filter((b) => b.score === 'hot').length;
    const buyersWarmCount = buyers.filter((b) => b.score === 'warm').length;
    const buyersColdCount = buyers.filter((b) => b.score === 'cold').length;
    const avgBuyerScore =
      buyersTotal > 0
        ? Math.round(buyers.reduce((s, b) => s + b.scorePoints, 0) / buyersTotal)
        : 0;

    return {
      publishedStockCount,
      totalStockCount,
      expiringPermitsSoonCount,
      buyersTotal,
      buyersHotCount,
      buyersWarmCount,
      buyersColdCount,
      avgBuyerScore,
      requestedViewingsCount,
      scheduledViewingsCount,
      investorOpportunitiesCount: investorAgg._count._all,
      investorMandateTotalAed: Math.round(Number(investorAgg._sum.budgetMinor ?? 0n) / 100),
      aiActiveConversationsCount,
      humanHandoffConversationsCount,
      openWhatsappWindowCount,
      recentSyncRunsCount,
    };
  }
}
