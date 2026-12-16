import { describe, expect, it } from 'vitest';
import type { TenantModuleKey } from './index';

describe('@propcrm/types', () => {
  it('defines all Part 3 TenantModuleKeys', () => {
    const keys: TenantModuleKey[] = [
      'module.builder',
      'module.brokerage',
      'module.rental',
      'module.commercial',
      'module.partners',
      'module.website',
      'module.postsales',
    ];
    expect(keys).toHaveLength(7);
  });
});
