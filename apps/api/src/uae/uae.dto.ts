import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const UAE_TRANSACTIONS = ['buy', 'rent'] as const;
export const UAE_PROPERTY_TYPES = ['ready', 'off_plan'] as const;
export const UAE_STOCK_STATUSES = ['available', 'held', 'sold', 'rented', 'withdrawn'] as const;
export const UAE_SOURCE_KINDS = ['developer', 'secondary', 'provider'] as const;
export const UAE_INVESTOR_STAGES = ['research', 'qualified', 'presented', 'won', 'closed'] as const;
export const UAE_CONTACT_CHANNELS = ['phone', 'email', 'whatsapp'] as const;
export const UAE_BUYER_STAGES = ['new', 'contacted', 'qualified', 'lost'] as const;
export const UAE_NOTICE_VERSION = 'uae-buyer-enquiry-v1';
const MAX_PRICE_AED = 10_000_000_000;
const HTTPS = { protocols: ['https'], require_protocol: true, disallow_auth: true };
const ISO_WITH_TIMEZONE = /T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/;
const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class UaeFiltersDto {
  @ApiPropertyOptional({ enum: UAE_TRANSACTIONS })
  @IsOptional()
  @IsIn(UAE_TRANSACTIONS)
  transaction?: (typeof UAE_TRANSACTIONS)[number];

  @ApiPropertyOptional({ enum: UAE_PROPERTY_TYPES })
  @IsOptional()
  @IsIn(UAE_PROPERTY_TYPES)
  propertyType?: (typeof UAE_PROPERTY_TYPES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @trim()
  @IsString()
  @Length(1, 100)
  community?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 20 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PRICE_AED })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_AED)
  maxPriceAed?: number;
}

export class UaeDiscoveryDto extends UaeFiltersDto {
  @ApiPropertyOptional({ maxLength: 400 })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(400)
  query?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number;
}

export class UaeEnquiryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  requestId!: string;

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiProperty()
  @IsString()
  @Length(8, 25)
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @trim()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiProperty({ enum: UAE_CONTACT_CHANNELS })
  @IsIn(UAE_CONTACT_CHANNELS)
  contactChannel!: (typeof UAE_CONTACT_CHANNELS)[number];

  @ApiProperty({ enum: ['en', 'ar'] })
  @IsIn(['en', 'ar'])
  locale!: 'en' | 'ar';

  @ApiProperty()
  @IsBoolean()
  consentAccepted!: boolean;

  @ApiPropertyOptional({ type: UaeFiltersDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UaeFiltersDto)
  requirements?: UaeFiltersDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 80)
  listingId?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(ISO_WITH_TIMEZONE)
  viewingAt?: string;
}

export class UaeSourceDto {
  @ApiProperty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @Length(2, 40)
  code!: string;

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiProperty({ enum: UAE_SOURCE_KINDS })
  @IsIn(UAE_SOURCE_KINDS)
  kind!: (typeof UAE_SOURCE_KINDS)[number];

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 200)
  termsRef!: string;
}

export class UaeStockItemDto {
  @ApiProperty()
  @trim()
  @IsString()
  @Length(1, 100)
  externalId!: string;

  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true })
  @Matches(ISO_WITH_TIMEZONE)
  observedAt!: string;

  @ApiProperty({ enum: UAE_STOCK_STATUSES })
  @IsIn(UAE_STOCK_STATUSES)
  status!: (typeof UAE_STOCK_STATUSES)[number];

  @ApiProperty({ enum: UAE_TRANSACTIONS })
  @IsIn(UAE_TRANSACTIONS)
  transaction!: (typeof UAE_TRANSACTIONS)[number];

  @ApiProperty({ enum: UAE_PROPERTY_TYPES })
  @IsIn(UAE_PROPERTY_TYPES)
  propertyType!: (typeof UAE_PROPERTY_TYPES)[number];

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 180)
  title!: string;

  @IsOptional()
  @trim()
  @IsString()
  @Length(2, 180)
  titleAr?: string;

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 100)
  community!: string;

  @IsOptional()
  @trim()
  @IsString()
  @Length(2, 100)
  communityAr?: string;

  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 3000)
  description!: string;

  @IsOptional()
  @trim()
  @IsString()
  @Length(2, 3000)
  descriptionAr?: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(50)
  bathrooms!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  areaSqFt!: number;

  @ApiProperty({ description: 'Whole AED for a sale, or AED per year for a rental' })
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_AED)
  priceAed!: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @MaxLength(1500, { each: true })
  @IsUrl(HTTPS, { each: true })
  images?: string[];

  @IsOptional()
  @trim()
  @Matches(/^[a-zA-Z0-9-]{3,80}$/)
  permitNumber?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(ISO_WITH_TIMEZONE)
  permitExpiresAt?: string;

  @IsOptional()
  @MaxLength(1500)
  @IsUrl(HTTPS)
  madmounUrl?: string;

  @IsOptional()
  @MaxLength(1500)
  @IsUrl(HTTPS)
  madmounQrUrl?: string;
}

