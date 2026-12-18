import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtRbacGuard, type AuthenticatedActor } from '../common/guards/rbac.guard';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  SendOtpDto,
  VerifyOtpDto,
} from './auth.dto';
import { AuthService } from './auth.service';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Authenticate employee, partner, or customer account' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('register')
  @ApiOperation({ summary: 'Register customer portal account and link Customer 360 contact' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and issue fresh JWT access token' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Revoke active refresh token session' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @UseGuards(JwtRbacGuard)
  @ApiBearerAuth()
  @Post('logout-all')
  @ApiOperation({ summary: 'Revoke all active refresh sessions for signed-in user' })
  logoutAll(@Req() req: { actor: AuthenticatedActor }) {
    return this.auth.logoutAll(req.actor.userId);
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Non-enumerating password reset request' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Complete password reset using expiring token' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @UseGuards(JwtRbacGuard)
  @ApiBearerAuth()
  @Post('change-password')
  @ApiOperation({ summary: 'Change password for authenticated session' })
  changePassword(
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.auth.changePassword(req.actor.userId, dto);
  }

  @Post('otp/send')
  @ApiOperation({ summary: 'Send mobile OTP verification code' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.auth.sendOtp(dto.phone, dto.purpose);
  }

  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify mobile OTP code' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto.phone, dto.code, dto.purpose);
  }

  @UseGuards(JwtRbacGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Current authenticated session context, RBAC scope, and module flags' })
  me(@Req() req: { actor: AuthenticatedActor }) {
    return req.actor;
  }
}
