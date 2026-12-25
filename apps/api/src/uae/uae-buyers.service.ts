import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildLeadScopeWhere, type AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeArabicDigits } from './uae-discovery';
import {
  UAE_NOTICE_VERSION,
  type UaeBuyerStageDto,
  type UaeEnquiryDto,
  type UaeViewingUpdateDto,
} from './uae.dto';
import { listableStock } from './uae-inventory.service';
import { UaeTenantService, uaeTransaction } from './uae-tenant.service';

const PAGE_SIZE = 30;

export function dubaiPhone(value: string) {
  const digits = normalizeArabicDigits(value)
    .replace(/[\s()-]/gu, '')
    .replace(/^00/u, '+');
  const formatted = /^0[245679]\d{7,8}$/u.test(digits) ? '+971' + digits.slice(1) : digits;
  if (!/^\+[1-9]\d{7,14}$/u.test(formatted)) {
    throw new BadRequestException('Enter a phone number with its country code');
  }
  return formatted;
}

export function qualifyBuyer(
  input: Pick<UaeEnquiryDto, 'requirements' | 'listingId' | 'viewingAt'>,
) {
  let points = 10;
  const reasons = ['Requested an adviser follow-up'];
  const signals = [
    [input.requirements?.transaction, 15, 'Transaction preference supplied'],
    [input.requirements?.maxPriceAed, 25, 'Budget supplied'],
    [input.requirements?.community, 15, 'Community supplied'],
    [input.requirements?.bedrooms != null, 10, 'Bedroom preference supplied'],
    [input.listingId, 10, 'Selected a property'],
    [input.viewingAt, 15, 'Requested a viewing'],
  ] as const;
  for (const [present, weight, reason] of signals) {
    if (present) {
      points += weight;
      reasons.push(reason);
    }
  }
  return { points, reasons, temperature: points >= 75 ? 'hot' : points >= 40 ? 'warm' : 'cold' };
}

function viewingTime(value: string) {
  const requested = new Date(value);
  if (requested.getTime() <= Date.now() || requested.getTime() > Date.now() + 90 * 86_400_000) {
    throw new BadRequestException('Choose a viewing time within the next 90 days');
  }
  return requested.toISOString();
}

function receipt(row: { leadId: string; consentAt: Date }) {
  return {
    reference: 'DXB-' + row.leadId.slice(-10).toUpperCase(),
    receivedAt: row.consentAt,
  };
}

export function buyerScope(
  tenantId: string,
  actor: AuthenticatedActor,
): Prisma.UaeBuyerRequestWhereInput {
  const leadScope = buildLeadScopeWhere(actor) as Prisma.LeadWhereInput;
  if (leadScope.OR) {
    leadScope.OR = [{ ownerId: actor.userId }];
  }
  return { tenantId, lead: leadScope };
}

