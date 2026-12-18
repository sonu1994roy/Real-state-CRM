import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { PlatformController } from './platform.controller';
import { DashboardPersona } from './common/dto/platform.dto';

describe('PlatformController', () => {
  const controller = new PlatformController();

  it('returns health ok', () => {
    const res = controller.getHealth();
    expect(res.status).toBe('ok');
    expect(res.service).toBe('propcrm-api');
  });

  it('returns tenant modules and RBAC context', async () => {
    const ctx = await controller.getSessionContext();
    expect(ctx.tenant.currency).toBe('INR');
    expect(ctx.tenant.modules['module.builder']).toBe(true);
    expect(ctx.user.permissions).toContain('leads:read');
  });

  it('returns public site DTO without private fields', () => {
    const pub = controller.getPublicSiteStatus();
    expect(Object.keys(pub)).toEqual(['siteName', 'status', 'websiteEnabled']);
  });

  it('returns dashboard summary for requested persona', () => {
    const summary = controller.getDashboardSummary(DashboardPersona.AGENT);
    expect(summary.persona).toBe(DashboardPersona.AGENT);
    expect(summary.kpis.length).toBeGreaterThan(0);
  });
});
