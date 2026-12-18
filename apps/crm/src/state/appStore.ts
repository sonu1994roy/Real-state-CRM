import { create } from 'zustand';
import type { DashboardPersona, DataScope, TenantModuleKey } from '@propcrm/types';
import { createApiClient, DEMO_TENANTS, type DemoTenantKey } from '@propcrm/api-client';

export interface CrmAuthUser {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  persona: DashboardPersona;
  dataScope: DataScope;
  teamName?: string;
  permissions?: string[];
}

interface StoredSession {
  accessToken: string | null;
  refreshToken: string | null;
  authUser: CrmAuthUser | null;
  isAuthenticated: boolean;
}

const SESSION_KEY = 'propcrm_crm_session_v1';
const USE_MOCK_MODE = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

function readInitialSession(): StoredSession {
  if (typeof window === 'undefined') {
    return {
      accessToken: null,
      refreshToken: null,
      authUser: null,
      isAuthenticated: USE_MOCK_MODE,
    };
  }
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSession>;
      if (parsed && typeof parsed.isAuthenticated === 'boolean') {
        return {
          accessToken: parsed.accessToken ?? null,
          refreshToken: parsed.refreshToken ?? null,
          authUser: parsed.authUser ?? null,
          isAuthenticated: parsed.isAuthenticated,
        };
      }
    }
  } catch {
    // Ignore storage read failures
  }
  return {
    accessToken: null,
    refreshToken: null,
    authUser: null,
    isAuthenticated: USE_MOCK_MODE,
  };
}

function persistSession(next: StoredSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write failures
  }
}

const initialSession = readInitialSession();

interface AppState {
  theme: 'light' | 'dark';
  demoTenant: DemoTenantKey;
  demoPersona: DashboardPersona;
  moduleOverrides: Partial<Record<TenantModuleKey, boolean>>;
  isMockMode: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  authUser: CrmAuthUser | null;
  blockedNotice: string | null;
  toggleTheme: () => void;
  setDemoTenant: (tenant: DemoTenantKey) => void;
  setDemoPersona: (persona: DashboardPersona) => void;
  setModuleOverride: (key: TenantModuleKey, enabled: boolean) => void;
  setAuthSession: (payload: {
    accessToken: string;
    refreshToken: string;
    user: CrmAuthUser;
  }) => void;
  updateTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
  signOut: (blockedNotice?: string | null) => void;
  clearBlockedNotice: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: 'light',
  demoTenant: 'builder',
  demoPersona: initialSession.authUser?.persona ?? 'manager',
  moduleOverrides: {},
  isMockMode: USE_MOCK_MODE,
  isAuthenticated: initialSession.isAuthenticated,
  accessToken: initialSession.accessToken,
  refreshToken: initialSession.refreshToken,
  authUser: initialSession.authUser,
  blockedNotice: null,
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
  setAuthSession: ({ accessToken, refreshToken, user }) => {
    const next: StoredSession = {
      accessToken,
      refreshToken,
      authUser: user,
      isAuthenticated: true,
    };
    persistSession(next);
    set({
      ...next,
      demoPersona: user.persona,
      blockedNotice: null,
    });
  },
  updateTokens: ({ accessToken, refreshToken }) => {
    const cur = get();
    const next: StoredSession = {
      accessToken,
      refreshToken,
      authUser: cur.authUser,
      isAuthenticated: cur.isAuthenticated,
    };
    persistSession(next);
    set({ accessToken, refreshToken });
  },
  signOut: (blockedNotice = null) => {
    const next: StoredSession = {
      accessToken: null,
      refreshToken: null,
      authUser: null,
      isAuthenticated: false,
    };
    persistSession(next);
    set({
      ...next,
      blockedNotice,
    });
  },
  clearBlockedNotice: () => set({ blockedNotice: null }),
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
  useMock: USE_MOCK_MODE,
  getToken: () => useAppStore.getState().accessToken,
  getRefreshToken: () => useAppStore.getState().refreshToken,
  onTokensUpdated: (tokens) => useAppStore.getState().updateTokens(tokens),
  onAuthFailure: (reason) => {
    if (reason.status === 423 || reason.code === 'ACCOUNT_BLOCKED') {
      useAppStore.getState().signOut(reason.message);
    } else if (reason.status === 401 && !USE_MOCK_MODE) {
      useAppStore.getState().signOut('Your session expired. Please sign in again.');
    }
  },
});
