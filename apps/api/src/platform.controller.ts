import { Controller, Get, Optional, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  DashboardPersona,
  DashboardSummaryDto,
  DataScope,
  HealthResponseDto,
  PublicSiteHealthDto,
  SessionContextDto,
} from './common/dto/platform.dto';
import { JwtRbacGuard, type AuthenticatedActor } from './common/guards/rbac.guard';
import { PrismaService } from './prisma/prisma.service';

@ApiTags('Platform')
@Controller()
export class PlatformController {
  constructor(@Optional() private readonly prisma?: PrismaService) {}

  @Get('health')
  @ApiOperation({ summary: 'Service health check' })
  @ApiOkResponse({ type: HealthResponseDto })
  getHealth(): HealthResponseDto {
    return {
      status: 'ok',
      service: 'propcrm-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('session/context')
  @UseGuards(JwtRbacGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Active tenant module flags and current authenticated user RBAC context' })
  @ApiOkResponse({ type: SessionContextDto })
  async getSessionContext(@Req() req?: { actor?: AuthenticatedActor }): Promise<SessionContextDto> {
    if (req?.actor && this.prisma) {
      const user = await this.prisma.user.findUnique({
        where: { id: req.actor.userId },
        include: { tenant: true },
      });
      if (user) {
        return {
          tenant: {
            id: user.tenant.id,
            name: user.tenant.name,
            currency: user.tenant.currency,
            businessModel: user.tenant.businessModel as 'builder' | 'brokerage' | 'hybrid',
            modules: (user.tenant.modulesJson ?? {}) as Record<string, boolean>,
          },
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            roleLabel: user.roleLabel,
            persona: (Object.values(DashboardPersona).includes(user.persona as DashboardPersona)
              ? user.persona
              : DashboardPersona.MANAGER) as DashboardPersona,
            dataScope: user.dataScope as DataScope,
            permissions: user.permissions,
          },
        };
      }
    }

    return {
      tenant: {
        id: 'ten_builder_01',
        name: 'Apex Horizon Developers',
        currency: 'INR',
        businessModel: 'builder',
        modules: {
          'module.builder': true,
          'module.brokerage': false,
          'module.rental': false,
          'module.commercial': false,
          'module.partners': true,
          'module.website': true,
          'module.postsales': true,
        },
      },
      user: {
        id: 'usr_mgr_01',
        name: 'Priya Nair',
        email: 'priya@apexhorizon.in',
        roleLabel: 'Sales Manager',
        persona: DashboardPersona.MANAGER,
        dataScope: DataScope.TEAM,
        permissions: [
          'leads:read',
          'leads:write',
          'leads:reassign',
          'contacts:read',
          'tasks:read',
          'visits:read',
          'projects:read',
          'inventory:read',
          'bookings:read',
          'partners:read',
          'reports:read',
        ],
      },
    };
  }

  @Get('dashboard/summary')
  @UseGuards(JwtRbacGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Role-specific dashboard summary metrics' })
  @ApiQuery({ name: 'persona', enum: DashboardPersona, required: false })
  @ApiOkResponse({ type: DashboardSummaryDto })
  getDashboardSummary(
    @Query('persona') persona: DashboardPersona = DashboardPersona.MANAGER,
  ): DashboardSummaryDto {
    return {
      persona,
      headline: 'Team Performance & SLA Watch',
      primaryActionLabel: 'Add Lead',
      primaryActionRoute: '/crm/leads',
      kpis: [
        {
          id: 'new_leads',
          label: 'New Leads Today',
          value: '34',
          delta: '+18% vs last week',
          trend: 'positive',
        },
        {
          id: 'sla_breaches',
          label: 'SLA Alerts (>15m)',
          value: '3',
          delta: '-2 vs yesterday',
          trend: 'positive',
        },
      ],
      pipeline: [
        { stageKey: 'new', label: 'New', count: 24, valueMinor: 3600000000 },
        { stageKey: 'qualified', label: 'Qualified', count: 18, valueMinor: 4200000000 },
      ],
      tasks: [
        {
          id: 'tsk_01',
          title: 'Follow up with Rahul Menon on Tower B 3 BHK',
          dueAt: '2026-12-15T19:00:00+05:30',
          status: 'today',
          priority: 'High',
        },
      ],
    };
  }

  @Get('public/site')
  @ApiOperation({ summary: 'Public website status DTO (approved & published fields only)' })
  @ApiOkResponse({ type: PublicSiteHealthDto })
  getPublicSiteStatus(): PublicSiteHealthDto {
    return {
      siteName: 'Apex Horizon Developers',
      status: 'published',
      websiteEnabled: true,
    };
  }
}
