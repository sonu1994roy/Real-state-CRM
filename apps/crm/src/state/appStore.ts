import { create } from 'zustand';
import type { DashboardPersona, TenantModuleKey } from '@propcrm/types';
import { createApiClient, DEMO_TENANTS, type DemoTenantKey } from '@propcrm/api-client';

interface AppState {
  theme: 'light' | 'dark';
  demoTenant: DemoTenantKey;
  demoPersona: DashboardPersona;
  moduleOverrides: Partial<Record<TenantModuleKey, boolean>>;
  toggleTheme: () => void;
  setDemoTenant: (tenant: DemoTenantKey) => void;
  setDemoPersona: (persona: DashboardPersona) => void;
  setModuleOverride: (key: TenantModuleKey, enabled: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  theme: 'light',
  demoTenant: 'builder',
  demoPersona: 'manager',
  moduleOverrides: {},
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'light' ? 'dark' : 'light';
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', next);
      }
      return { theme: next };
    }),
  setDemoTenant: (demoTenant) => set({ demoTenant, moduleOverrides: {} }),
  setDemoPersona: (demoPersona) => set({ demoPersona }),
  setModuleOverride: (key, enabled) =>
    set((state) => ({
      moduleOverrides: { ...state.moduleOverrides, [key]: enabled },
    })),
}));

export function resolveTenantModules(
  tenantKey: DemoTenantKey,
  overrides: Partial<Record<TenantModuleKey, boolean>>,
): Record<string, boolean> {
  return {
    ...DEMO_TENANTS[tenantKey].modules,
    ...overrides,
  };
}

export const apiClient = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1',
  useMock: (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false',
});
