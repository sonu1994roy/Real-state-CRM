import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import {
  AnswerRfpQuestionDto,
  AskRfpQuestionDto,
  CreateRfpContractDto,
  CreateRfpDto,
  EvaluateRfpProposalDto,
  InviteRfpVendorsDto,
  PublishRfpDto,
  SubmitPropertyRequirementDto,
  SubmitRfpProposalDto,
  TransitionRfpStatusDto,
  UpdateProposalStatusDto,
  UpdateRfpDto,
  UpsertRfpTemplateDto,
} from './rfp.dto';
import { RfpService } from './rfp.service';

@ApiTags('Public RFP Opportunities & Proposals')
@Controller('public/rfps')
export class RfpPublicController {
  constructor(private readonly rfp: RfpService) {}

  @Get()
  @ApiOperation({ summary: 'List public published RFPs/RFIs/RFQs with category, transaction & location filters' })
  list(
    @Query('tenant') tenantSlug?: string,
    @Query('rfpType') rfpType?: string,
    @Query('category') category?: string,
    @Query('transactionType') transactionType?: string,
    @Query('location') location?: string,
    @Query('q') q?: string,
  ) {
    return this.rfp.listPublicRfps({
      tenantSlug,
      rfpType,
      category,
      transactionType,
      location,
      q,
    });
  }

  @Get('proposals/track')
  @ApiOperation({ summary: 'Track a submitted vendor RFP proposal by tracking code' })
  track(@Query('code') code = '') {
    return this.rfp.trackProposal(code);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get sanitized public RFP specification & public Q&A by SEO slug' })
  detail(@Param('slug') slug: string) {
    return this.rfp.getPublicRfp(slug);
  }

  @Post(':slug/questions')
  @ApiOperation({ summary: 'Ask a clarification question on an open public RFP' })
  ask(@Param('slug') slug: string, @Body() body: AskRfpQuestionDto) {
    return this.rfp.askPublicQuestion(slug, body);
  }

  @Post(':slug/proposals')
  @ApiOperation({ summary: 'Submit or save draft vendor/broker proposal for an open RFP' })
  submit(@Param('slug') slug: string, @Body() body: SubmitRfpProposalDto) {
    return this.rfp.submitPublicProposal(slug, body);
  }
}

@ApiTags('Public Property Requirements')
@Controller('public/requirements')
export class PublicRequirementsController {
  constructor(private readonly rfp: RfpService) {}

  @Post()
  @ApiOperation({ summary: 'Submit plain-language Property Requirement or Request a Proposal (links CRM Lead)' })
  submit(@Body() body: SubmitPropertyRequirementDto, @Query('tenant') tenant?: string) {
    return this.rfp.submitPropertyRequirement(body, tenant);
  }
}

@ApiTags('CRM RFP & Proposals Management')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm/rfps')
export class RfpAdminController {
  constructor(private readonly rfp: RfpService) {}

  @Get()
  @RequirePermissions('rfp:view')
  @ApiOperation({ summary: 'List all RFPs (partner persona sees open/public opportunities only)' })
  list(@Req() req: { actor: AuthenticatedActor }) {
    return this.rfp.listAdminRfps(req.actor);
  }

  @Get('templates')
  @RequirePermissions('rfp:view')
  @ApiOperation({ summary: 'List configurable Real Estate RFP/RFI/RFQ templates' })
  templates(@Req() req: { actor: AuthenticatedActor }) {
    return this.rfp.listTemplates(req.actor);
  }

  @Post('templates')
  @RequirePermissions('rfp:settings')
  @ApiOperation({ summary: 'Create or update an RFP category template & evaluation criteria' })
  upsertTemplate(@Req() req: { actor: AuthenticatedActor }, @Body() body: UpsertRfpTemplateDto) {
    return this.rfp.upsertTemplate(req.actor, body);
  }

  @Get('proposals')
  @RequirePermissions('proposal:view')
  @ApiOperation({ summary: 'List submitted proposals (strictly isolated to own submissions for partner/restricted roles)' })
  proposals(
    @Req() req: { actor: AuthenticatedActor },
    @Query('rfpId') rfpId?: string,
    @Query('mine') mine?: string,
  ) {
    return this.rfp.listProposals(req.actor, rfpId, mine === 'true');
  }

  @Get('contracts')
  @RequirePermissions('rfp:view')
  @ApiOperation({ summary: 'List indicative RFP awards & partner engagement records' })
  contracts(@Req() req: { actor: AuthenticatedActor }) {
    return this.rfp.listContracts(req.actor);
  }

  @Get(':id')
  @RequirePermissions('rfp:view')
  @ApiOperation({ summary: 'Get detailed RFP workspace (Q&A, invitations, timeline, status history)' })
  detail(@Req() req: { actor: AuthenticatedActor }, @Param('id') id: string) {
    return this.rfp.getRfpDetail(req.actor, id);
  }

