'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PublicLocale, PublicPortalBundleDto } from '@propcrm/types';
import { publicApiClient } from './publicApi';

interface PortalContextValue {
  bundle: PublicPortalBundleDto;
  locale: PublicLocale;
  setLocale: (loc: PublicLocale) => void;
  shortlistIds: string[];
  toggleShortlist: (id: string) => void;
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  loggedIn: boolean;
  setLoggedIn: (v: boolean) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const LOCALE_KEY = 'propcrm_web_locale_v1';
const COMPARE_KEY = 'propcrm_web_compare_v1';

export function PortalProvider({
  bundle,
  initialLocale = 'en',
  children,
}: {
  bundle: PublicPortalBundleDto;
  initialLocale?: PublicLocale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<PublicLocale>(initialLocale);
  const [shortlistIds, setShortlistIds] = useState<string[]>(['PUB-01', 'PUB-02']);
  const [compareIds, setCompareIds] = useState<string[]>(['PUB-01', 'PUB-02']);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_KEY) as PublicLocale | null;
      if (
        savedLocale === 'en' ||
        savedLocale === 'ar' ||
        savedLocale === 'hi' ||
        savedLocale === 'bn'
      ) {
        setLocaleState(savedLocale);
      }
      const savedCompare = window.localStorage.getItem(COMPARE_KEY);
      if (savedCompare) {
        const parsed = JSON.parse(savedCompare);
        if (Array.isArray(parsed)) setCompareIds(parsed.slice(0, 3));
      }
    } catch {
      // ignore storage failure
    }
    void publicApiClient.getCustomerAccount().then((acc) => {
      setShortlistIds(acc.shortlistedIds);
      setLoggedIn(acc.session.loggedIn);
    });
  }, []);

  const setLocale = useCallback((loc: PublicLocale) => {
    setLocaleState(loc);
    try {
      window.localStorage.setItem(LOCALE_KEY, loc);
    } catch {
      // ignore
    }
  }, []);

  const toggleShortlist = useCallback((id: string) => {
    void publicApiClient.toggleCustomerShortlist(id).then((next) => {
      setShortlistIds(next);
    });
  }, []);

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id].slice(-3);
      try {
        window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify([]));
    } catch {
      // ignore
    }
  }, []);

  return (
    <PortalContext.Provider
      value={{
        bundle,
        locale,
        setLocale,
        shortlistIds,
        toggleShortlist,
        compareIds,
        toggleCompare,
        clearCompare,
        loggedIn,
        setLoggedIn,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortalContext(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortalContext must be used inside PortalProvider');
  }
  return ctx;
}