export class UaeStockBatchDto {
  @ApiProperty({ type: [UaeStockItemDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => UaeStockItemDto)
  items!: UaeStockItemDto[];
}

export class UaeInvestorDto {
  @ApiProperty()
  @trim()
  @IsString()
  @Length(2, 160)
  investorName!: string;

  @ApiProperty()
  @MaxLength(1500)
  @IsUrl(HTTPS)
  evidenceUrl!: string;

  @ApiProperty()
  @trim()
  @IsString()
  @Length(8, 2000)
  mandate!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_AED)
  budgetAed?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  horizonMonths?: number;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  listingId?: string;
}

export class UaeInvestorUpdateDto extends UaeInvestorDto {
  @ApiProperty({ enum: UAE_INVESTOR_STAGES })
  @IsIn(UAE_INVESTOR_STAGES)
  stage!: (typeof UAE_INVESTOR_STAGES)[number];
}

export class UaeInvestorBriefDto {
  @ApiProperty()
  @trim()
  @IsString()
  @Length(20, 2000)
  excerpt!: string;
}

export class UaeViewingUpdateDto {
  @ApiProperty({ enum: ['scheduled', 'cancelled', 'completed'] })
  @IsIn(['scheduled', 'cancelled', 'completed'])
  status!: 'scheduled' | 'cancelled' | 'completed';

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(ISO_WITH_TIMEZONE)
  scheduledAt?: string;
}

export class UaePublicationDto {
  @ApiProperty()
  @IsBoolean()
  publish!: boolean;
}

export class UaeBuyerStageDto {
  @ApiProperty({ enum: UAE_BUYER_STAGES })
  @IsIn(UAE_BUYER_STAGES)
  stage!: (typeof UAE_BUYER_STAGES)[number];

  @IsOptional()
  @trim()
  @IsString()
  @Length(2, 300)
  lostReason?: string;
}

export class UaeSourceStateDto {
  @ApiProperty()
  @IsBoolean()
  active!: boolean;
}

export class UaeConversationMessageDto {
  @ApiProperty()
  @trim()
  @IsString()
  @Length(1, 2000)
  body!: string;

  @ApiPropertyOptional({ enum: ['whatsapp', 'email', 'internal'] })
  @IsOptional()
  @IsIn(['whatsapp', 'email', 'internal'])
  channel?: 'whatsapp' | 'email' | 'internal';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  useTemplate?: boolean;
}

export class UaeConversationHandoffDto {
  @ApiProperty({ enum: ['ai_active', 'human_handoff', 'closed'] })
  @IsIn(['ai_active', 'human_handoff', 'closed'])
  status!: 'ai_active' | 'human_handoff' | 'closed';

  @ApiPropertyOptional()
  @IsOptional()
  @trim()
  @IsString()
  @Length(2, 100)
  assignedTo?: string;
}

export class UaeConnectorPullDto {
  @ApiProperty({ enum: ['developer_feed', 'property_finder', 'bayut'] })
  @IsIn(['developer_feed', 'property_finder', 'bayut'])
  provider!: 'developer_feed' | 'property_finder' | 'bayut';

  @ApiPropertyOptional()
  @IsOptional()
  @MaxLength(1500)
  @IsUrl(HTTPS)
  feedUrl?: string;

  @ApiPropertyOptional({ type: [Object] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  items?: Record<string, unknown>[];
}

export class UaeExternalCrmSyncDto {
  @ApiProperty({ enum: ['propspace', 'hubspot', 'webhook'] })
  @IsIn(['propspace', 'hubspot', 'webhook'])
  provider!: 'propspace' | 'hubspot' | 'webhook';
}
