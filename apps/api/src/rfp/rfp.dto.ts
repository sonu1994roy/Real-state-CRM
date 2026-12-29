import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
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

export class RfpCriterionInputDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  key!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  label!: string;

  @IsNumber()
  @Min(1)
  @Max(100)
  weight!: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class RfpDocumentInputDto {
  @IsString()
  id!: string;

  @IsString()
  name!: string;

  @IsString()
  category!: string;

  @IsString()
  url!: string;

  @IsIn(['public', 'invited', 'internal'])
  visibility!: 'public' | 'invited' | 'internal';
}

export class CreateRfpDto {
  @IsOptional()
  @IsIn(['RFI', 'RFP', 'RFQ'])
  rfpType?: 'RFI' | 'RFP' | 'RFQ';

  @IsOptional()
  @IsString()
  category?: string;

  @IsString()
  @MinLength(4)
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;

  @IsOptional()
  @IsString()
  issuingOrg?: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsString()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(500)
  summary!: string;

  @IsOptional()
  @IsString()
  businessObjective?: string;

  @IsString()
  @MinLength(20)
  descriptionHtml!: string;

  @IsArray()
  @IsString({ each: true })
  scopeItems!: string[];

  @IsArray()
  @IsString({ each: true })
  eligibilityCriteria!: string[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RfpCriterionInputDto)
  evaluationCriteria!: RfpCriterionInputDto[];

  @IsOptional()
  @IsObject()
  propertyRequirements?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  commercialRequirements?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RfpDocumentInputDto)
  documents?: RfpDocumentInputDto[];

  @IsOptional()
  @IsBoolean()
  isPublicVisible?: boolean;

  @IsOptional()
  @IsBoolean()
  approvalRequired?: boolean;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  currency?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetCapMinor?: number;

  @IsOptional()
  @IsString()
  questionDeadline?: string;

  @IsString()
  submissionDeadline!: string;

  @IsOptional()
  @IsString()
  evaluationStartDate?: string;

  @IsOptional()
  @IsString()
  expectedDecisionDate?: string;

  @IsOptional()
  @IsInt()
  @Min(7)
  @Max(365)
  validityDays?: number;
}

export class UpdateRfpDto {
  @IsOptional()
  @IsIn(['RFI', 'RFP', 'RFQ'])
  rfpType?: 'RFI' | 'RFP' | 'RFQ';

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(180)
  title?: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  businessObjective?: string;

  @IsOptional()
  @IsString()
  descriptionHtml?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopeItems?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibilityCriteria?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RfpCriterionInputDto)
  evaluationCriteria?: RfpCriterionInputDto[];

  @IsOptional()
  @IsObject()
  propertyRequirements?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  commercialRequirements?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RfpDocumentInputDto)
  documents?: RfpDocumentInputDto[];

  @IsOptional()
  @IsBoolean()
  isPublicVisible?: boolean;

  @IsOptional()
  @IsBoolean()
  approvalRequired?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetCapMinor?: number;

  @IsOptional()
  @IsString()
  questionDeadline?: string;

  @IsOptional()
  @IsString()
  submissionDeadline?: string;

  @IsOptional()
  @IsString()
  evaluationStartDate?: string;

  @IsOptional()
  @IsString()
  expectedDecisionDate?: string;
}

export class TransitionRfpStatusDto {
  @IsIn([
    'draft',
    'pending_approval',
    'approved',
    'published',
    'invitation_sent',
    'open',
    'under_evaluation',
    'evaluation',
    'shortlisted',
    'awarded',
    'rejected',
    'cancelled',
    'expired',
    'closed',
  ])
  targetStatus!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class PublishRfpDto {
  @IsBoolean()
  publish!: boolean;
}

export class InviteRfpVendorItemDto {
  @IsOptional()
  @IsString()
  partnerId?: string;

  @IsString()
  companyName!: string;

  @IsEmail()
  email!: string;
}

export class InviteRfpVendorsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InviteRfpVendorItemDto)
  invitations!: InviteRfpVendorItemDto[];
}

export class AskRfpQuestionDto {
  @IsString()
  @MinLength(2)
  askedByName!: string;

  @IsString()
  @MinLength(2)
  askedByCompany!: string;

  @IsEmail()
  askedByEmail!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(1500)
  question!: string;

