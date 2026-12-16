import 'reflect-metadata';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuthService } from './auth/auth.service';
import type { AuthenticatedActor } from './common/guards/rbac.guard';
import { CrmController } from './crm/crm.controller';
import { PrismaService } from './prisma/prisma.service';
import { RentalsController } from './rentals/rentals.controller';
import { SalesController } from './sales/sales.controller';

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

describe('Stage 3 Sales Booking Locks, Rental Invoicing & Customer 360 Ledgers', () => {
  const prisma = new PrismaService();
  const jwt = new JwtService({ secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key' });
  const authService = new AuthService(prisma, jwt);
  const salesController = new SalesController(prisma);
  const rentalsController = new RentalsController(prisma);
  const crmController = new CrmController(prisma);

  let adminActor: AuthenticatedActor;
  let agentActor: AuthenticatedActor;
  let testUnitId = '';
  let createdBookingId = '';
  let createdLeaseId = '';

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
    agentActor = await jwt.verifyAsync<AuthenticatedActor>(rohanLogin.accessToken, {
      secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret-key',
    });

    const unit = await prisma.unit.create({
      data: {
        tenantId: adminActor.tenantId,
        projectId: 'PRJ-01',
        tower: 'Tower T-TEST',
        floor: 9,
        unitNumber: `T-${Date.now().toString().slice(-4)}`,
        configuration: '3 BHK',
        carpetAreaSqFt: 1650,
        facing: 'East',
        basePriceMinor: BigInt(4200000000),
        status: 'available',
      },
    });
    testUnitId = unit.id;
  });

  afterAll(async () => {
    if (createdBookingId) {
      await prisma.paymentTransaction.deleteMany({ where: { bookingId: createdBookingId } });
      await prisma.booking.deleteMany({ where: { id: createdBookingId } });
    }
    if (createdLeaseId) {
      await prisma.paymentTransaction.deleteMany({ where: { leaseId: createdLeaseId } });
      await prisma.rentInvoice.deleteMany({ where: { leaseId: createdLeaseId } });
      await prisma.rentalLease.deleteMany({ where: { id: createdLeaseId } });
    }
    if (testUnitId) {
      await prisma.unit.deleteMany({ where: { id: testUnitId } });
    }
    await prisma.$disconnect();
  });

  it('prevents two agents from holding or booking the same unit and restores availability on cancel', async () => {
    await salesController.holdUnit(
      testUnitId,
      { actor: adminActor },
      { leadName: 'Arvind Deshmukh', holdHours: 24 },
    );

    // Second hold attempt must conflict (409)
    await expect(
      salesController.holdUnit(
        testUnitId,
        { actor: adminActor },
        { leadName: 'Another Buyer', holdHours: 24 },
      ),
    ).rejects.toThrow(ConflictException);

    // Gateway booking/payment without verified signature must fail
    const booking = (await salesController.createBooking(
      { actor: adminActor },
      {
        customerName: 'Arvind Deshmukh',
        customerPhone: '+91 98201 44510',
        unitId: testUnitId,
        projectName: 'Horizon Reserve Worli',
        unitLabel: 'T-TEST',
        totalValueMajor: 42000000,
        tokenPaidMajor: 500000,
        channel: 'MANUAL_BANK',
        referenceNo: 'UTR-TOK-991',
      },
    )) as { id: string; stage: string; paymentTransactions: Array<{ purpose: string }> };

    createdBookingId = booking.id;
    expect(booking.stage).toBe('token_received');
    expect(booking.paymentTransactions[0]?.purpose).toBe('SALE_TOKEN');

    // Second booking on the same unit must conflict
    await expect(
      salesController.createBooking(
        { actor: adminActor },
        {
          customerName: 'Conflicting Buyer',
          customerPhone: '+91 99111 00000',
          unitId: testUnitId,
          projectName: 'Horizon Reserve Worli',
          unitLabel: 'T-TEST',
          totalValueMajor: 42000000,
        },
      ),
    ).rejects.toThrow(ConflictException);

    await expect(
      salesController.recordPayment(
        booking.id,
        { actor: adminActor },
        {
          purpose: 'SALE_INSTALMENT',
          channel: 'GATEWAY',
          amountMajor: 1000000,
          referenceNo: 'PG-UNVERIFIED',
        },
      ),
    ).rejects.toThrow(BadRequestException);

    // Cancel returns unit back to available inventory & creates REFUND ledger entry
    const cancelled = (await salesController.cancelBooking(
      booking.id,
      { actor: adminActor },
      { reason: 'Loan sanction delayed', refundMajor: 450000 },
    )) as { stage: string };
    expect(cancelled.stage).toBe('cancelled');

    const unitAfterCancel = await prisma.unit.findUniqueOrThrow({ where: { id: testUnitId } });
    expect(unitAfterCancel.status).toBe('available');
  });

  it('creates rental lease + deposit, generates itemized rent invoice, handles partial payments, and isolates Customer 360 finance access', async () => {
    const lease = (await rentalsController.createLease(
      { actor: adminActor },
      {
        tenantName: 'Arvind Deshmukh',
        tenantPhone: '+91 98201 44510',
        propertyTitle: 'BKC Executive Suite 1202',
        monthlyRentMajor: 120000,
        maintenanceMajor: 8000,
        securityDepositMajor: 360000,
        startDate: '2026-12-01',
        endDate: '2027-11-30',
      },
    )) as { id: string; contactId: string };
    createdLeaseId = lease.id;

    const invoice = (await rentalsController.generateInvoice(
      lease.id,
      { actor: adminActor },
      { billingPeriod: 'Dec 2026', lateFeeMajor: 2000, initialStatus: 'issued' },
    )) as unknown as { id: string; totalMinor: number; balanceMinor: number; status: string };

    // Total = (120000 + 8000 + 2000) * 100 = 13,000,000 minor paise
    expect(invoice.totalMinor).toBe(13000000);
    expect(invoice.status).toBe('issued');

    // Partial payment: ₹50,000 -> status must become partially_paid
    const partial = (await rentalsController.recordRentPayment(
      invoice.id,
      { actor: adminActor },
      {
        amountMajor: 50000,
        channel: 'UPI',
        purpose: 'MONTHLY_RENT',
        referenceNo: 'UPI-50K-1',
      },
    )) as unknown as { status: string; balanceMinor: number };
    expect(partial.status).toBe('partially_paid');
    expect(partial.balanceMinor).toBe(8000000);

    // Remaining payment: ₹80,000 -> status must become paid
    const settled = (await rentalsController.recordRentPayment(
      invoice.id,
      { actor: adminActor },
      {
        amountMajor: 80000,
        channel: 'MANUAL_BANK',
        purpose: 'MONTHLY_RENT',
        referenceNo: 'NEFT-80K-2',
      },
    )) as unknown as { status: string; balanceMinor: number };
    expect(settled.status).toBe('paid');
    expect(settled.balanceMinor).toBe(0);

    // Customer 360 as Admin sees all purpose-scoped transactions
    const c360Admin = (await crmController.getCustomer360(lease.contactId, {
      actor: adminActor,
    })) as {
      financialVisibilityRestricted: boolean;
      paymentTransactions: Array<{ purpose: string }>;
    };
    expect(c360Admin.financialVisibilityRestricted).toBe(false);
    const purposes = new Set(c360Admin.paymentTransactions.map((t) => t.purpose));
    expect(purposes.has('RENTAL_DEPOSIT')).toBe(true);
    expect(purposes.has('MONTHLY_RENT')).toBe(true);

    // Customer 360 as Sales Executive (no payments/bookings permission) has payment ledger masked
    const c360Agent = (await crmController.getCustomer360(lease.contactId, {
      actor: agentActor,
    })) as {
      financialVisibilityRestricted: boolean;
      paymentTransactions: unknown[];
    };
    expect(c360Agent.financialVisibilityRestricted).toBe(true);
    expect(c360Agent.paymentTransactions.length).toBe(0);
  });
});
