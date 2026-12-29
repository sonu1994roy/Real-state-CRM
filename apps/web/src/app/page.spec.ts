import { describe, expect, it } from 'vitest';
import { webTokens } from '@propcrm/ui';

describe('@propcrm/web portal shell', () => {
  it('uses Enterprise Dubai light-only Public Website tokens', () => {
    expect(webTokens.light.primary).toBe('#0B4F6C');
    expect(webTokens.light.bg).toBe('#F8FAFC');
    expect(webTokens.radius.webCard).toBe('4px');
  });
});
