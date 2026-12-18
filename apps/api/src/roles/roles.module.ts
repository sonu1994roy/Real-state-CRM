import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { SaveRoleDto } from '../users/users.dto';
import { resolvePersonaAndPermissionsForRole } from '../users/users.service';

const DEFAULT_ROLES = [
  {
    roleName: 'Super Admin',
    dataScope: 'Tenant',
    leads: 'All + Export',
    inventory: 'All + Publish',
    bookings: 'Approve >5% Disc.',
    website: 'Publish + Settings',
    auditExport: 'Full Access',
    permissions: ['*:*'],
    isSystem: true,
  },
  {
    roleName: 'Sales Manager',
    dataScope: 'Team',
    leads: 'Team + Reassign',
    inventory: 'Read + Hold Approve',
    bookings: 'Request + 2% Disc.',
    website: 'None',
    auditExport: 'Team Only',
    permissions: ['leads:read', 'leads:write', 'leads:reassign', 'contacts:read', 'tasks:read', 'visits:read', 'projects:read', 'inventory:read', 'bookings:read', 'partners:read', 'reports:read'],
    isSystem: true,
  },
  {
    roleName: 'Sales Agent',
    dataScope: 'Own',
    leads: 'Own Only (Masked)',
    inventory: 'Read + 48h Hold',
    bookings: 'Create Request',
    website: 'None',
    auditExport: 'None',
    permissions: ['leads:read', 'leads:write', 'contacts:read', 'tasks:read', 'visits:read', 'inventory:read'],
    isSystem: true,
  },
  {
    roleName: 'Accounts Lead',
    dataScope: 'Tenant',
    leads: 'Read Summary',
    inventory: 'Read Booked',
    bookings: 'Collections + Refunds',
    website: 'None',
    auditExport: 'Finance CSV',
    permissions: ['contacts:read', 'bookings:read', 'bookings:write', 'payments:read', 'payments:write', 'collections:read', 'collections:write', 'leases:read', 'leases:write', 'reports:read'],
    isSystem: true,
  },
  {
    roleName: 'Content Editor',
    dataScope: 'Tenant',
    leads: 'None',
    inventory: 'Preview Only',
    bookings: 'None',
    website: 'Draft + Submit',
    auditExport: 'None',
    permissions: ['website:read', 'website:write', 'marketing:read', 'marketing:write'],
    isSystem: true,
  },
];

@ApiTags('Roles & RBAC Policy')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'List RBAC roles matrix for tenant (auto-initializes defaults)' })
  async listRoles(@Req() req: { actor: AuthenticatedActor }) {
    let rows = await this.prisma.roleDefinition.findMany({
      where: { tenantId: req.actor.tenantId },
      orderBy: [{ isSystem: 'desc' }, { roleName: 'asc' }],
    });
    if (rows.length === 0) {
      await this.prisma.roleDefinition.createMany({
        data: DEFAULT_ROLES.map((r) => ({ ...r, tenantId: req.actor.tenantId })),
        skipDuplicates: true,
      });
      rows = await this.prisma.roleDefinition.findMany({
        where: { tenantId: req.actor.tenantId },
        orderBy: [{ isSystem: 'desc' }, { roleName: 'asc' }],
      });
    }
    return rows.map((r) => ({
      roleName: r.roleName,
      dataScope: r.dataScope,
      leads: r.leads,
      inventory: r.inventory,
      bookings: r.bookings,
      website: r.website,
      auditExport: r.auditExport,
      permissions: r.permissions,
    }));
  }

  @Post()
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Create or update an RBAC role policy row in PostgreSQL' })
  async saveRole(@Req() req: { actor: AuthenticatedActor }, @Body() dto: SaveRoleDto) {
    const resolved = dto.permissions?.length
      ? dto.permissions
      : resolvePersonaAndPermissionsForRole(dto.roleName).permissions;
    const targetName = dto.originalRoleName?.trim() || dto.roleName.trim();

    const saved = await this.prisma.roleDefinition.upsert({
      where: { tenantId_roleName: { tenantId: req.actor.tenantId, roleName: targetName } },
      update: {
        roleName: dto.roleName.trim(),
        dataScope: dto.dataScope,
        leads: dto.leads,
        inventory: dto.inventory,
        bookings: dto.bookings,
        website: dto.website,
        auditExport: dto.auditExport,
        permissions: resolved,
      },
      create: {
        tenantId: req.actor.tenantId,
        roleName: dto.roleName.trim(),
        dataScope: dto.dataScope,
        leads: dto.leads,
        inventory: dto.inventory,
        bookings: dto.bookings,
        website: dto.website,
        auditExport: dto.auditExport,
        permissions: resolved,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: req.actor.tenantId,
        actor: req.actor.email,
        action: 'ROLE_SAVED',
        entity: `Role:${saved.roleName}`,
        details: `Updated RBAC policy (scope=${saved.dataScope}, bookings=${saved.bookings}, website=${saved.website})`,
      },
    });

    return {
      roleName: saved.roleName,
      dataScope: saved.dataScope,
      leads: saved.leads,
      inventory: saved.inventory,
      bookings: saved.bookings,
      website: saved.website,
      auditExport: saved.auditExport,
      permissions: saved.permissions,
    };
  }
}

@Module({
  controllers: [RolesController],
})
export class RolesModule {}
