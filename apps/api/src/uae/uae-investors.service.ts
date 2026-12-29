import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { InvestorOpportunity } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { scoreAndMatchStock } from './uae-agent.service';
import { parseBuyerPreferences, UaeDiscoveryInterpreter } from './uae-discovery';
import { listableStock } from './uae-inventory.service';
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

  async enrichAndMatch(actor: AuthenticatedActor, investorId: string) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const row = await this.prisma.investorOpportunity.findFirst({
      where: { id: investorId, tenantId },
    });
    if (!row) throw new NotFoundException('Investor opportunity not found');

    const stock = await this.prisma.propertyListing.findMany({
      where: { ...listableStock(tenantId), transaction: 'Buy' },
      orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }],
      take: 60,
    });
    const communities = Array.from(
      new Set(stock.flatMap((s) => (s.localityAr ? [s.locality, s.localityAr] : [s.locality]))),
    );
    const inferred = parseBuyerPreferences(row.mandate, communities);
    const budgetAed = row.budgetMinor ? Math.round(Number(row.budgetMinor) / 100) : inferred.maxPriceAed;
    const matches = scoreAndMatchStock(stock, {
      ...inferred,
      transaction: 'buy',
      ...(budgetAed ? { maxPriceAed: budgetAed } : {}),
    });

    const checklist: string[] = [
      row.evidenceUrl ? 'Verified organisational evidence URL recorded' : 'Add approved source evidence URL',
      budgetAed ? `AED ${budgetAed.toLocaleString('en-AE')} capital envelope confirmed` : 'Confirm AED deployment budget',
      row.horizonMonths ? `${row.horizonMonths}-month hold horizon documented` : 'Confirm target exit horizon (months)',
      matches.length > 0
        ? `${matches.length} DLD-verified sale opportunities matched (${matches[0]?.title})`
        : 'Source matching DLD-verified sale inventory',
    ];

    const enrichedScore = Math.min(100, Math.max(row.score, 40 + (matches.length > 0 ? 25 : 0) + (budgetAed ? 15 : 0)));
    await this.prisma.auditLog.create({
      data: {
        tenantId,
        actor: actor.email,
        action: 'UAE_INVESTOR_AI_MATCH',
        entity: `Investor:${row.id}`,
        details: `Matched ${matches.length} assets against mandate for ${row.investorName}`,
      },
    });

    return {
      investorId: row.id,
      score: enrichedScore,
      diligenceChecklist: checklist,
      matches: matches.slice(0, 3),
    };
  }
}
