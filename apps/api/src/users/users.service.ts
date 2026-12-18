import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { EmailService } from '../mail/email.service';
import { PrismaService } from '../prisma/prisma.service';
import type { BlockUserDto, CreateUserDto, UpdateUserDto } from './users.dto';

function sha256(val: string): string {
  return createHash('sha256').update(val).digest('hex');
}

export function resolvePersonaAndPermissionsForRole(roleLabel: string): {
  persona: string;
  permissions: string[];
} {
  const norm = roleLabel.trim().toLowerCase();
  if (norm.includes('super admin') || norm === 'admin') {
    return { persona: 'admin', permissions: ['*:*'] };
  }
  if (norm.includes('manager')) {
    return {
      persona: 'manager',
      permissions: [
        'leads:read',
        'leads:write',
        'leads:reassign',
        'contacts:read',
        'contacts:write',
        'tasks:read',
        'visits:read',
        'projects:read',
        'inventory:read',
        'bookings:read',
        'partners:read',
        'reports:read',
      ],
    };
  }
  if (norm.includes('account') || norm.includes('finance')) {
    return {
      persona: 'accounts',
      permissions: [
        'contacts:read',
        'bookings:read',
        'bookings:write',
        'payments:read',
        'payments:write',
        'collections:read',
        'collections:write',
        'leases:read',
        'leases:write',
        'reports:read',
      ],
    };
  }
  if (norm.includes('editor') || norm.includes('content') || norm.includes('marketing')) {
    return {
      persona: 'content_editor',
      permissions: ['website:read', 'website:write', 'marketing:read', 'marketing:write', 'media:write'],
    };
  }
  if (norm.includes('partner') || norm.includes('broker')) {
    return {
      persona: 'partner',
      permissions: ['leads:read', 'leads:write', 'partners:read', 'commissions:read'],
    };
  }
  return {
    persona: 'agent',
    permissions: ['leads:read', 'leads:write', 'contacts:read', 'contacts:write', 'tasks:read', 'visits:read', 'inventory:read'],
  };
}

