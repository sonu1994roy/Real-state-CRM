import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import {
  JwtRbacGuard,
  RequirePermissions,
  buildLeadScopeWhere,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { toPlainJson } from '../common/json-helper';
import { PrismaService } from '../prisma/prisma.service';

export class CreateLeadDto {
  @IsString()
  name!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsString()
  projectName?: string;

  @IsOptional()
  @IsString()
  unitType?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetMajor?: number;
}

@ApiTags('CRM & Customer 360')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm')
export class CrmController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('leads')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'List leads filtered by actor RBAC data scope (own/team/tenant)' })
  async listLeads(@Req() req: { actor: AuthenticatedActor }) {
    const where = buildLeadScopeWhere(req.actor);
    const rows = await this.prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(rows);
  }

  @Get('leads/:id')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'Get single lead enforcing RBAC data scope' })
  async getLead(@Param('id') id: string, @Req() req: { actor: AuthenticatedActor }) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
      include: { activities: { orderBy: { createdAt: 'desc' } } },
    });
    if (!lead) throw new NotFoundException('Lead not found');

    if (
      (req.actor.dataScope === 'own' || req.actor.dataScope === 'team') &&
      lead.ownerId !== req.actor.userId &&
      lead.ownerName !== req.actor.name
    ) {
      throw new ForbiddenException('Record outside your assigned RBAC data scope');
    }
    return toPlainJson(lead);
  }

  @Post('leads')
  @RequirePermissions('leads:write')
  @ApiOperation({ summary: 'Create lead linked to deduplicated Contact identity' })
  async createLead(@Req() req: { actor: AuthenticatedActor }, @Body() dto: CreateLeadDto) {
    const contact = await this.prisma.contact.upsert({
      where: { tenantId_phone: { tenantId: req.actor.tenantId, phone: dto.phone.trim() } },
      update: { name: dto.name.trim() },
      create: {
        tenantId: req.actor.tenantId,
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        email: dto.email?.trim() || 'pending@propcrm.demo',
        city: 'Mumbai',
        roles: ['buyer'],
      },
    });

    const lead = await this.prisma.lead.create({
      data: {
        tenantId: req.actor.tenantId,
        contactId: contact.id,
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        email: contact.email,
        source: dto.source ?? 'Direct',
        projectName: dto.projectName ?? 'Horizon Reserve Worli',
        unitType: dto.unitType ?? '3 BHK',
        budgetMinor: BigInt((dto.budgetMajor ?? 18000000) * 100),
        ownerId: req.actor.userId,
        ownerName: req.actor.name,
        tags: ['CRM Capture'],
      },
    });
    return toPlainJson(lead);
  }

  @Patch('leads/:id/stage')
  @RequirePermissions('leads:write')
  @ApiOperation({ summary: 'Update lead stage (enforces lostReason when marking lost)' })
  async updateStage(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() body: { stage: string; lostReason?: string },
  ) {
    if (body.stage === 'lost' && !body.lostReason?.trim()) {
      throw new BadRequestException('lostReason is required when closing a lead as lost');
    }
    const lead = await this.prisma.lead.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!lead) throw new NotFoundException('Lead not found');

    const updated = await this.prisma.lead.update({
      where: { id: lead.id },
      data: { stage: body.stage, lostReason: body.lostReason },
    });
    return toPlainJson(updated);
  }

  @Get('customers')
  @RequirePermissions('contacts:read')
  @ApiOperation({ summary: 'List unified Customer 360 contacts' })
  async listCustomers(@Req() req: { actor: AuthenticatedActor }) {
    const contacts = await this.prisma.contact.findMany({
      where: { tenantId: req.actor.tenantId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(contacts);
  }

  @Get('customers/:id/360')
  @RequirePermissions('contacts:read')
  @ApiOperation({
    summary:
      'Consolidated Customer 360 profile (leads, bookings, leases, separate sales & rental ledgers, tickets)',
  })
  async getCustomer360(@Param('id') id: string, @Req() req: { actor: AuthenticatedActor }) {
    const contact = await this.prisma.contact.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
      include: {
        leads: {
          where: { deletedAt: null },
          include: { activities: { orderBy: { createdAt: 'desc' } }, siteVisits: true, tasks: true, callLogs: true },
        },
        bookings: { where: { deletedAt: null } },
        leases: { where: { deletedAt: null }, include: { invoices: true } },
        paymentTransactions: { orderBy: { createdAt: 'desc' } },
        supportTickets: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!contact) throw new NotFoundException('Customer contact not found');

    // Role-based field restriction: strip raw ledger amounts unless authorized for bookings/payments/admin
    const perms = new Set(req.actor.permissions);
    const canViewFinance =
      perms.has('*:*') || perms.has('payments:read') || perms.has('bookings:read');

    return toPlainJson({
      ...contact,
      paymentTransactions: canViewFinance ? contact.paymentTransactions : [],
      financialVisibilityRestricted: !canViewFinance,
    });
  }
}
