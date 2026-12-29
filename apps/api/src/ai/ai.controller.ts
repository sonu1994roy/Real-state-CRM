import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import {
  CreateAiKnowledgeDto,
  PublicAiDiscoverDto,
  ReviewAiApprovalDto,
  UpdateAiAgentDto,
} from './ai.dto';
import { AiPlatformService } from './ai.service';

@ApiTags('Public AI Property Discovery')
@Controller('public/ai')
export class AiPublicController {
  constructor(private readonly ai: AiPlatformService) {}

  @Post('discover')
  @ApiOperation({ summary: 'Natural-language AI property search & explainable matching' })
  discover(@Body() body: PublicAiDiscoverDto) {
    return this.ai.publicDiscover(body);
  }
}

@ApiTags('AI Command Center & Governance')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller('crm/ai')
export class AiAdminController {
  constructor(private readonly ai: AiPlatformService) {}

  @Get('command-center')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'Executive AI Command Center monitoring metrics' })
  commandCenter(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.getCommandCenter(req.actor);
  }

  @Get('agents')
  @RequirePermissions('modules:read')
  @ApiOperation({ summary: 'List AI agents and masked provider configuration' })
  agents(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.listAgents(req.actor);
  }

  @Patch('agents/:agentKey')
  @RequirePermissions('modules:write')
  @ApiOperation({ summary: 'Update AI agent model, encrypted API credentials, prompts & guardrails' })
  updateAgent(
    @Req() req: { actor: AuthenticatedActor },
    @Param('agentKey') agentKey: string,
    @Body() body: UpdateAiAgentDto,
  ) {
    return this.ai.updateAgent(req.actor, agentKey, body);
  }

  @Get('knowledge')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'List agent knowledge sources' })
  knowledge(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.listKnowledge(req.actor);
  }

  @Post('knowledge')
  @RequirePermissions('modules:write')
  @ApiOperation({ summary: 'Add AI knowledge base source' })
  createKnowledge(@Req() req: { actor: AuthenticatedActor }, @Body() body: CreateAiKnowledgeDto) {
    return this.ai.createKnowledge(req.actor, body);
  }

  @Get('usage')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List AI token usage, latency & estimated cost logs' })
  usage(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.listUsage(req.actor);
  }

  @Get('approvals')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'List AI human-in-the-loop approval items' })
  approvals(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.listApprovals(req.actor);
  }

  @Patch('approvals/:id')
  @RequirePermissions('leads:write')
  @ApiOperation({ summary: 'Approve or reject AI recommendation / draft output' })
  reviewApproval(
    @Req() req: { actor: AuthenticatedActor },
    @Param('id') id: string,
    @Body() body: ReviewAiApprovalDto,
  ) {
    return this.ai.reviewApproval(req.actor, id, body);
  }

  @Get('lead-scoring')
  @RequirePermissions('leads:read')
  @ApiOperation({ summary: 'AI Lead Scoring, intent classification & duplicate suggestions' })
  leadScoring(@Req() req: { actor: AuthenticatedActor }) {
    return this.ai.getLeadScoringInsights(req.actor);
  }
}
