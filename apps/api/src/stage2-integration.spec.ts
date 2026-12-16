import 'reflect-metadata';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

// Load local apps/api/.env for Vitest runs
const envPath = resolve(__dirname, '../.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(?:"([^"]*)"|(.*))$/);
    const key = m?.[1];
    if (key && !process.env[key]) {
      process.env[key] = (m[2] ?? m[3] ?? '').trim();
    }
  }
}
import { JwtService } from '@nestjs/jwt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuthService } from './auth/auth.service';
import type { AuthenticatedActor } from './common/guards/rbac.guard';
import { CrmController } from './crm/crm.controller';
import { PrismaService } from './prisma/prisma.service';
import { PublicController } from './public/public.controller';
import { SubmissionsController } from './submissions/submissions.controller';

describe('Stage 2 PostgreSQL Auth, Scope & Owner Verification Integration', () => {
  const prisma = new PrismaService();
  const jwt = new JwtService({ secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key' });
  const authService = new AuthService(prisma, jwt);
  const crmController = new CrmController(prisma);
  const publicController = new PublicController(prisma, authService);
  const submissionsController = new SubmissionsController(prisma);

  let rohanActor: AuthenticatedActor;
  let kabirActor: AuthenticatedActor;
  let adminActor: AuthenticatedActor;
  let createdSubmissionId: string | undefined;

  beforeAll(async () => {
    await prisma.$connect();

    const adminLogin = (await authService.login({
      email: 'admin@apexhorizon.in',
      password: 'PropCrm@2026',
    })) as { accessToken: string };
    adminActor = await jwt.verifyAsync<AuthenticatedActor>(adminLogin.accessToken, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
    });

    const rohanLogin = (await authService.login({
      email: 'rohan@apexhorizon.in',
      password: 'PropCrm@2026',
    })) as { accessToken: string };
    rohanActor = await jwt.verifyAsync<AuthenticatedActor>(rohanLogin.accessToken, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
    });

    const kabirLogin = (await authService.login({
      email: 'kabir@apexhorizon.in',
      password: 'PropCrm@2026',
    })) as { accessToken: string };
    kabirActor = await jwt.verifyAsync<AuthenticatedActor>(kabirLogin.accessToken, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
    });
  });

  afterAll(async () => {
    if (createdSubmissionId) {
      await prisma.propertyListing.deleteMany({ where: { submissionId: createdSubmissionId } });
      await prisma.ownerPropertySubmission.deleteMany({ where: { id: createdSubmissionId } });
    }
    await prisma.$disconnect();
  });

  it('rejects bad password, rotates refresh tokens, and never enumerates emails on forgot-password', async () => {
    await expect(
      authService.login({ email: 'rohan@apexhorizon.in', password: 'WrongPassword!' }),
    ).rejects.toThrow(UnauthorizedException);

    const session = (await authService.login({
      email: 'rohan@apexhorizon.in',
      password: 'PropCrm@2026',
    })) as { refreshToken: string };

    const rotated = await authService.refresh(session.refreshToken);
    expect(rotated.refreshToken).not.toBe(session.refreshToken);

    // Old refresh token is revoked and must fail reuse
    await expect(authService.refresh(session.refreshToken)).rejects.toThrow(UnauthorizedException);

    const knownForgot = await authService.forgotPassword({ email: 'rohan@apexhorizon.in' });
    const unknownForgot = await authService.forgotPassword({ email: 'does-not-exist@unknown.org' });
    expect(knownForgot.message).toBe(unknownForgot.message);
    expect(knownForgot.accepted).toBe(true);
  });

  it('prevents own-scope agent from reading another agent lead (403 Forbidden)', async () => {
    // Kabir's seeded lead is LD-1002
    const rohanList = (await crmController.listLeads({ actor: rohanActor })) as Array<{ id: string }>;
    expect(rohanList.some((l) => l.id === 'LD-1002')).toBe(false);

    await expect(crmController.getLead('LD-1002', { actor: rohanActor })).rejects.toThrow(ForbiddenException);
    const kabirOwn = (await crmController.getLead('LD-1002', { actor: kabirActor })) as { id: string };
    expect(kabirOwn.id).toBe('LD-1002');
  });

  it('keeps owner submission out of public listings until approved & published, and strips private fields', async () => {
    const phone = '+91 99887 66554';
    const otp = await authService.sendOtp(phone, 'owner_submission');
    expect(otp.demoOtpHint).toBe('123456');

    const submitted = (await publicController.submitProperty({
      submitterRole: 'Owner',
      purpose: 'sell',
      propertyCategory: 'Residential',
      variant: 'resale',
      title: 'Test Verification Residence Powai',
      address: 'Hiranandani Gardens, Powai',
      city: 'Mumbai',
      locality: 'Powai',
      pincode: '400076',
      areaSqFt: 1450,
      priceMajor: 32500000,
      bedrooms: 3,
      bathrooms: 3,
      ownerName: 'Devika Sen',
      phone,
      otpCode: otp.demoOtpHint,
      consentAccepted: true,
    })) as { submissionId: string; trackingCode: string; status: string };

    createdSubmissionId = submitted.submissionId;
    expect(submitted.status).toBe('submitted');

    // Before approval: MUST NOT appear in public listings
    const publicBefore = await publicController.getListings();
    expect(publicBefore.some((item) => item.title === 'Test Verification Residence Powai')).toBe(false);

    // Verify public DTO leaks zero private/internal CRM fields
    for (const pubItem of publicBefore) {
      expect(pubItem).not.toHaveProperty('ownerName');
      expect(pubItem).not.toHaveProperty('ownerPhone');
      expect(pubItem).not.toHaveProperty('costPrice');
      expect(pubItem).not.toHaveProperty('mandateStatus');
    }

    // Admin reviews & publishes
    const publishedSub = (await submissionsController.review(
      submitted.submissionId,
      { actor: adminActor },
      { action: 'publish', reviewNotes: 'Ownership papers verified' },
    )) as { status: string; approvedListingId: string };
    expect(publishedSub.status).toBe('published');
    expect(publishedSub.approvedListingId).toBeTruthy();

    // Now it MUST appear in public listings
    const publicAfter = await publicController.getListings();
    expect(publicAfter.some((item) => item.id === publishedSub.approvedListingId)).toBe(true);
  });
});