@Injectable()
export class UaeBuyersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
  ) {}

  async submit(input: UaeEnquiryDto) {
    const tenantId = await this.tenant.publicTenantId();
    if (!input.consentAccepted || (input.contactChannel === 'email' && !input.email)) {
      throw new BadRequestException(
        'Accept enquiry contact and provide the selected contact details',
      );
    }
    if (input.viewingAt && !input.listingId) {
      throw new BadRequestException('Select a property to request a viewing');
    }
    const phone = dubaiPhone(input.phone);
    const email = input.email?.toLowerCase() ?? '';
    const score = qualifyBuyer(input);
    const requestWhere = { tenantId_requestId: { tenantId, requestId: input.requestId } };

    return uaeTransaction(this.prisma, async (tx) => {
      const existing = await tx.uaeBuyerRequest.findUnique({ where: requestWhere });
      if (existing) return receipt(existing);

      const scheduledAt = input.viewingAt ? viewingTime(input.viewingAt) : undefined;
      const listing = input.listingId
        ? await tx.propertyListing.findFirst({
            where: { ...listableStock(tenantId), id: input.listingId },
          })
        : null;
      if (input.listingId && !listing) {
        throw new ConflictException('The selected property is no longer available');
      }

      const adviserEmail = process.env.UAE_ADVISOR_EMAIL?.trim().toLowerCase();
      const adviser = adviserEmail
        ? await tx.user.findFirst({
            where: {
              tenantId,
              email: adviserEmail,
              active: true,
              blockedAt: null,
              deletedAt: null,
              persona: { in: ['agent', 'manager', 'admin'] },
            },
            select: { id: true, name: true },
          })
        : null;
      const contact = await tx.contact.upsert({
        where: { tenantId_phone: { tenantId, phone } },
        update: {},
        create: {
          tenantId,
          phone,
          name: input.name,
          email,
          city: 'Dubai',
          country: 'Unspecified',
          roles: [
            input.requirements?.transaction === 'rent' || listing?.transaction === 'Rent'
              ? 'tenant'
              : 'buyer',
          ],
          consentMarketing: false,
          consentWhatsApp: false,
          consentVersion: UAE_NOTICE_VERSION,
        },
      });
      if (contact.deletedAt) throw new ConflictException('An adviser needs to review this enquiry');

      const requirements = Object.fromEntries(
        Object.entries(input.requirements ?? {}).filter(([, value]) => value != null),
      );
      const ownerName = adviser?.name ?? 'Advisory desk';
      const projectName = listing?.title ?? 'Dubai property enquiry';
      const nextFollowUpAt = new Date(Date.now() + 4 * 60 * 60 * 1000);
      const isRental =
        input.requirements?.transaction === 'rent' || listing?.transaction === 'Rent';
      const lead = await tx.lead.create({
        data: {
          tenantId,
          phone,
          name: input.name,
          email,
          contactId: contact.id,
          source: 'UAE website',
          campaign: 'dubai_discovery',
          pipeline: isRental ? 'rental' : 'resale_buyer',
          propertyId: listing?.id,
          projectName,
          country: 'Unspecified',
          unitType:
            input.requirements?.bedrooms != null
              ? String(input.requirements.bedrooms) + ' bedrooms'
              : 'Unspecified',
          budgetMinor: BigInt(input.requirements?.maxPriceAed ?? 0) * 100n,
          currency: 'AED',
          score: score.temperature,
          scorePoints: score.points,
          tags: ['Dubai website'],
          ownerId: adviser?.id,
          ownerName,
          nextFollowUpAt,
          activities: {
            create: {
              tenantId,
              type: 'system',
              title: 'Dubai enquiry received',
              description:
                'Contact requested through ' +
                input.contactChannel +
                '. Notice ' +
                UAE_NOTICE_VERSION,
              actor: 'Dubai website',
            },
          },
          tasks: {
            create: {
              tenantId,
              leadName: input.name,
              title: scheduledAt ? 'Review viewing request' : 'Respond to property enquiry',
              type: 'follow_up',
              dueAt: nextFollowUpAt.toISOString(),
              priority: score.temperature === 'hot' ? 'High' : 'Medium',
              assignee: ownerName,
            },
          },
          ...(scheduledAt && {
            siteVisits: {
              create: {
                tenantId,
                leadName: input.name,
                projectName,
                scheduledAt,
                agentName: ownerName,
                pickupLocation: listing?.locality ?? 'Dubai',
                status: 'requested',
              },
            },
          }),
        },
      });
      const request = await tx.uaeBuyerRequest.create({
        data: {
          tenantId,
          leadId: lead.id,
          requestId: input.requestId,
          locale: input.locale,
          requirements,
          scoreReasons: score.reasons,
          contactChannel: input.contactChannel,
          noticeVersion: UAE_NOTICE_VERSION,
        },
      });
      return receipt(request);
    });
  }

  async list(actor: AuthenticatedActor, page: number) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const where = buyerScope(tenantId, actor);
    const [total, open, viewingRequests, rows] = await this.prisma.$transaction([
      this.prisma.uaeBuyerRequest.count({ where }),
      this.prisma.uaeBuyerRequest.count({
        where: { ...where, AND: [{ lead: { stage: { not: 'lost' } } }] },
      }),
      this.prisma.siteVisit.count({
        where: {
          tenantId,
          status: 'requested',
          lead: { ...(where.lead as Prisma.LeadWhereInput), uaeBuyerRequest: { isNot: null } },
        },
      }),
      this.prisma.uaeBuyerRequest.findMany({
        where,
        orderBy: [{ consentAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          lead: {
            select: {
              name: true,
              phone: true,
              email: true,
              projectName: true,
              stage: true,
              scorePoints: true,
              score: true,
              ownerName: true,
              nextFollowUpAt: true,
              lostReason: true,
              siteVisits: {
                where: { tenantId },
                orderBy: { createdAt: 'desc' },
                take: 1,
                include: { uaeNotices: { select: { status: true, scheduledAt: true } } },
              },
            },
          },
        },
      }),
    ]);
    return { rows, total, open, viewingRequests, page, pageSize: PAGE_SIZE };
  }

  async updateStage(actor: AuthenticatedActor, id: string, input: UaeBuyerStageDto) {
    const tenantId = await this.tenant.staffTenantId(actor);
    if (input.stage === 'lost' && !input.lostReason) {
      throw new BadRequestException('Record why the enquiry was closed');
    }
    return uaeTransaction(this.prisma, async (tx) => {
      const request = await tx.uaeBuyerRequest.findFirst({
        where: { id, ...buyerScope(tenantId, actor) },
        include: { lead: { select: { stage: true } } },
      });
      if (!request) throw new NotFoundException('Buyer enquiry not found');
      if (request.lead.stage !== input.stage) {
        await tx.lead.update({
          where: { id: request.leadId },
          data: {
            stage: input.stage,
            lostReason: input.stage === 'lost' ? input.lostReason : null,
            ...(input.stage === 'contacted' && { lastContactedAt: new Date() }),
          },
        });
        if (input.stage === 'lost') {
          await tx.siteVisit.updateMany({
            where: { tenantId, leadId: request.leadId, status: { in: ['requested', 'scheduled'] } },
            data: { status: 'cancelled' },
          });
        }
        await tx.leadActivity.create({
          data: {
            tenantId,
            leadId: request.leadId,
            type: 'stage_change',
            title: 'Dubai enquiry stage changed',
            description: input.stage,
            actor: actor.name,
          },
        });
      }
      return { stage: input.stage };
    });
  }

  async updateViewing(actor: AuthenticatedActor, id: string, input: UaeViewingUpdateDto) {
    const tenantId = await this.tenant.staffTenantId(actor);
    return uaeTransaction(this.prisma, async (tx) => {
      const visit = await tx.siteVisit.findFirst({
        where: {
          id,
          tenantId,
          lead: {
            ...(buyerScope(tenantId, actor).lead as Prisma.LeadWhereInput),
            uaeBuyerRequest: { isNot: null },
          },
        },
        include: {
          lead: { select: { ownerName: true, ownerId: true, stage: true, propertyId: true } },
        },
      });
      if (!visit) throw new NotFoundException('Viewing request not found');
      if (visit.status === input.status && !input.scheduledAt) return visit;
      if (
        visit.status === 'cancelled' ||
        visit.status === 'completed' ||
        visit.lead.stage === 'lost'
      ) {
        throw new ConflictException('This viewing is closed');
      }
      if (
        input.status === 'completed' &&
        (visit.status !== 'scheduled' || new Date(visit.scheduledAt) > new Date())
      ) {
        throw new ConflictException('Only a confirmed viewing that has started can be completed');
      }
      let scheduledAt = visit.scheduledAt;
      let agentName = visit.agentName;
      if (input.status === 'scheduled') {
        scheduledAt = viewingTime(input.scheduledAt ?? visit.scheduledAt);
        const available =
          visit.lead.propertyId &&
          (await tx.propertyListing.findFirst({
            where: { ...listableStock(tenantId), id: visit.lead.propertyId },
            select: { id: true },
          }));
        if (!available) throw new ConflictException('The viewing property is no longer available');
        agentName = visit.lead.ownerId ? visit.lead.ownerName : actor.name;
        const start = new Date(scheduledAt).getTime();
        const hour = 60 * 60 * 1000;
        const overlap = await tx.siteVisit.findFirst({
          where: {
            tenantId,
            id: { not: id },
            agentName,
            status: 'scheduled',
            scheduledAt: {
              gt: new Date(start - hour).toISOString(),
              lt: new Date(start + hour).toISOString(),
            },
          },
          select: { id: true },
        });
        if (overlap)
          throw new ConflictException('The adviser already has a viewing within this hour');
      }
      const result = await tx.siteVisit.update({
        where: { id },
        data: { status: input.status, scheduledAt, agentName },
      });
      await tx.leadActivity.create({
        data: {
          tenantId,
          leadId: visit.leadId,
          type: 'visit',
          title: 'Dubai viewing ' + input.status,
          description: scheduledAt,
          actor: actor.name,
        },
      });
      return result;
    });
  }
}
