import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { EmailService } from '../mail/email.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';

function sha256(val: string): string {
  return createHash('sha256').update(val).digest('hex');
}

const MAX_FAILED_LOGINS = Number(process.env.AUTH_MAX_FAILED_LOGINS ?? 5);
const LOCKOUT_MINUTES = Number(process.env.AUTH_LOCKOUT_MINUTES ?? 15);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  private async writeAudit(
    tenantId: string,
    actor: string,
    action: string,
    entity: string,
    details: string,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: { tenantId, actor, action, entity, details },
      });
    } catch {
      // Never block core auth operation if audit table write fails in degraded mode
    }
  }

  private async issueSessionTokens(user: {
    id: string;
    tenantId: string;
    email: string;
    name: string;
    roleLabel: string;
    persona: string;
    dataScope: string;
    teamName: string;
    permissions: string[];
    tenant: {
      id: string;
      name: string;
      currency: string;
      businessModel: string;
      modulesJson: unknown;
    };
  }) {
    const modules = (user.tenant.modulesJson ?? {}) as Record<string, boolean>;
    const actorPayload: AuthenticatedActor = {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      persona: user.persona,
      dataScope: user.dataScope as AuthenticatedActor['dataScope'],
      teamName: user.teamName,
      permissions: user.permissions,
      modules,
    };

    const accessToken = await this.jwtService.signAsync(actorPayload, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret',
      expiresIn: '15m',
    });

    const rawRefresh = randomBytes(32).toString('hex');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(rawRefresh),
        expiresAt: new Date(Date.now() + 7 * 86400 * 1000),
      },
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roleLabel: user.roleLabel,
        persona: user.persona,
        dataScope: user.dataScope,
        teamName: user.teamName,
        permissions: user.permissions,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        currency: user.tenant.currency,
        businessModel: user.tenant.businessModel,
        modules,
      },
    };
  }

  async login(dto: LoginDto) {
    const users = await this.prisma.user.findMany({
      where: {
        email: dto.email.trim().toLowerCase(),
        ...(dto.tenantId ? { tenantId: dto.tenantId } : {}),
        deletedAt: null,
      },
      include: { tenant: true },
    });

    const user = users[0];
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.active || user.blockedAt) {
      await this.writeAudit(
        user.tenantId,
        user.email,
        'AUTH_BLOCKED_LOGIN_ATTEMPT',
        `User:${user.id}`,
        user.blockedReason ?? 'Attempted login on blocked account',
      );
      throw new HttpException(
        {
          code: 'ACCOUNT_BLOCKED',
          message: user.blockedReason
            ? `Your account has been blocked: ${user.blockedReason}`
            : 'Your account has been blocked by an administrator. Please contact your Super Admin.',
        },
        HttpStatus.LOCKED,
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000));
      throw new HttpException(
        {
          code: 'ACCOUNT_LOCKED',
          message: `Account temporarily locked after repeated failed sign-in attempts. Try again in ${waitMins} minute(s) or reset your password.`,
        },
        HttpStatus.LOCKED,
      );
    }

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) {
      const nextFailures = (user.failedLoginAttempts ?? 0) + 1;
      const shouldLock = nextFailures >= MAX_FAILED_LOGINS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextFailures,
          ...(shouldLock
            ? { lockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60_000) }
            : {}),
        },
      });
      if (shouldLock) {
        await this.writeAudit(
          user.tenantId,
          user.email,
          'AUTH_BRUTEFORCE_LOCKED',
          `User:${user.id}`,
          `Locked for ${LOCKOUT_MINUTES}m after ${nextFailures} invalid password attempts`,
        );
      }
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.mfaEnabled) {
      if (!dto.totpCode) {
        return {
          requires2fa: true,
          message: '2FA verification required for admin session (demo code: 123456).',
        };
      }
      if (dto.totpCode.trim() !== '123456') {
        throw new UnauthorizedException('Invalid 2FA verification code');
      }
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    await this.writeAudit(
      user.tenantId,
      user.email,
      'AUTH_LOGIN_SUCCESS',
      `User:${user.id}`,
      `${user.roleLabel} signed in (${user.dataScope} scope)`,
    );

    return this.issueSessionTokens(user);
  }

  async register(dto: RegisterDto) {
    const tenant = await this.prisma.tenant.findFirst({
      orderBy: { createdAt: 'asc' },
    });
    if (!tenant) {
      throw new BadRequestException('No tenant initialized in database');
    }
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email } },
    });
    if (existing) {
      throw new BadRequestException('An account with this email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const createdUser = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        email,
        phone: dto.phone.trim(),
        passwordHash,
        name: dto.name.trim(),
        roleLabel: 'Customer',
        persona: 'customer',
        dataScope: 'own',
        teamName: 'Public Portal',
        permissions: ['account:read', 'account:write'],
      },
      include: { tenant: true },
    });

    // Ensure unified Customer 360 contact exists without creating duplicates
    await this.prisma.contact.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone: dto.phone.trim() } },
      update: { name: dto.name.trim(), email },
      create: {
        tenantId: tenant.id,
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        email,
        city: dto.city?.trim() || 'Mumbai',
        country: 'India',
        roles: ['buyer'],
      },
    });

    const portalBase = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    await this.emailService?.sendWelcomeInvite({
      name: createdUser.name,
      email: createdUser.email,
      roleLabel: 'Customer Portal',
      tenantName: tenant.name,
      loginUrl: `${portalBase.replace(/\/$/, '')}/login`,
    });

    await this.writeAudit(
      tenant.id,
      email,
      'AUTH_REGISTER',
      `User:${createdUser.id}`,
      'Self-registered customer portal account',
    );

    return this.issueSessionTokens(createdUser);
  }

  async refresh(refreshToken: string) {
    const tokenHash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: { tenant: true } } },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token invalid or expired');
    }
    if (!stored.user.active || stored.user.blockedAt || stored.user.deletedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new HttpException(
        {
          code: 'ACCOUNT_BLOCKED',
          message: stored.user.blockedReason ?? 'Your account has been blocked by an administrator.',
        },
        HttpStatus.LOCKED,
      );
    }

    // Rotate refresh token: revoke the spent one immediately
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueSessionTokens(stored.user);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async logoutAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOutAll: true };
  }

  /**
   * Neutral non-enumerating password reset request per Phase 9 security requirement.
   */
  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, active: true, blockedAt: null, deletedAt: null },
    });
    if (user) {
      const rawToken = randomBytes(24).toString('hex');
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256(rawToken),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      const baseOrigin =
        user.persona === 'customer'
          ? process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
          : process.env.CRM_APP_URL || 'http://localhost:5173';
      const resetUrl = `${baseOrigin.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
      await this.emailService?.sendPasswordReset({
        name: user.name,
        email: user.email,
        resetToken: rawToken,
        resetUrl,
        expiresMinutes: 30,
      });
      await this.writeAudit(
        user.tenantId,
        user.email,
        'AUTH_PASSWORD_RESET_REQUESTED',
        `User:${user.id}`,
        'Expiring 30m password reset email dispatched',
      );
    }
    return {
      accepted: true,
      message:
        'If an account matches that address, password reset instructions have been issued.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const rec = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(dto.token.trim()) },
      include: { user: true },
    });
    if (!rec || rec.usedAt || rec.expiresAt < new Date()) {
      throw new BadRequestException('Reset token is invalid or expired');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: rec.userId },
        data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: rec.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: rec.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.emailService?.sendPasswordChanged({
      name: rec.user.name,
      email: rec.user.email,
    });
    await this.writeAudit(
      rec.user.tenantId,
      rec.user.email,
      'AUTH_PASSWORD_RESET_COMPLETED',
      `User:${rec.userId}`,
      'Password updated via reset token and active sessions revoked',
    );

    return { reset: true, message: 'Password updated successfully.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Current password does not match');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from your current password');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.emailService?.sendPasswordChanged({ name: user.name, email: user.email });
    await this.writeAudit(
      user.tenantId,
      user.email,
      'AUTH_PASSWORD_CHANGED',
      `User:${user.id}`,
      'User updated own password and revoked prior refresh tokens',
    );
    return { changed: true, message: 'Password updated successfully.' };
  }

  async sendOtp(phone: string, purpose = 'owner_submission') {
    const code = '123456'; // Configured dev/OTP channel adapter
    await this.prisma.otpChallenge.create({
      data: {
        phone: phone.trim(),
        codeHash: sha256(code),
        purpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    return {
      sent: true,
      maskedPhone: `${phone.slice(0, 4)}••••${phone.slice(-3)}`,
      demoOtpHint: process.env.NODE_ENV === 'production' ? undefined : code,
    };
  }

  async verifyOtp(phone: string, code: string, purpose = 'owner_submission') {
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        phone: phone.trim(),
        purpose,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!challenge || challenge.codeHash !== sha256(code.trim())) {
      throw new BadRequestException('Invalid or expired OTP code');
    }
    await this.prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { verifiedAt: new Date() },
    });
    return { verified: true, phone: phone.trim() };
  }
}
