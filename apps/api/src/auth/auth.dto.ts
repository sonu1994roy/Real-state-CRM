import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@apexhorizon.in' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'PropCrm@2026' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional({ example: 'ten_builder_01' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @IsString()
  totpCode?: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Aarav Chatterjee' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'aarav@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '+91 98301 22445' })
  @IsString()
  @MinLength(8)
  phone!: string;

  @ApiProperty({ example: 'SecurePass#2026' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiPropertyOptional({ example: 'Mumbai' })
  @IsOptional()
  @IsString()
  city?: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class SendOtpDto {
  @ApiProperty({ example: '+91 98201 77112' })
  @IsString()
  @MinLength(8)
  phone!: string;

  @ApiPropertyOptional({ example: 'owner_submission' })
  @IsOptional()
  @IsString()
  purpose?: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '+91 98201 77112' })
  @IsString()
  @MinLength(8)
  phone!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @MinLength(4)
  code!: string;

  @ApiPropertyOptional({ example: 'owner_submission' })
  @IsOptional()
  @IsString()
  purpose?: string;
}
