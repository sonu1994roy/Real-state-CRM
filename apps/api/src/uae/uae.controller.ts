import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import {
  UaeBuyerStageDto,
  UaeConnectorPullDto,
  UaeConversationHandoffDto,
  UaeConversationMessageDto,
  UaeDiscoveryDto,
  UaeEnquiryDto,
  UaeExternalCrmSyncDto,
  UaeInvestorBriefDto,
  UaeInvestorDto,
  UaeInvestorUpdateDto,
  UaePublicationDto,
  UaeSourceDto,
  UaeSourceStateDto,
  UaeStockBatchDto,
  UaeViewingUpdateDto,
} from './uae.dto';
import { UaeAgentService } from './uae-agent.service';
import { UaeBuyersService } from './uae-buyers.service';
import { UaeConnectorsService } from './uae-connectors.service';
import { UaeInventoryService } from './uae-inventory.service';
import { UaeInvestorsService } from './uae-investors.service';
import { UaeMessagingService } from './uae-messaging.service';

type StaffRequest = { actor: AuthenticatedActor };

function workspacePage(page: number) {
  if (page < 1 || page > 10000) throw new BadRequestException('Page must be between 1 and 10000');
  return page;
}

@Controller('public/uae')
@ApiTags('Dubai public catalogue')
export class UaePublicController {
  constructor(
    private readonly inventory: UaeInventoryService,
    private readonly buyers: UaeBuyersService,
    private readonly agent: UaeAgentService,
  ) {}

  @Post('discovery')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Search available, approved Dubai listings using structured or natural-language filters',
  })
  discover(@Body() input: UaeDiscoveryDto) {
    return this.inventory.discover(input);
  }

  @Post('enquiries')
  @ApiOperation({ summary: 'Request adviser contact or a Dubai viewing' })
  enquire(@Body() input: UaeEnquiryDto) {
    return this.buyers.submit(input);
  }

  @Get('whatsapp/webhook')
  @ApiOperation({ summary: 'Verify Meta WhatsApp Business Cloud API webhook challenge' })
  verifyWhatsAppWebhook(
    @Query('hub.mode') mode?: string,
    @Query('hub.verify_token') token?: string,
    @Query('hub.challenge') challenge?: string,
  ) {
    return this.agent.verifyWebhookChallenge(mode, token, challenge);
  }

  @Post('whatsapp/webhook')
  @HttpCode(200)
  @ApiOperation({ summary: 'Process two-way inbound WhatsApp buyer messages with AI acquisition concierge' })
  handleWhatsAppWebhook(
    @Body() payload: Record<string, unknown>,
    @Req() req: { rawBody?: Buffer | string },
    @Headers('x-hub-signature-256') signature?: string,
  ) {
    const raw =
      typeof req.rawBody === 'string'
        ? req.rawBody
        : req.rawBody
          ? req.rawBody.toString('utf8')
          : JSON.stringify(payload);
    return this.agent.handleWhatsAppWebhook(payload, raw, signature);
  }
}

@Controller('crm/uae')
@ApiTags('Dubai CRM workspace')
@UseGuards(JwtRbacGuard)
@ApiBearerAuth()
export class UaeWorkspaceController {
  constructor(
    private readonly inventory: UaeInventoryService,
    private readonly buyers: UaeBuyersService,
    private readonly investors: UaeInvestorsService,
    private readonly messaging: UaeMessagingService,
    private readonly agent: UaeAgentService,
    private readonly connectors: UaeConnectorsService,
  ) {}

  @Get('inventory')
  @RequirePermissions('listings:read')
  stock(
    @Req() { actor }: StaffRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.inventory.getStaffStock(actor, workspacePage(page));
  }

  @Post('sources')
  @RequirePermissions('listings:publish')
  registerSource(@Req() { actor }: StaffRequest, @Body() input: UaeSourceDto) {
    return this.inventory.registerSource(actor, input);
  }

  @Patch('sources/:code')
  @RequirePermissions('listings:publish')
  setSourceActive(
    @Req() { actor }: StaffRequest,
    @Param('code') code: string,
    @Body() input: UaeSourceStateDto,
  ) {
    return this.inventory.setSourceActive(actor, code, input.active);
  }

