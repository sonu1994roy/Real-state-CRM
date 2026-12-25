import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { InvestorOpportunity } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { UaeDiscoveryInterpreter } from './uae-discovery';
import type { UaeInvestorDto, UaeInvestorUpdateDto } from './uae.dto';
import { UaeTenantService, uaeTransaction } from './uae-tenant.service';

const PAGE_SIZE = 30;

function presentation(opportunity: InvestorOpportunity) {
  const { budgetMinor, ...fields } = opportunity;
  return { ...fields, budgetAed: budgetMinor === null ? null : Number(budgetMinor) / 100 };
}

@Injectable()
export class UaeInvestorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
    private readonly interpreter: UaeDiscoveryInterpreter,
  ) {}

  async brief(actor: AuthenticatedActor, excerpt: string) {
    await this.tenant.staffTenantId(actor);
    const brief = await this.interpreter.investorBrief(excerpt);
    if (!brief)
      throw new ConflictException(
        'AI research assistance is unavailable. You can enter the evidence and mandate manually.',
      );
    return brief;
  }

  async list(actor: AuthenticatedActor, page: number) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const stageCounts = this.prisma.investorOpportunity.groupBy({
      by: ['stage'],
      where: { tenantId },
      orderBy: { stage: 'asc' },
      _count: { _all: true },
    });
    const [groups, rows] = await this.prisma.$transaction([
      stageCounts,
      this.prisma.investorOpportunity.findMany({
        where: { tenantId },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return {
      rows: rows.map(presentation),
      stages: Object.fromEntries(groups.map((group) => [group.stage, group._count._all])),
      total: groups.reduce((sum, group) => sum + group._count._all, 0),
      page,
      pageSize: PAGE_SIZE,
    };
  }

  async save(actor: AuthenticatedActor, input: UaeInvestorDto | UaeInvestorUpdateDto, id?: string) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const stage = 'stage' in input ? input.stage : 'research';
    const listingId = input.listingId ?? null;
    if (
      ['qualified', 'presented', 'won'].includes(stage) &&
      (!input.budgetAed || !input.horizonMonths)
    ) {
      throw new BadRequestException(
        'Confirm the investor budget and time horizon before qualification',
      );
    }
    if (['presented', 'won'].includes(stage) && !listingId) {
      throw new BadRequestException(
        'Associate a listing with the opportunity before recording a presentation or a win',
      );
    }
    return uaeTransaction(this.prisma, async (tx) => {
      const existing = id
        ? await tx.investorOpportunity.findFirst({ where: { id, tenantId } })
        : null;
      if (id && !existing) throw new NotFoundException('Investor opportunity not found');
      if (listingId) {
        const listing = await tx.propertyListing.findFirst({
          where: {
            id: listingId,
            tenantId,
            deletedAt: null,
            uaeSourceId: { not: null },
            transaction: 'Buy',
          },
          select: { id: true },
        });
        if (!listing) throw new NotFoundException('Dubai sale listing not found');
      }
      const score =
        30 + (input.budgetAed ? 30 : 0) + (input.horizonMonths ? 20 : 0) + (listingId ? 20 : 0);
      const fields = {
        investorName: input.investorName,
        evidenceUrl: input.evidenceUrl,
        mandate: input.mandate,
        budgetMinor: input.budgetAed ? BigInt(input.budgetAed) * 100n : null,
        horizonMonths: input.horizonMonths ?? null,
        listingId,
        score,
        stage,
      };
      const result = existing
        ? await tx.investorOpportunity.update({ where: { id: existing.id }, data: fields })
        : await tx.investorOpportunity.create({ data: { ...fields, tenantId } });
      await tx.auditLog.create({
        data: {
          tenantId,
          actor: actor.name,
          action: existing ? 'Review investor opportunity' : 'Record investor evidence',
          entity: result.id,
          details: stage,
        },
      });
      return presentation(result);
    });
  }
}
