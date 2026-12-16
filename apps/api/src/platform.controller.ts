import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  DashboardPersona,
  DashboardSummaryDto,
  DataScope,
  HealthResponseDto,
  PublicSiteHealthDto,
  SessionContextDto,
} from './common/dto/platform.dto';

@ApiTags('Platform')
@Controller()
export class PlatformController {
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
  @ApiOperation({ summary: 'Active tenant module flags and current user RBAC context' })
  @ApiOkResponse({ type: SessionContextDto })
  getSessionContext(): SessionContextDto {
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
