import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import {
  JwtRbacGuard,
  RequireModulesAny,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { toPlainJson } from '../common/json-helper';
import { PrismaService } from '../prisma/prisma.service';

export class ReviewSubmissionDto {
  @IsIn([
    'assign',
    'start_verification',
    'request_correction',
    'reject',
    'approve',
    'publish',
    'unpublish',
    'mark_sold',
    'mark_rented',
    'archive',
  ])
  action!:
    | 'assign'
    | 'start_verification'
    | 'request_correction'
    | 'reject'
    | 'approve'
    | 'publish'
    | 'unpublish'
    | 'mark_sold'
    | 'mark_rented'
    | 'archive';

  @IsOptional()
  @IsString()
  inspector?: string;

  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  validityDays?: number;
}

@ApiTags('Owner Submissions & Verification')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('listings:read')
  @RequireModulesAny('module.brokerage', 'module.rental', 'module.commercial', 'module.builder')
  @ApiOperation({ summary: 'List owner-submitted properties awaiting verification or approval' })
  async list(@Req() req: { actor: AuthenticatedActor }) {
    const rows = await this.prisma.ownerPropertySubmission.findMany({
      where: { tenantId: req.actor.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return toPlainJson(rows);
  }

  @Patch(':id/review')
  @RequirePermissions('submissions:review')
  @RequireModulesAny('module.brokerage', 'module.rental', 'module.commercial', 'module.builder')
  @ApiOperation({
    summary:
      'Perform verification workflow transition; mints approved inventory strictly on approve/publish',
  })
  async review(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: ReviewSubmissionDto,
  ) {
    const existing = await this.prisma.ownerPropertySubmission.findFirst({
      where: { id, tenantId: req.actor.tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Owner submission not found');
    }
    if ((dto.action === 'reject' || dto.action === 'request_correction') && !dto.reason?.trim()) {
      throw new BadRequestException('A reason is required when rejecting or requesting corrections');
    }

    const statusMap: Record<ReviewSubmissionDto['action'], string> = {
      assign: existing.status === 'submitted' ? 'pending_review' : existing.status,
      start_verification: 'verification_in_progress',
      request_correction: 'more_info_required',
      reject: 'rejected',
      approve: 'approved',
      publish: 'published',
      unpublish: 'temporarily_unavailable',
      mark_sold: 'sold',
      mark_rented: 'rented',
      archive: 'archived',
    };

    const nextValidity = dto.validityDays ?? existing.validityDays;
    const expiresAt = new Date(Date.now() + nextValidity * 86400000).toISOString().slice(0, 10);

    const updated = await this.prisma.$transaction(async (tx) => {
      let approvedListingId = existing.approvedListingId;

      if (dto.action === 'approve' || dto.action === 'publish') {
        const isPerMonth = existing.purpose === 'rent' || existing.purpose === 'lease';
        const slug = `${existing.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${existing.trackingCode.toLowerCase()}`;

        const listing = await tx.propertyListing.upsert({
          where: { submissionId: existing.id },
          update: {
            publishStatus: dto.action === 'publish' ? 'published' : 'approved',
            verified: true,
            validUntil: expiresAt,
          },
          create: {
            tenantId: existing.tenantId,
            submissionId: existing.id,
            slug,
            variant: existing.variant,
            transaction: isPerMonth ? 'Rent' : 'Buy',
            status: 'available',
            publishStatus: dto.action === 'publish' ? 'published' : 'approved',
            verified: true,
            title: existing.title,
            subtitle: `${existing.locality}, ${existing.city} • Owner Verified`,
            address: existing.address,
            locality: existing.locality,
            city: existing.city,
            pincode: existing.pincode,
            bedrooms: existing.bedrooms,
            bathrooms: existing.bathrooms,
            areaSqFt: existing.areaSqFt,
            priceMinor: existing.priceMinor,
            isPerMonth,
            furnishing: existing.furnishing,
            amenities: existing.amenities,
            images: existing.images,
            description: existing.description,
            ownerName: existing.ownerName,
            advisorName: req.actor.name,
            validUntil: expiresAt,
          },
        });
        approvedListingId = listing.id;
      } else if (approvedListingId && (dto.action === 'unpublish' || dto.action === 'archive')) {
        await tx.propertyListing.update({
          where: { id: approvedListingId },
          data: { publishStatus: 'unpublished' },
        });
      }

      const nextSub = await tx.ownerPropertySubmission.update({
        where: { id: existing.id },
        data: {
          status: statusMap[dto.action],
          assignedInspector: dto.inspector ?? existing.assignedInspector,
          reviewNotes: dto.reviewNotes ?? existing.reviewNotes,
          correctionRequestReason:
            dto.action === 'request_correction' ? dto.reason : existing.correctionRequestReason,
          rejectedReason: dto.action === 'reject' ? dto.reason : existing.rejectedReason,
          validityDays: nextValidity,
          expiresAt: dto.action === 'approve' || dto.action === 'publish' ? expiresAt : existing.expiresAt,
          approvedListingId,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: req.actor.tenantId,
          actor: req.actor.name,
          action: `SUBMISSION_${dto.action.toUpperCase()}`,
          entity: existing.trackingCode,
          details: `Transitioned to ${statusMap[dto.action]}`,
        },
      });

      return nextSub;
    });

    return toPlainJson(updated);
  }
}
