import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { PropertyListing } from '@prisma/client';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { EmailService } from '../mail/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { buyerScope, dubaiPhone, qualifyBuyer } from './uae-buyers.service';
import { parseBuyerPreferences, UaeDiscoveryInterpreter } from './uae-discovery';
import { listableStock } from './uae-inventory.service';
import { UaeTenantService } from './uae-tenant.service';
import {
  UAE_NOTICE_VERSION,
  type UaeConversationHandoffDto,
  type UaeConversationMessageDto,
  type UaeFiltersDto,
} from './uae.dto';

const PAGE_SIZE = 20;

export interface RankedListingMatch {
  id: string;
  title: string;
  titleAr: string | null;
  community: string;
  communityAr: string | null;
  description: string;
  descriptionAr: string | null;
  transaction: 'buy' | 'rent';
  propertyType: 'ready' | 'off_plan';
  priceAed: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  imageUrl: string | null;
  permitNumber: string | null;
  madmounUrl: string | null;
  madmounQrUrl: string | null;
  fitScore: number;
  matchReasons: string[];
}

export function scoreAndMatchStock(
  listings: PropertyListing[],
  filters: UaeFiltersDto,
): RankedListingMatch[] {
  const ranked: RankedListingMatch[] = [];
  for (const row of listings) {
    let score = 35;
    const reasons: string[] = [];
    const tx = row.transaction === 'Rent' ? 'rent' : 'buy';
    const propType = row.variant === 'off_plan' ? 'off_plan' : 'ready';
    const priceAed = Number(row.priceMinor) / 100;

    if (filters.transaction) {
      if (tx !== filters.transaction) continue;
      score += 25;
      reasons.push(`Matches ${tx.toUpperCase()} mandate`);
    }
    if (filters.propertyType) {
      if (propType === filters.propertyType) {
        score += 12;
        reasons.push(`Matches ${propType.replace('_', '-')} preference`);
      }
    }
    if (filters.community) {
      const target = filters.community.toLowerCase();
      const hit =
        row.locality.toLowerCase().includes(target) ||
        (row.localityAr?.toLowerCase().includes(target) ?? false);
      if (hit) {
        score += 20;
        reasons.push(`Located in ${row.locality}`);
      } else {
        score -= 10;
      }
    }
    if (filters.bedrooms != null) {
      if (row.bedrooms === filters.bedrooms) {
        score += 15;
        reasons.push(`${row.bedrooms === 0 ? 'Studio' : `${row.bedrooms} BR`} exact match`);
      } else if (Math.abs(row.bedrooms - filters.bedrooms) === 1) {
        score += 5;
        reasons.push(`Close bedroom layout (${row.bedrooms} BR)`);
      }
    }
    if (filters.maxPriceAed) {
      if (priceAed <= filters.maxPriceAed) {
        score += 15;
        reasons.push('Within AED budget ceiling');
      } else if (priceAed <= filters.maxPriceAed * 1.15) {
        score += 3;
        reasons.push('Slightly above target budget (+<=15%)');
      } else {
        continue;
      }
    }

    ranked.push({
      id: row.id,
      title: row.title,
      titleAr: row.titleAr,
      community: row.locality,
      communityAr: row.localityAr,
      description: row.description,
      descriptionAr: row.descriptionAr,
      transaction: tx,
      propertyType: propType,
      priceAed,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      areaSqFt: row.areaSqFt,
      imageUrl: row.images[0] ?? null,
      permitNumber: row.permitNumber,
      madmounUrl: row.madmounUrl,
      madmounQrUrl: row.madmounQrUrl,
      fitScore: Math.max(10, Math.min(100, score)),
      matchReasons: reasons.length ? reasons : ['Approved & verified Dubai inventory'],
    });
  }

  return ranked.sort((a, b) => b.fitScore - a.fitScore || a.priceAed - b.priceAed).slice(0, 5);
}

