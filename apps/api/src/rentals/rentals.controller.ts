import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import {
  JwtRbacGuard,
  RequireModulesAny,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { toPlainJson } from '../common/json-helper';
import { PrismaService } from '../prisma/prisma.service';

export class CreateLeaseInputDto {
  @IsString()
  tenantName!: string;

  @IsString()
  tenantPhone!: string;

  @IsOptional()
  @IsString()
  tenantEmail?: string;

  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsString()
  propertyTitle!: string;

  @IsNumber()
  @Min(1000)
  monthlyRentMajor!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  maintenanceMajor?: number;

  @IsNumber()
  @Min(0)
  securityDepositMajor!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  advanceRentMajor?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lateFeePercent?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(28)
  dueDayOfMonth?: number;

  @IsString()
  startDate!: string;

  @IsString()
  endDate!: string;
}

export class GenerateRentInvoiceDto {
  @IsString()
  billingPeriod!: string;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  otherChargesMajor?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  taxMajor?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discountMajor?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lateFeeMajor?: number;

  @IsOptional()
  @IsIn(['draft', 'issued', 'overdue'])
  initialStatus?: 'draft' | 'issued' | 'overdue';
}

export class RecordRentPaymentDto {
  @IsNumber()
  @Min(1)
  amountMajor!: number;

  @IsIn(['GATEWAY', 'MANUAL_BANK', 'CHEQUE', 'UPI'])
  channel!: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';

  @IsIn(['MONTHLY_RENT', 'MAINTENANCE', 'RENTAL_DEPOSIT', 'ADJUSTMENT'])
  purpose!: 'MONTHLY_RENT' | 'MAINTENANCE' | 'RENTAL_DEPOSIT' | 'ADJUSTMENT';

  @IsString()
  referenceNo!: string;

  @IsOptional()
  @IsString()
  gatewaySignature?: string;
}

export class MoveOutLeaseDto {
  @IsString()
  moveOutDate!: string;

  @IsNumber()
  @Min(0)
  deductionsMajor!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

@ApiTags('Rentals, Leases & Recurring Rent Invoicing')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@RequireModulesAny('module.rental')
@Controller('rentals')
export class RentalsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('dashboard')
  @RequirePermissions('rentals:read')
  @ApiOperation({ summary: 'Rental portfolio summary: active leases, collected, pending, overdue, deposits' })
  async getDashboard(@Req() req: { actor: AuthenticatedActor }) {
    const [leases, invoices] = await Promise.all([
      this.prisma.rentalLease.findMany({
        where: { tenantId: req.actor.tenantId, deletedAt: null },
      }),
      this.prisma.rentInvoice.findMany({
        where: { tenantId: req.actor.tenantId },
      }),
    ]);

    const activeLeases = leases.filter((l) => l.status === 'active' || l.status === 'expiring_soon');
    const expiringSoonCount = leases.filter((l) => l.status === 'expiring_soon').length;
    const securityDepositsHeldMinor = activeLeases.reduce(
      (sum, l) => sum + Number(l.securityDepositMinor),
      0,
    );
    const rentCollectedMinor = invoices.reduce((sum, inv) => sum + Number(inv.paidMinor), 0);
    const rentPendingMinor = invoices
      .filter((inv) => inv.status !== 'cancelled')
      .reduce((sum, inv) => sum + Number(inv.balanceMinor), 0);
    const overdueInvoicesCount = invoices.filter((inv) => inv.status === 'overdue').length;

    return {
      activeLeasesCount: activeLeases.length,
      expiringSoonCount,
      securityDepositsHeldMinor,
      rentCollectedMinor,
      rentPendingMinor,
      overdueInvoicesCount,
    };
  }

  @Get('leases')
  @RequirePermissions('rentals:read')
  @ApiOperation({ summary: 'List rental leases with security deposit, due day, and invoice history' })
  async listLeases(@Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.rentalLease.findMany({
      where: { tenantId: req.actor.tenantId, deletedAt: null },
      include: { invoices: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(rows);
  }

  @Post('leases')
  @RequirePermissions('rentals:write')
  @ApiOperation({ summary: 'Create verified tenant rental lease and record RENTAL_DEPOSIT ledger entry' })
  async createLease(@Req() req: { actor: AuthenticatedActor }, @Body() dto: CreateLeaseInputDto) {
    const rentMinor = BigInt(Math.round(dto.monthlyRentMajor * 100));
    const maintMinor = BigInt(Math.round((dto.maintenanceMajor ?? 0) * 100));
    const depositMinor = BigInt(Math.round(dto.securityDepositMajor * 100));
    const advanceMinor = BigInt(Math.round((dto.advanceRentMajor ?? 0) * 100));

    const lease = await this.prisma.$transaction(async (tx) => {
      const contact = await tx.contact.upsert({
        where: { tenantId_phone: { tenantId: req.actor.tenantId, phone: dto.tenantPhone.trim() } },
        update: { name: dto.tenantName.trim() },
        create: {
          tenantId: req.actor.tenantId,
          name: dto.tenantName.trim(),
          phone: dto.tenantPhone.trim(),
          email: dto.tenantEmail?.trim() || 'tenant@propcrm.demo',
          city: 'Mumbai',
          roles: ['tenant'],
        },
      });

      const created = await tx.rentalLease.create({
        data: {
          tenantId: req.actor.tenantId,
          contactId: contact.id,
          propertyId: dto.propertyId,
          tenantName: dto.tenantName.trim(),
          propertyTitle: dto.propertyTitle.trim(),
          monthlyRentMinor: rentMinor,
          maintenanceMinor: maintMinor,
          securityDepositMinor: depositMinor,
          advanceRentMinor: advanceMinor,
          lateFeePercent: dto.lateFeePercent ?? 2.0,
          dueDayOfMonth: dto.dueDayOfMonth ?? 5,
          startDate: dto.startDate,
          endDate: dto.endDate,
          moveInDate: dto.startDate,
          status: 'active',
        },
      });

      if (depositMinor > BigInt(0)) {
        await tx.paymentTransaction.create({
          data: {
            tenantId: req.actor.tenantId,
            contactId: contact.id,
            leaseId: created.id,
            purpose: 'RENTAL_DEPOSIT',
            channel: 'MANUAL_BANK',
            gatewayVerified: true,
            receiptNumber: `RCP-DEP-${Date.now().toString().slice(-6)}`,
            referenceNo: `DEP-${created.id.slice(-4)}`,
            amountMinor: depositMinor,
            status: 'verified',
            paidAt: dto.startDate,
            notes: `Recorded by ${req.actor.name} • Security deposit held for ${dto.propertyTitle.trim()}`,
          },
        });
      }

      return created;
    });

    return toPlainJson(lease);
  }

  @Get('invoices')
  @RequirePermissions('rentals:read')
  @ApiOperation({ summary: 'List recurring rent invoices across all statuses' })
  async listInvoices(@Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.rentInvoice.findMany({
      where: { tenantId: req.actor.tenantId },
      include: { lease: true, paymentTransactions: true },
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(rows);
  }

  @Post('leases/:leaseId/invoices/generate')
  @RequirePermissions('rentals:write')
  @ApiOperation({ summary: 'Generate itemized recurring rent invoice from lease schedule' })
  async generateInvoice(
    @Param('leaseId') leaseId: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: GenerateRentInvoiceDto,
  ) {
    const lease = await this.prisma.rentalLease.findFirst({
      where: { id: leaseId, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!lease) throw new NotFoundException('Rental lease not found');

    const otherMinor = BigInt(Math.round((dto.otherChargesMajor ?? 0) * 100));
    const taxMinor = BigInt(Math.round((dto.taxMajor ?? 0) * 100));
    const discountMinor = BigInt(Math.round((dto.discountMajor ?? 0) * 100));
    const lateFeeMinor = BigInt(Math.round((dto.lateFeeMajor ?? 0) * 100));

    const totalMinor =
      lease.monthlyRentMinor +
      lease.maintenanceMinor +
      otherMinor +
      taxMinor +
      lateFeeMinor -
      discountMinor;

    const invoice = await this.prisma.rentInvoice.create({
      data: {
        tenantId: req.actor.tenantId,
        leaseId: lease.id,
        contactId: lease.contactId,
        invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        billingPeriod: dto.billingPeriod.trim(),
        rentMinor: lease.monthlyRentMinor,
        maintenanceMinor: lease.maintenanceMinor,
        otherChargesMinor: otherMinor,
        taxMinor,
        discountMinor,
        lateFeeMinor,
        totalMinor,
        paidMinor: BigInt(0),
        balanceMinor: totalMinor,
        dueDate:
          dto.dueDate ??
          `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(lease.dueDayOfMonth).padStart(2, '0')}`,
        status: dto.initialStatus ?? 'issued',
      },
    });

    return toPlainJson(invoice);
  }

  @Post('invoices/:id/payments')
  @RequirePermissions('payments:write')
  @ApiOperation({ summary: 'Record partial or full MONTHLY_RENT payment and update invoice balance/status' })
  async recordRentPayment(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: RecordRentPaymentDto,
  ) {
    if (dto.channel === 'GATEWAY' && !dto.gatewaySignature?.startsWith('sig_')) {
      throw new BadRequestException('Verified gateway signature required for online payments');
    }
    const invoice = await this.prisma.rentInvoice.findFirst({
      where: { id, tenantId: req.actor.tenantId },
    });
    if (!invoice) throw new NotFoundException('Rent invoice not found');
    if (invoice.status === 'cancelled') {
      throw new BadRequestException('Cannot apply payment to a cancelled invoice');
    }

    const payMinor = BigInt(Math.round(dto.amountMajor * 100));
    const nextPaid = invoice.paidMinor + payMinor;
    const nextBalance =
      invoice.totalMinor > nextPaid ? invoice.totalMinor - nextPaid : BigInt(0);
    const nextStatus =
      nextBalance === BigInt(0)
        ? 'paid'
        : nextPaid > BigInt(0)
          ? 'partially_paid'
          : invoice.status;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.create({
        data: {
          tenantId: req.actor.tenantId,
          contactId: invoice.contactId,
          leaseId: invoice.leaseId,
          rentInvoiceId: invoice.id,
          purpose: dto.purpose,
          channel: dto.channel,
          gatewayVerified: dto.channel !== 'GATEWAY' || Boolean(dto.gatewaySignature),
          receiptNumber: `RCP-RNT-${Date.now().toString().slice(-6)}`,
          referenceNo: dto.referenceNo.trim(),
          amountMinor: payMinor,
          status: 'verified',
          paidAt: new Date().toISOString().slice(0, 10),
          notes: `Recorded by ${req.actor.name} • Payment towards ${invoice.invoiceNumber} (${invoice.billingPeriod})`,
        },
      });

      return tx.rentInvoice.update({
        where: { id: invoice.id },
        data: {
          paidMinor: nextPaid,
          balanceMinor: nextBalance,
          status: nextStatus,
        },
        include: { paymentTransactions: true },
      });
    });

    return toPlainJson(updated);
  }

  @Post('leases/:id/renew')
  @RequirePermissions('rentals:write')
  @ApiOperation({ summary: 'Renew lease with escalation % and extend endDate' })
  async renewLease(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() body: { newEndDate: string; revisedRentMajor?: number },
  ) {
    const lease = await this.prisma.rentalLease.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!lease) throw new NotFoundException('Rental lease not found');

    const revisedMinor = body.revisedRentMajor
      ? BigInt(Math.round(body.revisedRentMajor * 100))
      : BigInt(Math.round(Number(lease.monthlyRentMinor) * (1 + lease.escalationPercent / 100)));

    const updated = await this.prisma.rentalLease.update({
      where: { id: lease.id },
      data: {
        endDate: body.newEndDate,
        monthlyRentMinor: revisedMinor,
        status: 'renewed',
      },
    });
    return toPlainJson(updated);
  }

  @Post('leases/:id/move-out')
  @RequirePermissions('rentals:write')
  @ApiOperation({ summary: 'Record move-out and settle security deposit refund / deductions' })
  async moveOut(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: MoveOutLeaseDto,
  ) {
    const lease = await this.prisma.rentalLease.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!lease) throw new NotFoundException('Rental lease not found');

    const deductionsMinor = BigInt(Math.round(dto.deductionsMajor * 100));
    const refundMinor =
      lease.securityDepositMinor > deductionsMinor
        ? lease.securityDepositMinor - deductionsMinor
        : BigInt(0);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (refundMinor > BigInt(0)) {
        await tx.paymentTransaction.create({
          data: {
            tenantId: req.actor.tenantId,
            contactId: lease.contactId,
            leaseId: lease.id,
            purpose: 'REFUND',
            channel: 'MANUAL_BANK',
            gatewayVerified: true,
            receiptNumber: `RCP-DREF-${Date.now().toString().slice(-6)}`,
            referenceNo: `DEP-SETTLE-${lease.id.slice(-4)}`,
            amountMinor: refundMinor,
            status: 'verified',
            paidAt: dto.moveOutDate,
            notes: dto.notes ?? `Recorded by ${req.actor.name} • Security deposit refund after deductions`,
          },
        });
      }

      return tx.rentalLease.update({
        where: { id: lease.id },
        data: {
          moveOutDate: dto.moveOutDate,
          depositSettledMinor: refundMinor,
          status: 'moved_out',
        },
      });
    });

    return toPlainJson(updated);
  }
}