  @IsOptional()
  @IsBoolean()
  isPublicToAll?: boolean;
}

export class AnswerRfpQuestionDto {
  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  answer!: string;

  @IsOptional()
  @IsBoolean()
  isPublicToAll?: boolean;
}

export class ProposalPropertyOptionInputDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  propertyListingId?: string;

  @IsOptional()
  @IsString()
  projectId?: string;

  @IsString()
  title!: string;

  @IsString()
  location!: string;

  @IsInt()
  @Min(0)
  areaSqFt!: number;

  @IsString()
  availabilityDate!: string;

  @IsInt()
  @Min(0)
  proposedPriceMinor!: number;

  @IsInt()
  @Min(0)
  proposedRentMinor!: number;

  @IsString()
  depositTerms!: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  commissionPct!: number;

  @IsString()
  leaseOrHandoverTerms!: string;
}

export class SubmitRfpProposalDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  companyName!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(32)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  licenseNumber?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  experienceYears?: number;

  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  companyProfile!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  executiveSummary!: string;

  @IsOptional()
  @IsString()
  technicalProposalNotes?: string;

  @IsOptional()
  @IsString()
  commercialProposalNotes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProposalPropertyOptionInputDto)
  proposedOptions?: ProposalPropertyOptionInputDto[];

  @IsInt()
  @Min(0)
  implementationBudgetMinor!: number;

  @IsInt()
  @Min(0)
  recurringCostMinor!: number;

  @IsInt()
  @Min(1)
  @Max(260)
  deliveryTimelineWeeks!: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  capabilities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentUrls?: string[];

  @IsOptional()
  @IsBoolean()
  asDraft?: boolean;

  @IsOptional()
  @IsString()
  changeNote?: string;
}

export class UpdateProposalStatusDto {
  @IsIn([
    'draft',
    'submitted',
    'received',
    'under_review',
    'clarification_required',
    'revised',
    'shortlisted',
    'rejected',
    'accepted',
    'withdrawn',
  ])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  reviewerNotes?: string;
}

export class EvaluateRfpProposalDto {
  @IsObject()
  criteriaScores!: Record<string, number>;

  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  comments!: string;

  @IsIn(['shortlist', 'hold', 'reject'])
  recommendation!: 'shortlist' | 'hold' | 'reject';

  @IsOptional()
  @IsIn([
    'submitted',
    'received',
    'under_review',
    'clarification_required',
    'shortlisted',
    'approved',
    'accepted',
    'rejected',
  ])
  nextStatus?: string;
}

export class CreateRfpContractDto {
  @IsString()
  proposalId!: string;

  @IsInt()
  @Min(0)
  contractValueMinor!: number;

  @IsInt()
  @Min(0)
  recurringAnnualMinor!: number;

  @IsString()
  startDate!: string;

  @IsString()
  endDate!: string;

  @IsOptional()
  @IsArray()
  milestones?: { title: string; dueDate: string; status: 'pending' | 'done' }[];
}

export class UpsertRfpTemplateDto {
  @IsString()
  @MinLength(3)
  name!: string;

  @IsIn(['RFI', 'RFP', 'RFQ'])
  rfpType!: 'RFI' | 'RFP' | 'RFQ';

  @IsString()
  category!: string;

  @IsObject()
  defaultSchema!: Record<string, unknown>;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RfpCriterionInputDto)
  defaultCriteria!: RfpCriterionInputDto[];

  @IsArray()
  @IsString({ each: true })
  requiredDocuments!: string[];

  @IsBoolean()
  approvalRequired!: boolean;

  @IsInt()
  @Min(7)
  defaultValidityDays!: number;
}

export class SubmitPropertyRequirementDto {
  @IsString()
  @MinLength(2)
  customerName!: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  phone!: string;

  @IsIn(['individual', 'corporate', 'developer', 'investor', 'owner', 'broker'])
  customerType!: 'individual' | 'corporate' | 'developer' | 'investor' | 'owner' | 'broker';

  @IsString()
  requirementType!: string;

  @IsString()
  propertyType!: string;

  @IsString()
  transactionType!: string;

  @IsString()
  preferredLocation!: string;

  @IsOptional()
  @IsInt()
  @Min(50)
  areaSqFt?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetMinor?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsString()
  @MinLength(10)
  details!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @IsBoolean()
  consentAccepted!: boolean;
}
