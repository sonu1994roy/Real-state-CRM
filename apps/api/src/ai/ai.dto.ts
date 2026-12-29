import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class UpdateAiAgentDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsIn(['openai', 'anthropic', 'google_gemini', 'azure_openai', 'local_heuristic'])
  provider?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  modelName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  apiKey?: string;

  @IsOptional()
  @IsBoolean()
  clearApiKey?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  systemPrompt?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(32000)
  maxTokens?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100000)
  monthlyBudgetUsd?: number;

  @IsOptional()
  @IsBoolean()
  requireHumanApproval?: boolean;

  @IsOptional()
  @IsObject()
  routingRule?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedPermissions?: string[];
}

export class CreateAiKnowledgeDto {
  @IsIn([
    'buyer_acquisition',
    'investor_intelligence',
    'property_discovery',
    'lead_scoring',
    'conversation_copilot',
  ])
  agentKey!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @IsIn(['inventory_catalog', 'market_guide', 'policy_doc', 'url_feed', 'faq'])
  sourceType!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  contentExcerpt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  sourceUrl?: string;
}

export class ReviewAiApprovalDto {
  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(600)
  reviewedNote?: string;
}

export class PublicAiDiscoverDto {
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  query!: string;

  @IsOptional()
  @IsString()
  tenantSlug?: string;

  @IsOptional()
  @IsString()
  transaction?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxPriceMajor?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  bedrooms?: number;
}

export class UpsertPropertyMediaDto {
  @IsIn([
    'image',
    'panorama_360',
    'model_3d',
    'floorplan_2d',
    'floorplan_3d',
    'video',
    'virtual_tour_url',
  ])
  kind!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  sceneGroup?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  floorLabel?: string;

  @IsOptional()
  @IsArray()
  hotspots?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  roomSpecs?: Record<string, unknown>[];

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class RecordPriceHistoryDto {
  @IsInt()
  @Min(0)
  newPriceMinor!: number;

  @IsIn(['available', 'held', 'under_offer', 'booked', 'sold', 'rented'])
  newStatus!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class BulkImportPropertyRowDto {
  @IsString()
  title!: string;

  @IsIn(['builder_unit', 'resale', 'rental', 'commercial', 'land'])
  type!: string;

  @IsString()
  city!: string;

  @IsString()
  locality!: string;

  @IsInt()
  @Min(50)
  areaSqFt!: number;

  @IsInt()
  @Min(1)
  priceMinor!: number;

  @IsOptional()
  @IsString()
  ownerName?: string;
}

export class BulkImportPropertiesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkImportPropertyRowDto)
  items!: BulkImportPropertyRowDto[];
}