  @Post('sources/:code/stock')
  @HttpCode(200)
  @RequirePermissions('listings:write')
  sync(
    @Req() { actor }: StaffRequest,
    @Param('code') code: string,
    @Body() input: UaeStockBatchDto,
  ) {
    return this.inventory.sync(actor, code, input.items);
  }

  @Patch('inventory/:id/publication')
  @RequirePermissions('listings:publish')
  publish(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaePublicationDto,
  ) {
    return this.inventory.setPublication(actor, id, input.publish);
  }

  @Get('buyers')
  @RequirePermissions('leads:read')
  listBuyers(
    @Req() { actor }: StaffRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.buyers.list(actor, workspacePage(page));
  }

  @Patch('buyers/:id/stage')
  @RequirePermissions('leads:write')
  moveBuyer(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeBuyerStageDto,
  ) {
    return this.buyers.updateStage(actor, id, input);
  }

  @Patch('viewings/:id')
  @RequirePermissions('leads:write')
  updateViewing(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeViewingUpdateDto,
  ) {
    return this.buyers.updateViewing(actor, id, input);
  }

  @Post('viewings/:id/confirmation')
  @RequirePermissions('leads:write')
  sendViewingConfirmation(@Req() { actor }: StaffRequest, @Param('id') id: string) {
    return this.messaging.confirmViewing(actor, id);
  }

  @Get('investors')
  @RequirePermissions('investors:read')
  listInvestors(
    @Req() { actor }: StaffRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.investors.list(actor, workspacePage(page));
  }

  @Post('investors')
  @RequirePermissions('investors:write')
  recordInvestor(@Req() { actor }: StaffRequest, @Body() input: UaeInvestorDto) {
    return this.investors.save(actor, input);
  }

  @Post('investors/brief')
  @HttpCode(200)
  @RequirePermissions('investors:write')
  investorBrief(@Req() { actor }: StaffRequest, @Body() input: UaeInvestorBriefDto) {
    return this.investors.brief(actor, input.excerpt);
  }

  @Patch('investors/:id')
  @RequirePermissions('investors:write')
  reviewInvestor(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeInvestorUpdateDto,
  ) {
    return this.investors.save(actor, input, id);
  }

  @Post('investors/:id/enrich-match')
  @HttpCode(200)
  @RequirePermissions('investors:write')
  enrichInvestor(@Req() { actor }: StaffRequest, @Param('id') id: string) {
    return this.investors.enrichAndMatch(actor, id);
  }

  @Post('buyers/:id/ai-match')
  @HttpCode(200)
  @RequirePermissions('leads:read')
  aiMatchBuyer(@Req() { actor }: StaffRequest, @Param('id') id: string) {
    return this.agent.matchPropertiesForBuyer(actor, id);
  }

  @Post('buyers/:id/sync-crm')
  @HttpCode(200)
  @RequirePermissions('leads:write')
  syncBuyerCrm(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeExternalCrmSyncDto,
  ) {
    return this.connectors.syncBuyerToExternalCrm(actor, id, input);
  }

  @Get('conversations')
  @RequirePermissions('leads:read')
  listConversations(
    @Req() { actor }: StaffRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.agent.listConversations(actor, workspacePage(page));
  }

  @Post('conversations/:id/messages')
  @RequirePermissions('leads:write')
  sendConversationMessage(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeConversationMessageDto,
  ) {
    return this.agent.sendAdviserMessage(actor, id, input);
  }

  @Patch('conversations/:id/handoff')
  @RequirePermissions('leads:write')
  setConversationHandoff(
    @Req() { actor }: StaffRequest,
    @Param('id') id: string,
    @Body() input: UaeConversationHandoffDto,
  ) {
    return this.agent.setHandoff(actor, id, input);
  }

  @Post('sources/:code/pull')
  @HttpCode(200)
  @RequirePermissions('listings:write')
  pullSourceFeed(
    @Req() { actor }: StaffRequest,
    @Param('code') code: string,
    @Body() input: UaeConnectorPullDto,
  ) {
    return this.connectors.pullFromSource(actor, code, input);
  }

  @Get('connectors')
  @RequirePermissions('listings:read')
  listConnectors(@Req() { actor }: StaffRequest) {
    return this.connectors.listConnectors(actor);
  }

  @Get('analytics')
  @RequirePermissions('leads:read')
  getAnalytics(@Req() { actor }: StaffRequest) {
    return this.connectors.getAnalytics(actor);
  }
}
