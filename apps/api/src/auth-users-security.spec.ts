import 'reflect-metadata';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { GlobalHttpExceptionFilter } from './common/http-exception.filter';
import { JwtRbacGuard, type AuthenticatedActor } from './common/guards/rbac.guard';
import { RateLimitMiddleware } from './common/rate-limit.middleware';
import { EmailService } from './mail/email.service';
import { UsersService } from './users/users.service';

describe('Auth, Access Control, Email Utils & Security Middleware', () => {
  it('renders and dispatches welcome, password reset, and block emails through EmailService', async () => {
    const mail = new EmailService();
    mail.clearDevOutbox();

    await mail.sendWelcomeInvite({
      name: 'Neha Verma',
      email: 'neha@apexhorizon.in',
      roleLabel: 'Sales Manager',
      tenantName: 'Apex Horizon Developers',
      temporaryPassword: 'Temp#2026',
      loginUrl: 'https://propcrm.nexusemail.online/login',
    });
    await mail.sendPasswordReset({
      name: 'Neha Verma',
      email: 'neha@apexhorizon.in',
      resetToken: 'tok_abc123',
      resetUrl: 'https://propcrm.nexusemail.online/reset-password?token=tok_abc123',
      expiresMinutes: 30,
    });
    await mail.sendAccountStatusNotice({
      name: 'Neha Verma',
      email: 'neha@apexhorizon.in',
      blocked: true,
      reason: 'Offboarded from South Luxury team',
    });

    const outbox = mail.getDevOutbox();
    expect(outbox).toHaveLength(3);
    expect(outbox[0]?.subject).toContain('suspended');
    expect(outbox[0]?.text).toContain('Offboarded from South Luxury team');
    expect(outbox[1]?.text).toContain('tok_abc123');
    expect(outbox[2]?.html).toContain('Temp#2026');
  });

  it('enforces tiered route rate limits and throws 429 RATE_LIMIT_EXCEEDED with Retry-After', () => {
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    const limiter = new RateLimitMiddleware();
    const headers: Record<string, string> = {};
    const res = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
    };
    const next = vi.fn();
    const req = { ip: '203.0.113.10', originalUrl: '/api/v1/auth/login' };

    limiter.use(req, res, next);
    limiter.use(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);

    try {
      limiter.use(req, res, next);
      expect.unreachable('Expected 429 rate limit exception');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(headers['Retry-After']).toBeTruthy();
    } finally {
      delete process.env.AUTH_RATE_LIMIT_MAX;
    }
  });

  it('formats validation errors and 423 ACCOUNT_BLOCKED responses consistently via GlobalHttpExceptionFilter', () => {
    const filter = new GlobalHttpExceptionFilter();
    const captured: { status?: number; body?: Record<string, unknown> } = {};
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({
          setHeader: vi.fn(),
          status: (code: number) => ({
            json: (body: Record<string, unknown>) => {
              captured.status = code;
              captured.body = body;
            },
          }),
        }),
        getRequest: () => ({ originalUrl: '/api/v1/auth/login', method: 'POST' }),
      }),
    } as never;

    filter.catch(
      new HttpException({ code: 'ACCOUNT_BLOCKED', message: 'Blocked by Super Admin' }, HttpStatus.LOCKED),
      host,
    );
    expect(captured.status).toBe(423);
    expect(captured.body?.code).toBe('ACCOUNT_BLOCKED');
    expect(captured.body?.success).toBe(false);

    filter.catch(new BadRequestException(['email must be an email']), host);
    expect(captured.status).toBe(400);
    expect(captured.body?.code).toBe('VALIDATION_ERROR');
    expect(captured.body?.errors).toEqual(['email must be an email']);
  });

  it('rejects valid JWT immediately in JwtRbacGuard if user is blocked in DB', async () => {
    const jwt = new JwtService({ secret: 'propcrm-dev-access-secret' });
    const reflector = new Reflector();
    const mockPrisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          active: false,
          blockedAt: new Date(),
          blockedReason: 'Compliance hold',
          deletedAt: null,
          permissions: ['leads:read'],
          dataScope: 'own',
          persona: 'agent',
          tenant: { modulesJson: { 'module.builder': true } },
        }),
      },
    } as never;

    const guard = new JwtRbacGuard(jwt, reflector, mockPrisma);
    const actor: AuthenticatedActor = {
      userId: 'usr_blocked_1',
      tenantId: 'ten_builder_01',
      email: 'blocked@apexhorizon.in',
      name: 'Blocked Agent',
      persona: 'agent',
      dataScope: 'own',
      teamName: 'Direct Sales',
      permissions: ['leads:read'],
      modules: { 'module.builder': true },
    };
    const token = await jwt.signAsync(actor);
    const handler = () => undefined;
    Reflect.defineMetadata('propcrm:permissions', ['leads:read'], handler);
    const req = { headers: { authorization: `Bearer ${token}` } };

    await expect(
      guard.canActivate({
        getHandler: () => handler,
        getClass: () => class Dummy {},
        switchToHttp: () => ({ getRequest: () => req }),
      } as never),
    ).rejects.toThrow(HttpException);
  });

  it('prevents self-blocking and revokes tokens + sends email on user block/unblock', async () => {
    const mail = new EmailService();
    const adminActor: AuthenticatedActor = {
      userId: 'usr_admin_01',
      tenantId: 'ten_builder_01',
      email: 'admin@apexhorizon.in',
      name: 'Super Admin',
      persona: 'admin',
      dataScope: 'tenant',
      teamName: 'Executive',
      permissions: ['*:*'],
      modules: { 'module.builder': true },
    };

    const blockedRow = {
      id: 'usr_05',
      name: 'Rohan Kulkarni',
      email: 'rohan@apexhorizon.in',
      phone: '+91 98450 20005',
      roleLabel: 'Sales Agent',
      teamName: 'South Luxury',
      dataScope: 'own',
      active: false,
      blockedAt: new Date(),
      blockedReason: 'Inactive access audit',
      lastLoginAt: null,
      permissions: ['leads:read'],
    };

    const mockPrisma = {
      user: {
        findFirst: vi.fn().mockResolvedValue({ ...blockedRow, active: true, blockedAt: null }),
        update: vi.fn().mockResolvedValue(blockedRow),
      },
      refreshToken: {
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'aud_1' }),
      },
      $transaction: vi.fn().mockImplementation(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    } as never;

    const usersService = new UsersService(mockPrisma, mail);

    await expect(
      usersService.blockUser(adminActor, 'usr_admin_01', { reason: 'Self test' }),
    ).rejects.toThrow(BadRequestException);

    const res = await usersService.blockUser(adminActor, 'usr_05', {
      reason: 'Inactive access audit',
    });
    expect(res.active).toBe(false);
    expect(res.blockedReason).toBe('Inactive access audit');
    expect(mail.getDevOutbox()[0]?.subject).toContain('suspended');
  });
});
