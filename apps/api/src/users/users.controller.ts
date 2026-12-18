import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  JwtRbacGuard,
  RequirePermissions,
  type AuthenticatedActor,
} from '../common/guards/rbac.guard';
import { BlockUserDto, CreateUserDto, UpdateUserDto } from './users.dto';
import { UsersService } from './users.service';

@ApiTags('Users & Access Control')
@ApiBearerAuth()
@UseGuards(JwtRbacGuard)
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users')
  @RequirePermissions('users:read')
  @ApiOperation({ summary: 'List tenant employees with role, scope, and block status' })
  listUsers(
    @Req() req: { actor: AuthenticatedActor },
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.usersService.listUsers(req.actor.tenantId, { search, status });
  }

  @Post('users')
  @RequirePermissions('users:write')
  @ApiOperation({ summary: 'Create scoped employee user and send welcome invite email' })
  createUser(@Req() req: { actor: AuthenticatedActor }, @Body() dto: CreateUserDto) {
    return this.usersService.createUser(req.actor, dto);
  }

  @Patch('users/:id')
  @RequirePermissions('users:write')
  @ApiOperation({ summary: 'Update employee role, team, permissions, data scope, or active status' })
  updateUser(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateUser(req.actor, id, dto);
  }

  @Patch('users/:id/block')
  @RequirePermissions('users:write')
  @ApiOperation({ summary: 'Block user account immediately and revoke all active sessions' })
  blockUser(
    @Param('id') id: string,
    @Req() req: { actor: AuthenticatedActor },
    @Body() dto: BlockUserDto,
  ) {
    return this.usersService.blockUser(req.actor, id, dto);
  }

  @Patch('users/:id/unblock')
  @RequirePermissions('users:write')
  @ApiOperation({ summary: 'Unblock user account and clear brute-force lockouts' })
  unblockUser(@Param('id') id: string, @Req() req: { actor: AuthenticatedActor }) {
    return this.usersService.unblockUser(req.actor, id);
  }

  @Post('users/:id/reset-password')
  @RequirePermissions('users:write')
  @ApiOperation({ summary: 'Send expiring password reset link and revoke active user sessions' })
  resetPassword(@Param('id') id: string, @Req() req: { actor: AuthenticatedActor }) {
    return this.usersService.triggerPasswordReset(req.actor, id);
  }

  @Get('audit-logs')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'Read security, user-access, and lifecycle audit log' })
  listAuditLogs(@Req() req: { actor: AuthenticatedActor }) {
    return this.usersService.listAuditLogs(req.actor.tenantId);
  }
}
