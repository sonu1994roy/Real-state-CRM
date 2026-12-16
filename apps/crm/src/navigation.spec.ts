import { describe, expect, it } from 'vitest';
import { filterNavigationGroups } from '@propcrm/ui';
import { DEMO_TENANTS, DEMO_USERS } from '@propcrm/api-client';
import { CRM_NAV_GROUPS } from './navigation';

describe('Section 34 CRM Navigation & RBAC/Module filtering', () => {
  it('shows Builder menus for Builder Admin and hides Brokerage-only menus', () => {
    const groups = filterNavigationGroups(
      CRM_NAV_GROUPS,
      DEMO_TENANTS.builder.modules,
      DEMO_USERS.admin.permissions,
    );
    const allIds = groups.flatMap((g) => g.items.map((i) => i.id));
    expect(allIds).toContain('projects');
    expect(allIds).toContain('inventory');
    expect(allIds).not.toContain('mandates');
    expect(allIds).not.toContain('owners');
  });

  it('shows Brokerage menus for Brokerage Manager and hides Builder-only menus', () => {
    const groups = filterNavigationGroups(
      CRM_NAV_GROUPS,
      DEMO_TENANTS.brokerage.modules,
      DEMO_USERS.manager.permissions,
    );
    const allIds = groups.flatMap((g) => g.items.map((i) => i.id));
    expect(allIds).toContain('mandates');
    expect(allIds).toContain('owners');
    expect(allIds).not.toContain('projects');
    expect(allIds).not.toContain('inventory');
  });

  it('restricts Partner persona to own partner menus only', () => {
    const groups = filterNavigationGroups(
      CRM_NAV_GROUPS,
      DEMO_TENANTS.builder.modules,
      DEMO_USERS.partner.permissions,
    );
    const allIds = groups.flatMap((g) => g.items.map((i) => i.id));
    expect(allIds).toContain('partner-leads');
    expect(allIds).toContain('commissions');
    expect(allIds).not.toContain('adm-users');
    expect(allIds).not.toContain('leads');
  });

  it('includes Customer 360, Owner Submissions, Calls, and module-gated Rentals navigation', () => {
    const enabled = filterNavigationGroups(
      CRM_NAV_GROUPS,
      { ...DEMO_TENANTS.builder.modules, 'module.rental': true },
      DEMO_USERS.admin.permissions,
    ).flatMap((g) => g.items.map((i) => i.id));
    expect(enabled).toContain('customers');
    expect(enabled).toContain('submissions');
    expect(enabled).toContain('calls');
    expect(enabled).toContain('rental-dashboard');
    expect(enabled).toContain('rental-leases');
    expect(enabled).toContain('rental-invoices');

    const rentalDisabled = filterNavigationGroups(
      CRM_NAV_GROUPS,
      { ...DEMO_TENANTS.builder.modules, 'module.rental': false },
      DEMO_USERS.admin.permissions,
    ).flatMap((g) => g.items.map((i) => i.id));
    expect(rentalDisabled).not.toContain('rental-dashboard');
    expect(rentalDisabled).not.toContain('rental-leases');
  });
});
