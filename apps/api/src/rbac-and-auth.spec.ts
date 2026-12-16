import 'reflect-metadata';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import {
  JwtRbacGuard,
  buildLeadScopeWhere,
  evaluateRbacAndModules,
  type AuthenticatedActor,
} from './common/guards/rbac.guard';

const baseActor: AuthenticatedActor = {
  userId: 'usr_agent_01',
  tenantId: 'ten_builder_01',
  email: 'rohan@apexhorizon.in',
  name: 'Rohan Kulkarni',
  persona: 'agent',
  dataScope: 'own',
  teamName: 'South Luxury',
  permissions: ['leads:read', 'leads:write', 'contacts:read'],
  modules: {
    'module.builder': false,
    'module.brokerage': true,
    'module.rental': true,
  },
};

describe('RBAC, Module Flags & Data Scope Engine', () => {
  it('denies access when required resource:action permission is missing', () => {
    const result = evaluateRbacAndModules(baseActor, ['payments:write'], []);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('payments:write');
  });

  it('denies access (module 403) when tenant feature flag is disabled', () => {
    const result = evaluateRbacAndModules(baseActor, ['leads:read'], ['module.builder']);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('module.builder');
  });

  it('allows access when ANY required module in the set is enabled and permission matches', () => {
    const result = evaluateRbacAndModules(baseActor, ['leads:read'], [
      'module.builder',
      'module.brokerage',
    ]);
    expect(result.allowed).toBe(true);
  });

  it('restricts own-scope agent lead query to ownerId/ownerName within tenant', () => {
    const where = buildLeadScopeWhere(baseActor);
    expect(where.tenantId).toBe('ten_builder_01');
    expect(where.deletedAt).toBeNull();
    expect(where.OR).toEqual([{ ownerId: 'usr_agent_01' }, { ownerName: 'Rohan Kulkarni' }]);
  });

  it('grants tenant-wide query scope for tenant/business_unit roles', () => {
    const adminWhere = buildLeadScopeWhere({ ...baseActor, dataScope: 'tenant' });
    expect(adminWhere).toEqual({ tenantId: 'ten_builder_01', deletedAt: null });
  });

  it('JwtRbacGuard throws 401 when bearer header missing and 403 on disabled module', async () => {
    const jwt = new JwtService({ secret: process.env.JWT_ACCESS_SECRET || 'propcrm-dev-access-secret' });
    const reflector = new Reflector();
    const guard = new JwtRbacGuard(jwt, reflector);

    const makeCtx = (headers: Record<string, string>, handlerPerms: string[], handlerMods: string[]) => {
      const handler = () => undefined;
      Reflect.defineMetadata('propcrm:permissions', handlerPerms, handler);
      Reflect.defineMetadata('propcrm:modules_any', handlerMods, handler);
      const req: Record<string, unknown> = { headers };
      return {
        req,
        ctx: {
          getHandler: () => handler,
          getClass: () => class Dummy {},
          switchToHttp: () => ({ getRequest: () => req }),
        } as never,
      };
    };

    const unauth = makeCtx({}, ['leads:read'], []);
    await expect(guard.canActivate(unauth.ctx)).rejects.toThrow(UnauthorizedException);

    const token = await jwt.signAsync(baseActor);
    const modDenied = makeCtx({ authorization: `Bearer ${token}` }, ['leads:read'], ['module.builder']);
    await expect(guard.canActivate(modDenied.ctx)).rejects.toThrow(ForbiddenException);

    const allowed = makeCtx({ authorization: `Bearer ${token}` }, ['leads:read'], ['module.brokerage']);
    await expect(guard.canActivate(allowed.ctx)).resolves.toBe(true);
  });
});
