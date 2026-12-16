import { describe, expect, it } from 'vitest';
import { webTokens } from '@propcrm/ui';

describe('@propcrm/web portal shell', () => {
  it('uses Quiet Architectural Luxury light-only Public Website tokens', () => {
    expect(webTokens.light.primary).toBe('#9A3412');
    expect(webTokens.light.bg).toBe('#F7F5F0');
    expect(webTokens.radius.webCard).toBe('4px');
  });
});