function buildFallbackReply(input: {
  locale: 'en' | 'ar';
  customerName: string;
  matches: RankedListingMatch[];
}): string {
  const first = input.matches[0];
  if (input.locale === 'ar') {
    if (!first) {
      return `مرحباً ${input.customerName}، شكراً لتواصلك مع كاسل آند نيست دبي. يرجى مشاركة المنطقة المفضلة وعدد الغرف والميزانية بالدرهم لنرشح لك أفضل العقارات المعتمدة.`;
    }
    const list = input.matches
      .slice(0, 3)
      .map((m, i) => `${i + 1}) ${m.titleAr ?? m.title} - ${m.priceAed.toLocaleString('ar-AE')} درهم`)
      .join(' | ');
    return `مرحباً ${input.customerName}، إليك أبرز العقارات المطابقة في دبي: ${list}. هل ترغب في حجز موعد للمعاينة؟`;
  }
  if (!first) {
    return `Hello ${input.customerName}, thank you for contacting Castle & Nest Dubai. Share your preferred community, bedroom count, and AED budget so our AI concierge can match verified listings.`;
  }
  const list = input.matches
    .slice(0, 3)
    .map((m, i) => `${i + 1}) ${m.title} (${m.community}) — AED ${m.priceAed.toLocaleString('en-AE')}`)
    .join(' | ');
  return `Hello ${input.customerName}, here are top verified Dubai matches for you: ${list}. Reply with a preferred date/time (Dubai GST) to book a private viewing.`;
}

function detectLocale(text: string): 'en' | 'ar' {
  return /[\u0600-\u06FF]/u.test(text) ? 'ar' : 'en';
}

function isOptOutMessage(text: string): boolean {
  const norm = text.trim().toLowerCase();
  return /\b(stop|unsubscribe|opt out|cancel messages)\b|إلغاء الاشتراك|توقف/u.test(norm);
}

function isHumanHandoffRequest(text: string): boolean {
  const norm = text.trim().toLowerCase();
  return /\b(human|agent|adviser|advisor|call me|speak to someone)\b|مستشار|اتصال|تحدث مع شخص/u.test(
    norm,
  );
}

