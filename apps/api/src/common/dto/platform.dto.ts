import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsInt, IsObject, IsOptional, IsString } from 'class-validator';

export enum TenantModuleKey {
  BUILDER = 'module.builder',
  BROKERAGE = 'module.brokerage',
  RENTAL = 'module.rental',
  COMMERCIAL = 'module.commercial',
  PARTNERS = 'module.partners',
  WEBSITE = 'module.website',
  POSTSALES = 'module.postsales',
}

export enum DashboardPersona {
  AGENT = 'agent',
  MANAGER = 'manager',
  ADMIN = 'admin',
  ACCOUNTS = 'accounts',
  CONTENT_EDITOR = 'content_editor',
  PARTNER = 'partner',
}

export enum DataScope {
  OWN = 'own',
  TEAM = 'team',
  PROJECT = 'project',
  BUSINESS_UNIT = 'business_unit',
  TENANT = 'tenant',
}

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  @IsString()
  status!: string;

  @ApiProperty({ example: 'propcrm-api' })
  @IsString()
  service!: string;

  @ApiProperty({ example: '0.1.0' })
  @IsString()
  version!: string;

  @ApiProperty({ example: '2026-12-15T08:30:00.000Z' })
  @IsString()
  timestamp!: string;
}

export class TenantSummaryDto {
  @ApiProperty({ example: 'ten_builder_01' })
  @IsString()
  id!: string;

  @ApiProperty({ example: 'Apex Horizon Developers' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'INR' })
  @IsString()
  currency!: string;

  @ApiProperty({
    enum: ['builder', 'brokerage', 'hybrid'],
    example: 'builder',
  })
  @IsString()
  businessModel!: 'builder' | 'brokerage' | 'hybrid';

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'boolean' },
    example: {
      'module.builder': true,
      'module.brokerage': false,
      'module.rental': false,
      'module.commercial': false,
      'module.partners': true,
      'module.website': true,
      'module.postsales': true,
    },
  })
  @IsObject()
  modules!: Record<string, boolean>;
}

export class UserSessionDto {
  @ApiProperty({ example: 'usr_01' })
  @IsString()
  id!: string;

  @ApiProperty({ example: 'Priya Nair' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'priya@apexhorizon.in' })
  @IsString()
  email!: string;

  @ApiProperty({ example: 'Sales Manager' })
  @IsString()
  roleLabel!: string;

  @ApiProperty({ enum: DashboardPersona, example: DashboardPersona.MANAGER })
  @IsEnum(DashboardPersona)
  persona!: DashboardPersona;

  @ApiProperty({ enum: DataScope, example: DataScope.TEAM })
  @IsEnum(DataScope)
  dataScope!: DataScope;

  @ApiProperty({ type: [String], example: ['leads:read', 'leads:write', 'leads:reassign'] })
  @IsArray()
  @IsString({ each: true })
  permissions!: string[];
}

export class SessionContextDto {
  @ApiProperty({ type: TenantSummaryDto })
  tenant!: TenantSummaryDto;

  @ApiProperty({ type: UserSessionDto })
  user!: UserSessionDto;
}

export class DashboardKpiDto {
  @ApiProperty({ example: 'new_leads_today' })
  @IsString()
  id!: string;

  @ApiProperty({ example: 'New Leads Today' })
  @IsString()
  label!: string;

  @ApiProperty({ example: '34' })
  @IsString()
  value!: string;

  @ApiProperty({ example: '+18% vs last week', required: false })
  @IsOptional()
  @IsString()
  delta?: string;

  @ApiProperty({ enum: ['positive', 'negative', 'neutral'], example: 'positive' })
  @IsString()
  trend!: 'positive' | 'negative' | 'neutral';
}

export class DashboardPipelineCountDto {
  @ApiProperty({ example: 'qualified' })
  @IsString()
  stageKey!: string;

  @ApiProperty({ example: 'Qualified' })
  @IsString()
  label!: string;

  @ApiProperty({ example: 18 })
  @IsInt()
  count!: number;

  @ApiProperty({ example: 4500000000, description: 'Minor units (paise/cents)' })
  @IsInt()
  valueMinor!: number;
}

export class DashboardTaskItemDto {
  @ApiProperty({ example: 'tsk_01' })
  @IsString()
  id!: string;

  @ApiProperty({ example: 'Call Rahul Menon (Dubai NRI)' })
  @IsString()
  title!: string;

  @ApiProperty({ example: '2026-12-15T19:00:00+05:30' })
  @IsString()
  dueAt!: string;

  @ApiProperty({ enum: ['overdue', 'today', 'upcoming'], example: 'today' })
  @IsString()
  status!: 'overdue' | 'today' | 'upcoming';

  @ApiProperty({ example: 'High' })
  @IsString()
  priority!: string;
}

export class DashboardSummaryDto {
  @ApiProperty({ enum: DashboardPersona })
  @IsEnum(DashboardPersona)
  persona!: DashboardPersona;

  @ApiProperty({ example: 'Manager Team Snapshot' })
  @IsString()
  headline!: string;

  @ApiProperty({ example: 'Add Lead' })
  @IsString()
  primaryActionLabel!: string;

  @ApiProperty({ example: '/crm/leads' })
  @IsString()
  primaryActionRoute!: string;

  @ApiProperty({ type: [DashboardKpiDto] })
  kpis!: DashboardKpiDto[];

  @ApiProperty({ type: [DashboardPipelineCountDto] })
  pipeline!: DashboardPipelineCountDto[];

  @ApiProperty({ type: [DashboardTaskItemDto] })
  tasks!: DashboardTaskItemDto[];
}

export class PublicSiteHealthDto {
  @ApiProperty({ example: 'Apex Horizon Developers' })
  @IsString()
  siteName!: string;

  @ApiProperty({ example: 'published' })
  @IsString()
  status!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  websiteEnabled!: boolean;
}