function formatUserRecord(u: {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleLabel: string;
  teamName: string;
  dataScope: string;
  active: boolean;
  blockedAt: Date | null;
  blockedReason: string | null;
  lastLoginAt: Date | null;
  permissions: string[];
}) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.roleLabel,
    team: u.teamName,
    dataScope: u.dataScope,
    active: u.active && !u.blockedAt,
    blockedAt: u.blockedAt ? u.blockedAt.toISOString() : undefined,
    blockedReason: u.blockedReason ?? undefined,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : undefined,
    permissions: u.permissions,
    targetMinor: 0,
    achievedMinor: 0,
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  private async writeAudit(
    tenantId: string,
    actor: string,
    action: string,
    entity: string,
    details: string,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: { tenantId, actor, action, entity, details },
    });
  }

  async listUsers(tenantId: string, query?: { search?: string; status?: string }) {
    const statusFilter =
      query?.status === 'active'
        ? { active: true, blockedAt: null }
        : query?.status === 'blocked'
          ? { OR: [{ active: false }, { blockedAt: { not: null } }] }
          : {};
    const q = query?.search?.trim();
    const searchFilter = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
            { roleLabel: { contains: q, mode: 'insensitive' as const } },
            { teamName: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const users = await this.prisma.user.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...statusFilter,
        ...searchFilter,
      },
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }],
    });
    return users.map(formatUserRecord);
  }

  async createUser(actor: AuthenticatedActor, dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: actor.tenantId, email } },
    });
    if (existing && !existing.deletedAt) {
      throw new ConflictException(`A user with email ${email} already exists in this tenant`);
    }

    const tenant = await this.prisma.tenant.findUnique({ where: { id: actor.tenantId } });
    const roleDef = await this.prisma.roleDefinition.findUnique({
      where: { tenantId_roleName: { tenantId: actor.tenantId, roleName: dto.role.trim() } },
    });

    const mapped = resolvePersonaAndPermissionsForRole(dto.role);
    const permissions = dto.permissions?.length
      ? dto.permissions
      : roleDef?.permissions?.length
        ? roleDef.permissions
        : mapped.permissions;
    const rawPassword = dto.password?.trim() || `PropCrm#${randomBytes(4).toString('hex')}`;
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const created = await this.prisma.user.create({
      data: {
        tenantId: actor.tenantId,
        email,
        phone: dto.phone.trim(),
        passwordHash,
        name: dto.name.trim(),
        roleLabel: dto.role.trim(),
        persona: mapped.persona,
        dataScope: dto.dataScope ?? 'own',
        teamName: dto.team?.trim() || 'Direct Sales',
        permissions,
        active: true,
      },
    });

    const crmOrigin = process.env.CRM_APP_URL || 'http://localhost:5173';
    await this.emailService?.sendWelcomeInvite({
      name: created.name,
      email: created.email,
      roleLabel: created.roleLabel,
      tenantName: tenant?.name ?? 'PropCRM Workspace',
      temporaryPassword: rawPassword,
      loginUrl: `${crmOrigin.replace(/\/$/, '')}/login`,
    });

    await this.writeAudit(
      actor.tenantId,
      actor.email,
      'USER_CREATED',
      `User:${created.id}`,
      `Provisioned ${created.email} (${created.roleLabel} · ${created.dataScope} scope)`,
    );

    return formatUserRecord(created);
  }

  async updateUser(actor: AuthenticatedActor, id: string, dto: UpdateUserDto) {
    const target = await this.prisma.user.findFirst({
      where: { id, tenantId: actor.tenantId, deletedAt: null },
    });
    if (!target) throw new NotFoundException('User not found');

    if (id === actor.userId && dto.active === false) {
      throw new BadRequestException('You cannot deactivate or block your own active session');
    }

    const nextRole = dto.role?.trim() ?? target.roleLabel;
    const mapped = resolvePersonaAndPermissionsForRole(nextRole);
    const shouldRevoke = dto.active === false;

    const updated = await this.prisma.user.update({
      where: { id: target.id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.phone ? { phone: dto.phone.trim() } : {}),
        ...(dto.role ? { roleLabel: nextRole, persona: mapped.persona } : {}),
        ...(dto.team ? { teamName: dto.team.trim() } : {}),
        ...(dto.dataScope ? { dataScope: dto.dataScope } : {}),
        ...(dto.permissions ? { permissions: dto.permissions } : dto.role ? { permissions: mapped.permissions } : {}),
        ...(dto.active !== undefined
          ? {
              active: dto.active,
              blockedAt: dto.active ? null : new Date(),
              blockedReason: dto.active ? null : 'Deactivated by administrator',
              ...(dto.active ? { failedLoginAttempts: 0, lockedUntil: null } : {}),
            }
          : {}),
      },
    });

    if (shouldRevoke) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await this.writeAudit(
      actor.tenantId,
      actor.email,
      'USER_UPDATED',
      `User:${target.id}`,
      `Updated ${updated.email} (role=${updated.roleLabel}, scope=${updated.dataScope}, active=${updated.active})`,
    );

    return formatUserRecord(updated);
  }

  async blockUser(actor: AuthenticatedActor, id: string, dto: BlockUserDto) {
    if (id === actor.userId) {
      throw new BadRequestException('Administrators cannot block their own account');
    }
    const target = await this.prisma.user.findFirst({
      where: { id, tenantId: actor.tenantId, deletedAt: null },
    });
    if (!target) throw new NotFoundException('User not found');

    const [updated] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: target.id },
        data: {
          active: false,
          blockedAt: new Date(),
          blockedReason: dto.reason.trim(),
          blockedBy: actor.email,
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.emailService?.sendAccountStatusNotice({
      name: updated.name,
      email: updated.email,
      blocked: true,
      reason: dto.reason.trim(),
    });
    await this.writeAudit(
      actor.tenantId,
      actor.email,
      'USER_BLOCKED',
      `User:${target.id}`,
      `Blocked ${updated.email}: ${dto.reason.trim()}`,
    );

    return formatUserRecord(updated);
  }

  async unblockUser(actor: AuthenticatedActor, id: string) {
    const target = await this.prisma.user.findFirst({
      where: { id, tenantId: actor.tenantId, deletedAt: null },
    });
    if (!target) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: target.id },
      data: {
        active: true,
        blockedAt: null,
        blockedReason: null,
        blockedBy: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await this.emailService?.sendAccountStatusNotice({
      name: updated.name,
      email: updated.email,
      blocked: false,
    });
    await this.writeAudit(
      actor.tenantId,
      actor.email,
      'USER_UNBLOCKED',
      `User:${target.id}`,
      `Unblocked ${updated.email} and cleared lockouts`,
    );

    return formatUserRecord(updated);
  }

  async triggerPasswordReset(actor: AuthenticatedActor, id: string) {
    const target = await this.prisma.user.findFirst({
      where: { id, tenantId: actor.tenantId, deletedAt: null },
    });
    if (!target) throw new NotFoundException('User not found');

    const rawToken = randomBytes(24).toString('hex');
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.create({
        data: {
          userId: target.id,
          tokenHash: sha256(rawToken),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    const crmOrigin = process.env.CRM_APP_URL || 'http://localhost:5173';
    await this.emailService?.sendPasswordReset({
      name: target.name,
      email: target.email,
      resetToken: rawToken,
      resetUrl: `${crmOrigin.replace(/\/$/, '')}/reset-password?token=${rawToken}`,
      expiresMinutes: 30,
    });
    await this.writeAudit(
      actor.tenantId,
      actor.email,
      'USER_PASSWORD_RESET_TRIGGERED',
      `User:${target.id}`,
      `Admin triggered password reset & revoked active sessions for ${target.email}`,
    );

    return {
      sent: true,
      email: target.email,
      message: `Password reset email dispatched to ${target.email} and existing sessions revoked.`,
    };
  }

  async listAuditLogs(tenantId: string) {
    const rows = await this.prisma.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
    return rows.map((r) => ({
      id: r.id,
      actor: r.actor,
      action: r.action,
      entity: r.entity,
      details: r.details,
      timestamp: r.createdAt.toISOString(),
    }));
  }
}