  @Post()
  @RequirePermissions('rfp:create')
  @ApiOperation({ summary: 'Create a configurable real-estate RFI/RFP/RFQ draft' })
  create(@Req() req: { actor: AuthenticatedActor }, @Body() body: CreateRfpDto) {
    return this.rfp.createRfp(req.actor, body);
  }

  @Patch(':id')
  @RequirePermissions('rfp:edit')
  @ApiOperation({ summary: 'Update RFP specifications, commercial terms, criteria, or deadlines' })
  update(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: UpdateRfpDto,
  ) {
    return this.rfp.updateRfp(req.actor, id, body);
  }

  @Post(':id/transition')
  @RequirePermissions('rfp:edit')
  @ApiOperation({ summary: 'Execute validated RFP lifecycle transition with approval & RBAC checks' })
  transition(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: TransitionRfpStatusDto,
  ) {
    return this.rfp.transitionStatus(req.actor, id, body.targetStatus, body.note);
  }

  @Patch(':id/publish')
  @RequirePermissions('rfp:publish')
  @ApiOperation({ summary: 'Publish or unpublish an approved RFP' })
  publish(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: PublishRfpDto,
  ) {
    return this.rfp.setPublish(req.actor, id, body.publish);
  }

  @Post(':id/invite')
  @RequirePermissions('rfp:invite')
  @ApiOperation({ summary: 'Invite brokers, landlords, or service partners to submit proposals' })
  invite(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: InviteRfpVendorsDto,
  ) {
    return this.rfp.inviteVendors(req.actor, id, body);
  }

  @Post('questions/:questionId/answer')
  @RequirePermissions('rfp:edit')
  @ApiOperation({ summary: 'Answer a vendor clarification question' })
  answerQuestion(
    @Req() req: { actor: AuthenticatedActor },
    @Param('questionId') questionId: string,
    @Body() body: AnswerRfpQuestionDto,
  ) {
    return this.rfp.answerQuestion(req.actor, questionId, body);
  }

  @Post(':id/proposals')
  @RequirePermissions('proposal:submit')
  @ApiOperation({ summary: 'Submit or save draft partner proposal with multi-property inventory options' })
  submitPartnerProposal(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: SubmitRfpProposalDto,
  ) {
    return this.rfp.submitOrRevisePartnerProposal(req.actor, id, body);
  }

  @Patch(':id/proposals/:proposalId/revise')
  @RequirePermissions('proposal:edit')
  @ApiOperation({ summary: 'Revise an existing proposal before RFP submission deadline' })
  revisePartnerProposal(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Param('proposalId') proposalId: string,
    @Body() body: SubmitRfpProposalDto,
  ) {
    return this.rfp.submitOrRevisePartnerProposal(req.actor, id, body, proposalId);
  }

  @Patch('proposals/:proposalId/status')
  @RequirePermissions('proposal:view')
  @ApiOperation({ summary: 'Update proposal status (clarification requested, withdrawn, shortlisted, rejected)' })
  updateProposalStatus(
    @Req() req: { actor: AuthenticatedActor },
    @Param('proposalId') proposalId: string,
    @Body() body: UpdateProposalStatusDto,
  ) {
    return this.rfp.updateProposalStatus(req.actor, proposalId, body);
  }

  @Post(':rfpId/proposals/:proposalId/evaluate')
  @RequirePermissions('proposal:score')
  @ApiOperation({ summary: 'Score and evaluate a proposal against weighted RFP criteria' })
  evaluate(
    @Req() req: { actor: AuthenticatedActor },
    @Param('rfpId') rfpId: string,
    @Param('proposalId') proposalId: string,
    @Body() body: EvaluateRfpProposalDto,
  ) {
    return this.rfp.evaluateProposal(req.actor, rfpId, proposalId, body);
  }

  @Post(':rfpId/contracts')
  @RequirePermissions('rfp:award')
  @ApiOperation({ summary: 'Issue indicative RFP award & partner engagement record' })
  award(
    @Req() req: { actor: AuthenticatedActor },
    @Param('rfpId') rfpId: string,
    @Body() body: CreateRfpContractDto,
  ) {
    return this.rfp.createContract(req.actor, rfpId, body);
  }
}

@ApiTags('CRM Property Requirements Intake')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm/requirements')
export class PropertyRequirementsController {
  constructor(private readonly rfp: RfpService) {}

  @Get()
  @RequirePermissions('rfp:view')
  @ApiOperation({ summary: 'List public property requirements submitted by buyers & corporate tenants' })
  list(@Req() req: { actor: AuthenticatedActor }) {
    return this.rfp.listRequirements(req.actor);
  }

  @Post(':id/convert-to-rfp')
  @RequirePermissions('rfp:create')
  @ApiOperation({ summary: 'Promote an approved client property requirement into a formal RFP/RFQ draft' })
  convert(@Req() req: { actor: AuthenticatedActor }, @Param('id') id: string) {
    return this.rfp.convertRequirementToRfp(req.actor, id);
  }
}
