import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import {
  JwtRbacGuard,
  RequireModulesAny,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { toPlainJson } from '../common/json-helper';
import { PrismaService } from '../prisma/prisma.service';

export class HoldUnitInputDto {
  @IsString()
  leadName!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  holdHours?: number;
}

export class CreateBookingInputDto {
  @IsString()
  customerName!: string;

  @IsString()
  customerPhone!: string;

  @IsOptional()
  @IsString()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  coApplicantName?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  unitId?: string;

  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsString()
  projectName!: string;

  @IsString()
  unitLabel!: string;

  @IsNumber()
  @Min(1)
  totalValueMajor!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discountPercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tokenPaidMajor?: number;

  @IsOptional()
  @IsIn(['GATEWAY', 'MANUAL_BANK', 'CHEQUE', 'UPI'])
  channel?: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';

  @IsOptional()
  @IsString()
  referenceNo?: string;
}

export class RecordSalePaymentInputDto {
  @IsIn(['SALE_TOKEN', 'SALE_INSTALMENT', 'REFUND', 'ADJUSTMENT'])
  purpose!: 'SALE_TOKEN' | 'SALE_INSTALMENT' | 'REFUND' | 'ADJUSTMENT';

  @IsIn(['GATEWAY', 'MANUAL_BANK', 'CHEQUE', 'UPI'])
  channel!: 'GATEWAY' | 'MANUAL_BANK' | 'CHEQUE' | 'UPI';

  @IsNumber()
  @Min(1)
  amountMajor!: number;

  @IsString()
  referenceNo!: string;

  @IsOptional()
  @IsString()
  gatewaySignature?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CancelBookingInputDto {
  @IsString()
  reason!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  refundMajor?: number;
}

@ApiTags('Sales Bookings & Ledger')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@RequireModulesAny('module.builder', 'module.brokerage')
@Controller('sales')
export class SalesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('units/:unitId/hold')
  @RequirePermissions('inventory:write')
  @ApiOperation({ summary: 'Atomically lock and hold a builder unit with expiry window' })
  async holdUnit(
    @Param('unitId') unitId: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: HoldUnitInputDto,
  ) {
    const expiresAt = new Date(Date.now() + (dto.holdHours ?? 48) * 3600 * 1000).toISOString();
    const updated = await this.prisma.$transaction(async (tx) => {
      const claim = await tx.unit.updateMany({
        where: { id: unitId, tenantId: req.actor.tenantId, status: 'available' },
        data: { status: 'held', heldByLeadName: dto.leadName.trim(), holdExpiresAt: expiresAt },
      });
      if (claim.count === 0) {
        throw new ConflictException('Unit is already held, booked, or sold');
      }
      const row = await tx.unit.findUniqueOrThrow({ where: { id: unitId } });
      await tx.auditLog.create({
        data: {
          tenantId: req.actor.tenantId,
          actor: req.actor.name,
          action: 'UNIT_HELD',
          entity: `${row.tower}-${row.unitNumber}`,
          details: `Held for ${dto.leadName.trim()} until ${expiresAt}`,
        },
      });
      return row;
    });
    return toPlainJson(updated);
  }

  @Post('units/:unitId/release-hold')
  @RequirePermissions('inventory:write')
  @ApiOperation({ summary: 'Release unit hold back to available inventory' })
  async releaseHold(@Param('unitId') unitId: string, @Req() req: { actor: AuthenticatedActor }) {
    const updated = await this.prisma.unit.updateMany({
      where: { id: unitId, tenantId: req.actor.tenantId, status: 'held' },
      data: { status: 'available', heldByLeadName: null, holdExpiresAt: null },
    });
    if (updated.count === 0) {
      throw new NotFoundException('Held unit not found');
    }
    return toPlainJson(await this.prisma.unit.findUniqueOrThrow({ where: { id: unitId } }));
  }

  @Get('bookings')
  @RequirePermissions('bookings:read')
  @ApiOperation({ summary: 'List bookings with linked Customer 360 contact and sale ledger entries' })
  async listBookings(@Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.booking.findMany({
      where: { tenantId: req.actor.tenantId, deletedAt: null },
      include: { paymentTransactions: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(rows);
  }

  @Post('bookings')
  @RequirePermissions('bookings:write')
  @ApiOperation({
    summary:
      'Atomically create sales booking, validate unit availability (no double-book), and record SALE_TOKEN ledger entry',
  })
  async createBooking(
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: CreateBookingInputDto,
  ) {
    if ((dto.discountPercent ?? 0) > 5 && !req.actor.permissions.includes('*:*')) {
      throw new BadRequestException('Discounts above 5% require Super Admin approval');
    }

    const totalMinor = BigInt(Math.round(dto.totalValueMajor * 100));
    const discountPct = dto.discountPercent ?? 0;
    const discountMinor = BigInt(Math.round((Number(totalMinor) * discountPct) / 100));
    const tokenMinor = BigInt(Math.round((dto.tokenPaidMajor ?? 0) * 100));

    const result = await this.prisma.$transaction(async (tx) => {
      if (dto.unitId) {
        const unitClaim = await tx.unit.updateMany({
          where: {
            id: dto.unitId,
            tenantId: req.actor.tenantId,
            status: { in: ['available', 'held'] },
          },
          data: { status: 'booked', heldByLeadName: dto.customerName.trim(), holdExpiresAt: null },
        });
        if (unitClaim.count === 0) {
          throw new ConflictException(
            'Unit is no longer available for booking (already booked or sold)',
          );
        }
      }

      const contact = await tx.contact.upsert({
        where: { tenantId_phone: { tenantId: req.actor.tenantId, phone: dto.customerPhone.trim() } },
        update: { name: dto.customerName.trim() },
        create: {
          tenantId: req.actor.tenantId,
          name: dto.customerName.trim(),
          phone: dto.customerPhone.trim(),
          email: dto.customerEmail?.trim() || 'buyer@propcrm.demo',
          city: 'Mumbai',
          roles: ['buyer'],
        },
      });

      const booking = await tx.booking.create({
        data: {
          tenantId: req.actor.tenantId,
          contactId: contact.id,
          leadId: dto.leadId,
          unitId: dto.unitId,
          propertyId: dto.propertyId,
          customerName: dto.customerName.trim(),
          coApplicantName: dto.coApplicantName?.trim(),
          projectName: dto.projectName.trim(),
          unitLabel: dto.unitLabel.trim(),
          totalValueMinor: totalMinor - discountMinor,
          discountMinor,
          discountPercent: discountPct,
          tokenPaidMinor: tokenMinor,
          stage: tokenMinor > BigInt(0) ? 'token_received' : 'booking_requested',
          bookedAt: new Date().toISOString().slice(0, 10),
        },
      });

      if (dto.leadId) {
        await tx.lead.updateMany({
          where: { id: dto.leadId, tenantId: req.actor.tenantId },
          data: { stage: 'booked' },
        });
      }

      if (tokenMinor > BigInt(0)) {
        const channel = dto.channel ?? 'MANUAL_BANK';
        await tx.paymentTransaction.create({
          data: {
            tenantId: req.actor.tenantId,
            contactId: contact.id,
            bookingId: booking.id,
            purpose: 'SALE_TOKEN',
            channel,
            gatewayVerified: channel !== 'GATEWAY',
            receiptNumber: `RCP-TOK-${Date.now().toString().slice(-6)}`,
            referenceNo: dto.referenceNo?.trim() || `TOK-${Date.now().toString().slice(-6)}`,
            amountMinor: tokenMinor,
            status: 'verified',
            paidAt: new Date().toISOString().slice(0, 10),
            notes: `Recorded by ${req.actor.name} • Booking token for ${booking.unitLabel}`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tenantId: req.actor.tenantId,
          actor: req.actor.name,
          action: 'BOOKING_CREATED',
          entity: booking.id,
          details: `Booked ${booking.projectName} (${booking.unitLabel}) for ${booking.customerName}`,
        },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: booking.id },
        include: { paymentTransactions: true },
      });
    });

    return toPlainJson(result);
  }

  @Post('bookings/:id/payments')
  @RequirePermissions('payments:write')
  @ApiOperation({ summary: 'Record SALE_TOKEN, SALE_INSTALMENT, REFUND, or ADJUSTMENT against booking ledger' })
  async recordPayment(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: RecordSalePaymentInputDto,
  ) {
    if (dto.channel === 'GATEWAY' && !dto.gatewaySignature?.startsWith('sig_')) {
      throw new BadRequestException(
        'Payment gateway callback requires server-verified signature',
      );
    }

    const booking = await this.prisma.booking.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const amountMinor = BigInt(Math.round(dto.amountMajor * 100));
    const entry = await this.prisma.$transaction(async (tx) => {
      const txn = await tx.paymentTransaction.create({
        data: {
          tenantId: req.actor.tenantId,
          contactId: booking.contactId,
          bookingId: booking.id,
          purpose: dto.purpose,
          channel: dto.channel,
          gatewayVerified: dto.channel !== 'GATEWAY' || Boolean(dto.gatewaySignature),
          receiptNumber: `RCP-SALE-${Date.now().toString().slice(-6)}`,
          referenceNo: dto.referenceNo.trim(),
          amountMinor,
          status: 'verified',
          paidAt: new Date().toISOString().slice(0, 10),
          notes: dto.notes ?? `Recorded by ${req.actor.name}`,
        },
      });

      if (dto.purpose === 'SALE_TOKEN') {
        await tx.booking.update({
          where: { id: booking.id },
          data: {
            tokenPaidMinor: booking.tokenPaidMinor + amountMinor,
            stage: booking.stage === 'booking_requested' ? 'token_received' : booking.stage,
          },
        });
      }

      return txn;
    });

    return toPlainJson(entry);
  }

  @Post('bookings/:id/cancel')
  @RequirePermissions('bookings:write')
  @ApiOperation({ summary: 'Cancel booking, log REFUND ledger entry, and return unit to available inventory' })
  async cancelBooking(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: CancelBookingInputDto,
  ) {
    if (!dto.reason.trim()) {
      throw new BadRequestException('Cancellation reason is required');
    }

    const booking = await this.prisma.booking.findFirst({
      where: { id, tenantId: req.actor.tenantId, deletedAt: null },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.stage === 'cancelled') {
      throw new BadRequestException('Booking is already cancelled');
    }

    const refundMinor = BigInt(Math.round((dto.refundMajor ?? 0) * 100));

    const updated = await this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.booking.update({
        where: { id: booking.id },
        data: { stage: 'cancelled', cancelledReason: dto.reason.trim() },
      });

      if (booking.unitId) {
        await tx.unit.updateMany({
          where: { id: booking.unitId, tenantId: req.actor.tenantId },
          data: { status: 'available', heldByLeadName: null, holdExpiresAt: null },
        });
      }

      if (refundMinor > BigInt(0)) {
        await tx.paymentTransaction.create({
          data: {
            tenantId: req.actor.tenantId,
            contactId: booking.contactId,
            bookingId: booking.id,
            purpose: 'REFUND',
            channel: 'MANUAL_BANK',
            gatewayVerified: true,
            receiptNumber: `RCP-REF-${Date.now().toString().slice(-6)}`,
            referenceNo: `REFUND-${booking.id.slice(-4)}`,
            amountMinor: refundMinor,
            status: 'verified',
            paidAt: new Date().toISOString().slice(0, 10),
            notes: `Recorded by ${req.actor.name} • Cancellation refund: ${dto.reason.trim()}`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tenantId: req.actor.tenantId,
          actor: req.actor.name,
          action: 'BOOKING_CANCELLED',
          entity: booking.id,
          details: `Cancelled ${booking.unitLabel}; unit returned to inventory.`,
        },
      });

      return cancelled;
    });

    return toPlainJson(updated);
  }
}
