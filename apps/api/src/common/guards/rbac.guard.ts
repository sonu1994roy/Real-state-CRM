import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';

export const PERMISSIONS_KEY = 'propcrm:permissions';
export const MODULES_ANY_KEY = 'propcrm:modules_any';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireModulesAny = (...modules: string[]) =>
  SetMetadata(MODULES_ANY_KEY, modules);

export interface AuthenticatedActor {
  userId: string;
  tenantId: string;
  email: string;
  name: string;
  persona: string;
  dataScope: 'own' | 'team' | 'project' | 'business_unit' | 'tenant';
  teamName: string;
  permissions: string[];
  modules: Record<string, boolean>;
}

/**
 * Pure helper computing whether an actor holds all required resource:action permissions
 * and whether at least one required tenant module feature flag is enabled.
 */
export function evaluateRbacAndModules(
  actor: Pick<AuthenticatedActor, 'permissions' | 'modules'>,
  requiredPermissions: string[],
  requiredModulesAny: string[],
): { allowed: boolean; reason?: string } {
  if (requiredModulesAny.length > 0) {
    const hasModule = requiredModulesAny.some((m) => Boolean(actor.modules[m]));
    if (!hasModule) {
      return {
        allowed: false,
        reason: `Required tenant module disabled (${requiredModulesAny.join(' | ')})`,
      };
    }
  }

  if (requiredPermissions.length > 0) {
    const perms = new Set(actor.permissions);
    if (!perms.has('*:*')) {
      for (const req of requiredPermissions) {
        const [res] = req.split(':');
        if (!perms.has(req) && !perms.has(`${res}:*`)) {
          return {
            allowed: false,
            reason: `Missing permission ${req}`,
          };
        }
      }
    }
  }

  return { allowed: true };
}

/**
 * Computes tenant-isolated & data-scope-filtered Prisma WHERE predicates so
 * Own/Team agents cannot read or mutate records outside their assigned scope.
 */
export function buildLeadScopeWhere(actor: AuthenticatedActor): Record<string, unknown> {
  const base: Record<string, unknown> = {
    tenantId: actor.tenantId,
    deletedAt: null,
  };
  if (actor.dataScope === 'tenant' || actor.dataScope === 'business_unit') {
    return base;
  }
  if (actor.dataScope === 'team') {
    return {
      ...base,
      OR: [{ ownerId: actor.userId }, { ownerName: actor.name }],
    };
  }
  // 'own' | 'project'
  return {
    ...base,
    OR: [{ ownerId: actor.userId }, { ownerName: actor.name }],
  };
}

@Injectable()
export class JwtRbacGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      actor?: AuthenticatedActor;
    }>();

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer access token is required');
    }

    const token = authHeader.slice(7).trim();
    let payload: AuthenticatedActor;
    try {
      payload = await this.jwtService.verifyAsync<AuthenticatedActor>(token, {
        secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (this.prisma && payload.userId) {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          active: true,
          blockedAt: true,
          blockedReason: true,
          deletedAt: true,
          permissions: true,
          dataScope: true,
          persona: true,
          tenant: { select: { modulesJson: true } },
        },
      });
      if (!dbUser || dbUser.deletedAt) {
        throw new UnauthorizedException('Account no longer active');
      }
      if (!dbUser.active || dbUser.blockedAt) {
        throw new HttpException(
          {
            code: 'ACCOUNT_BLOCKED',
            message: dbUser.blockedReason
              ? `Account blocked: ${dbUser.blockedReason}`
              : 'Your account has been blocked by an administrator.',
          },
          HttpStatus.LOCKED,
        );
      }
      payload = {
        ...payload,
        permissions: dbUser.permissions,
        dataScope: dbUser.dataScope as AuthenticatedActor['dataScope'],
        persona: dbUser.persona,
        modules: (dbUser.tenant?.modulesJson ?? payload.modules) as Record<string, boolean>,
      };
    }

    req.actor = payload;

    const reqPerms =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    const reqModules =
      this.reflector.getAllAndOverride<string[]>(MODULES_ANY_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    const check = evaluateRbacAndModules(payload, reqPerms, reqModules);
    if (!check.allowed) {
      throw new ForbiddenException(check.reason ?? 'Forbidden');
    }

    return true;
  }
}
