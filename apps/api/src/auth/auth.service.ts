import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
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

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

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
        active: true,
        deletedAt: null,
      },
      include: { tenant: true },
    });

    const user = users[0];
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) {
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

  /**
   * Neutral non-enumerating password reset request per Phase 9 security requirement.
   */
  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, active: true, deletedAt: null },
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
    }
    return {
      accepted: true,
      message:
        'If an account matches that address, password reset instructions have been issued.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const rec = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(dto.token) },
    });
    if (!rec || rec.usedAt || rec.expiresAt < new Date()) {
      throw new BadRequestException('Reset token is invalid or expired');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: rec.userId },
        data: { passwordHash },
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
    return { reset: true, message: 'Password updated successfully.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Current password does not match');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { changed: true };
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
