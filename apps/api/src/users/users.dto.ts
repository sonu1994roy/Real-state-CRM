import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Ananya Chatterjee' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'ananya@apexhorizon.in' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '+91 98300 10002' })
  @IsString()
  @MinLength(8)
  phone!: string;

  @ApiProperty({ example: 'Sales Manager' })
  @IsString()
  role!: string;

  @ApiPropertyOptional({ example: 'South Luxury' })
  @IsOptional()
  @IsString()
  team?: string;

  @ApiPropertyOptional({ enum: ['own', 'team', 'project', 'business_unit', 'tenant'] })
  @IsOptional()
  @IsIn(['own', 'team', 'project', 'business_unit', 'tenant'])
  dataScope?: 'own' | 'team' | 'project' | 'business_unit' | 'tenant';

  @ApiPropertyOptional({ example: 'TempPass#2026' })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  team?: string;

  @ApiPropertyOptional({ enum: ['own', 'team', 'project', 'business_unit', 'tenant'] })
  @IsOptional()
  @IsIn(['own', 'team', 'project', 'business_unit', 'tenant'])
  dataScope?: 'own' | 'team' | 'project' | 'business_unit' | 'tenant';

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class BlockUserDto {
  @ApiProperty({ example: 'Policy breach / employee offboarding' })
  @IsString()
  @MinLength(3)
  reason!: string;
}

export class SaveRoleDto {
  @ApiProperty({ example: 'Finance Reviewer' })
  @IsString()
  @MinLength(2)
  roleName!: string;

  @ApiProperty({ example: 'Tenant' })
  @IsString()
  dataScope!: string;

  @ApiProperty()
  @IsString()
  leads!: string;

  @ApiProperty()
  @IsString()
  inventory!: string;

  @ApiProperty()
  @IsString()
  bookings!: string;

  @ApiProperty()
  @IsString()
  website!: string;

  @ApiProperty()
  @IsString()
  auditExport!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  originalRoleName?: string;
}