@Injectable()
export class UaeAgentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
    private readonly interpreter: UaeDiscoveryInterpreter,
    @Optional() private readonly mail?: EmailService,
  ) {}

  async matchPropertiesForBuyer(actor: AuthenticatedActor, buyerRequestId: string) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const reqRow = await this.prisma.uaeBuyerRequest.findFirst({
      where: { id: buyerRequestId, ...buyerScope(tenantId, actor) },
      include: { lead: true },
    });
    if (!reqRow) throw new NotFoundException('Dubai buyer enquiry not found');

    const reqFilters = (reqRow.requirements ?? {}) as UaeFiltersDto;
    const stock = await this.prisma.propertyListing.findMany({
      where: listableStock(tenantId),
      orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }],
      take: 80,
    });
    const matches = scoreAndMatchStock(stock, reqFilters);
    const topFit = matches[0]?.fitScore ?? 45;
    const aiScore = Math.min(100, Math.round(reqRow.lead.scorePoints * 0.55 + topFit * 0.45));

    const locale = reqRow.locale === 'ar' ? 'ar' : 'en';
    const intentSummary = [
      reqFilters.transaction?.toUpperCase() ?? 'BUY/RENT',
      reqFilters.community ?? 'Dubai',
      reqFilters.bedrooms != null ? `${reqFilters.bedrooms} BR` : 'Flexible BR',
      reqFilters.maxPriceAed ? `<= AED ${reqFilters.maxPriceAed.toLocaleString('en-AE')}` : 'Open AED budget',
    ].join(' · ');

    const aiDraft =
      (await this.interpreter.buyerAssistantReply({
        locale,
        customerName: reqRow.lead.name,
        query: intentSummary,
        matches,
      })) ?? buildFallbackReply({ locale, customerName: reqRow.lead.name, matches });

    await this.prisma.leadActivity.create({
      data: {
        tenantId,
        leadId: reqRow.leadId,
        type: 'system',
        title: 'AI Buyer Property Matching Run',
        description: `Matched ${matches.length} Dubai listings (AI Score ${aiScore}/100): ${intentSummary}`,
        actor: actor.name,
      },
    });

    return {
      buyerId: reqRow.id,
      aiScore,
      intentSummary,
      matches,
      suggestedReply: aiDraft,
    };
  }

  verifyWebhookChallenge(mode?: string, token?: string, challenge?: string): string {
    const expected = process.env.UAE_WHATSAPP_VERIFY_TOKEN || 'propcrm-uae-verify';
    if (mode === 'subscribe' && token === expected && challenge) {
      return challenge;
    }
    throw new ForbiddenException('Invalid WhatsApp webhook verification token');
  }

  private assertValidSignature(rawBody: string | undefined, signatureHeader?: string): void {
    const secret = process.env.UAE_WHATSAPP_APP_SECRET;
    if (!secret) return;
    if (!signatureHeader || !rawBody) {
      throw new ForbiddenException('Missing X-Hub-Signature-256 header');
    }
    const expected = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex');
    const actualBuf = Buffer.from(signatureHeader);
    const expectedBuf = Buffer.from(expected);
    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      throw new ForbiddenException('Invalid WhatsApp webhook signature');
    }
  }

  private extractInboundMessages(payload: Record<string, unknown>): Array<{
    phone: string;
    name: string;
    text: string;
    providerMessageId?: string;
  }> {
    const entries = payload.entry as Array<{
      changes?: Array<{
        value?: {
          contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
          messages?: Array<{
            id?: string;
            from?: string;
            type?: string;
            text?: { body?: string };
          }>;
        };
      }>;
    }> | undefined;

    if (Array.isArray(entries)) {
      const results: Array<{ phone: string; name: string; text: string; providerMessageId?: string }> = [];
      for (const entry of entries) {
        for (const change of entry.changes ?? []) {
          const val = change.value;
          const contacts = val?.contacts ?? [];
          for (const msg of val?.messages ?? []) {
            const body = msg.text?.body?.trim();
            const rawFrom = msg.from?.trim();
            if (!body || !rawFrom) continue;
            const profileName =
              contacts.find((c) => c.wa_id === rawFrom)?.profile?.name?.trim() || 'WhatsApp Buyer';
            results.push({
              phone: rawFrom.startsWith('+') ? rawFrom : `+${rawFrom}`,
              name: profileName,
              text: body,
              providerMessageId: msg.id,
            });
          }
        }
      }
      return results;
    }

    // Simplified direct webhook payload for automated tests / sandbox UI
    const directPhone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
    const directText = typeof payload.text === 'string' ? payload.text.trim() : '';
    if (directPhone && directText) {
      return [
        {
          phone: directPhone,
          name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : 'Dubai Buyer',
          text: directText,
          providerMessageId: typeof payload.messageId === 'string' ? payload.messageId : undefined,
        },
      ];
    }
    return [];
  }

  private async dispatchWhatsAppText(toPhone: string, body: string): Promise<string | undefined> {
    const number = process.env.UAE_WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.UAE_WHATSAPP_TOKEN;
    const version = process.env.UAE_WHATSAPP_GRAPH_VERSION ?? 'v21.0';
    if (!number || !token) return undefined;

    try {
      const res = await fetch(`https://graph.facebook.com/${version}/${number}/messages`, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: toPhone.replace(/^\+/, ''),
          type: 'text',
          text: { body },
        }),
      });
      if (!res.ok) return undefined;
      const json = (await res.json()) as { messages?: Array<{ id?: string }> };
      return json.messages?.[0]?.id;
    } catch {
      return undefined;
    }
  }

  async handleWhatsAppWebhook(
    payload: Record<string, unknown>,
    rawBody?: string,
    signatureHeader?: string,
  ) {
    this.assertValidSignature(rawBody, signatureHeader);
    const tenantId = await this.tenant.publicTenantId();
    const inbound = this.extractInboundMessages(payload);
    if (inbound.length === 0) {
      return { processed: 0, conversations: [] };
    }

    const stock = await this.prisma.propertyListing.findMany({
      where: listableStock(tenantId),
      orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }],
      take: 80,
    });
    const communities = Array.from(
      new Set(stock.flatMap((s) => (s.localityAr ? [s.locality, s.localityAr] : [s.locality]))),
    );

    const processedIds: string[] = [];
    for (const msg of inbound) {
      const phone = dubaiPhone(msg.phone);
      const locale = detectLocale(msg.text);
      const now = new Date();
      const windowExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const contact = await this.prisma.contact.upsert({
        where: { tenantId_phone: { tenantId, phone } },
        update: { name: msg.name },
        create: {
          tenantId,
          phone,
          name: msg.name,
          email: '',
          city: 'Dubai',
          country: 'UAE',
          roles: ['buyer'],
          consentWhatsApp: true,
          consentVersion: UAE_NOTICE_VERSION,
        },
      });

      const modelParsed = await this.interpreter.fromModel(msg.text);
      const parsedFilters = {
        ...parseBuyerPreferences(msg.text, communities),
        ...modelParsed,
      };
      const matches = scoreAndMatchStock(stock, parsedFilters);
      const qual = qualifyBuyer({ requirements: parsedFilters });

      let lead = await this.prisma.lead.findFirst({
        where: { tenantId, contactId: contact.id, deletedAt: null },
        orderBy: { createdAt: 'desc' },
      });
      if (!lead) {
        lead = await this.prisma.lead.create({
          data: {
            tenantId,
            contactId: contact.id,
            name: msg.name,
            phone,
            email: contact.email,
            source: 'WhatsApp AI Agent',
            campaign: 'dubai_whatsapp_inbound',
            pipeline: parsedFilters.transaction === 'rent' ? 'rental' : 'resale_buyer',
            projectName: matches[0]?.title ?? 'Dubai Property Discovery',
            unitType: parsedFilters.bedrooms != null ? `${parsedFilters.bedrooms} bedrooms` : 'Unspecified',
            budgetMinor: BigInt(parsedFilters.maxPriceAed ?? 0) * 100n,
            currency: 'AED',
            score: qual.temperature,
            scorePoints: qual.points,
            ownerName: 'AI Concierge Desk',
            tags: ['WhatsApp Bot', 'Dubai'],
          },
        });
      }

      const existingConv = await this.prisma.uaeConversation.findUnique({
        where: { tenantId_phone: { tenantId, phone } },
      });

      const optedOut = isOptOutMessage(msg.text);
      const handoff = isHumanHandoffRequest(msg.text);
      const nextStatus = optedOut
        ? 'opted_out'
        : handoff || existingConv?.status === 'human_handoff'
          ? 'human_handoff'
          : 'ai_active';

      const intentSummary =
        Object.keys(parsedFilters).length > 0
          ? [
              parsedFilters.transaction?.toUpperCase(),
              parsedFilters.community,
              parsedFilters.bedrooms != null ? `${parsedFilters.bedrooms} BR` : undefined,
              parsedFilters.maxPriceAed
                ? `AED ${parsedFilters.maxPriceAed.toLocaleString('en-AE')}`
                : undefined,
            ]
              .filter(Boolean)
              .join(' · ')
          : existingConv?.intentSummary ?? 'General Dubai enquiry';

      const conv = await this.prisma.uaeConversation.upsert({
        where: { tenantId_phone: { tenantId, phone } },
        update: {
          leadId: lead.id,
          customerName: msg.name,
          locale,
          status: nextStatus,
          aiScore: Math.max(existingConv?.aiScore ?? 0, qual.points),
          intentSummary,
          lastInboundAt: now,
          windowExpiresAt,
          ...(optedOut ? { optedOutAt: now } : {}),
        },
        create: {
          tenantId,
          leadId: lead.id,
          phone,
          customerName: msg.name,
          locale,
          channel: 'whatsapp',
          status: nextStatus,
          aiScore: qual.points,
          intentSummary,
          assignedTo: 'Advisory desk',
          lastInboundAt: now,
          windowExpiresAt,
          ...(optedOut ? { optedOutAt: now } : {}),
        },
      });

      await this.prisma.uaeConversationMessage.create({
        data: {
          conversationId: conv.id,
          sender: 'buyer',
          body: msg.text,
          channel: 'whatsapp',
          providerMessageId: msg.providerMessageId,
        },
      });

      if (optedOut) {
        await this.prisma.contact.update({
          where: { id: contact.id },
          data: { consentWhatsApp: false },
        });
      } else if (nextStatus === 'ai_active') {
        const replyText =
          (await this.interpreter.buyerAssistantReply({
            locale,
            customerName: msg.name,
            query: msg.text,
            matches,
          })) ?? buildFallbackReply({ locale, customerName: msg.name, matches });

        const providerMsgId = await this.dispatchWhatsAppText(phone, replyText);
        await this.prisma.uaeConversationMessage.create({
          data: {
            conversationId: conv.id,
            sender: 'ai_agent',
            body: replyText,
            channel: 'whatsapp',
            providerMessageId: providerMsgId,
            metadataJson: { matchedIds: matches.slice(0, 3).map((m) => m.id) },
          },
        });
      }

      await this.prisma.leadActivity.create({
        data: {
          tenantId,
          leadId: lead.id,
          type: 'whatsapp',
          title: optedOut
            ? 'Buyer opted out of WhatsApp'
            : handoff
              ? 'Buyer requested human adviser handoff'
              : 'Inbound WhatsApp handled by AI Acquisition Agent',
          description: msg.text.slice(0, 200),
          actor: nextStatus === 'ai_active' ? 'AI Concierge' : msg.name,
        },
      });

      processedIds.push(conv.id);
    }

    return { processed: processedIds.length, conversations: processedIds };
  }

  async listConversations(actor: AuthenticatedActor, page: number) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const now = new Date();
    const [total, aiActiveCount, handoffCount, windowOpenCount, rows] = await this.prisma.$transaction([
      this.prisma.uaeConversation.count({ where: { tenantId } }),
      this.prisma.uaeConversation.count({ where: { tenantId, status: 'ai_active' } }),
      this.prisma.uaeConversation.count({ where: { tenantId, status: 'human_handoff' } }),
      this.prisma.uaeConversation.count({
        where: { tenantId, windowExpiresAt: { gt: now }, status: { not: 'opted_out' } },
      }),
      this.prisma.uaeConversation.findMany({
        where: { tenantId },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          messages: { orderBy: { createdAt: 'asc' }, take: 30 },
        },
      }),
    ]);

    return {
      rows: rows.map((r) => ({
        id: r.id,
        leadId: r.leadId,
        phone: r.phone,
        customerName: r.customerName,
        locale: r.locale === 'ar' ? ('ar' as const) : ('en' as const),
        channel: r.channel as 'whatsapp' | 'web' | 'email',
        status: r.status as 'ai_active' | 'human_handoff' | 'closed' | 'opted_out',
        aiScore: r.aiScore,
        intentSummary: r.intentSummary,
        assignedTo: r.assignedTo,
        lastInboundAt: r.lastInboundAt ? r.lastInboundAt.toISOString() : null,
        windowExpiresAt: r.windowExpiresAt ? r.windowExpiresAt.toISOString() : null,
        windowOpen24h: Boolean(r.windowExpiresAt && r.windowExpiresAt > now),
        optedOutAt: r.optedOutAt ? r.optedOutAt.toISOString() : null,
        updatedAt: r.updatedAt.toISOString(),
        messages: r.messages.map((m) => ({
          id: m.id,
          sender: m.sender as 'buyer' | 'ai_agent' | 'adviser',
          body: m.body,
          channel: m.channel as 'whatsapp' | 'email' | 'internal',
          providerMessageId: m.providerMessageId,
          createdAt: m.createdAt.toISOString(),
        })),
      })),
      total,
      page,
      pageSize: PAGE_SIZE,
      aiActiveCount,
      handoffCount,
      windowOpenCount,
    };
  }

  async sendAdviserMessage(
    actor: AuthenticatedActor,
    conversationId: string,
    dto: UaeConversationMessageDto,
  ) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const conv = await this.prisma.uaeConversation.findFirst({
      where: { id: conversationId, tenantId },
      include: { lead: { select: { email: true } } },
    });
    if (!conv) throw new NotFoundException('Dubai conversation not found');

    const channel = dto.channel ?? 'whatsapp';
    if (channel !== 'internal' && (conv.status === 'opted_out' || conv.optedOutAt)) {
      throw new ConflictException('Contact opted out of messaging. Only internal notes are permitted.');
    }

    if (
      channel === 'whatsapp' &&
      !dto.useTemplate &&
      (!conv.windowExpiresAt || conv.windowExpiresAt <= new Date())
    ) {
      throw new ConflictException(
        'Meta 24-hour WhatsApp customer service window has expired. Enable approved template mode or log an internal note.',
      );
    }

    let providerMessageId: string | undefined;
    if (channel === 'whatsapp') {
      providerMessageId = await this.dispatchWhatsAppText(conv.phone, dto.body);
    } else if (channel === 'email' && conv.lead?.email) {
      const sent = await this.mail?.sendEmail({
        to: conv.lead.email,
        subject: 'Castle & Nest Dubai — Property Advisory Update',
        text: dto.body,
        html: `<p>${dto.body}</p>`,
      });
      providerMessageId = sent?.id;
    }

    const msg = await this.prisma.uaeConversationMessage.create({
      data: {
        conversationId: conv.id,
        sender: 'adviser',
        body: dto.body,
        channel,
        providerMessageId,
      },
    });
    await this.prisma.uaeConversation.update({
      where: { id: conv.id },
      data: {
        assignedTo: actor.name,
        ...(channel !== 'internal' && conv.status === 'ai_active'
          ? { status: 'human_handoff' }
          : {}),
      },
    });

    return {
      id: msg.id,
      sender: msg.sender,
      body: msg.body,
      channel: msg.channel,
      providerMessageId: msg.providerMessageId,
      createdAt: msg.createdAt.toISOString(),
    };
  }

  async setHandoff(
    actor: AuthenticatedActor,
    conversationId: string,
    dto: UaeConversationHandoffDto,
  ) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const conv = await this.prisma.uaeConversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!conv) throw new NotFoundException('Dubai conversation not found');
    if (conv.status === 'opted_out') {
      throw new BadRequestException('Opted-out conversations cannot be re-enabled for AI sends');
    }

    const updated = await this.prisma.uaeConversation.update({
      where: { id: conv.id },
      data: {
        status: dto.status,
        ...(dto.assignedTo ? { assignedTo: dto.assignedTo } : {}),
      },
    });
    return {
      id: updated.id,
      status: updated.status,
      assignedTo: updated.assignedTo,
    };
  }
}
