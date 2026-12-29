'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { PublicLocale, PublicPortalBundleDto } from '@propcrm/types';
import { Button } from '@propcrm/ui';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  MessageCircle,
  Phone,
  Scale,
  User,
  X,
} from 'lucide-react';
import { PortalProvider, usePortalContext } from '@/lib/portalContext';
import { PublicFooter } from './PublicFooter';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PortalShellProps {
  bundle: PublicPortalBundleDto;
  breadcrumbs?: BreadcrumbItem[];
  initialLocale?: PublicLocale;
  children: ReactNode;
}

const COOKIE_KEY = 'propcrm_cookie_prefs_v1';

const NAV_TRANSLATIONS: Record<PublicLocale, Record<string, string>> = {
  en: {
    Buy: 'Buy',
    Rent: 'Rent',
    'Off-Plan': 'Off-Plan',
    Commercial: 'Commercial',
    Investments: 'Investments',
    'RFP & Partners': 'RFP & Partners',
    Services: 'Services',
    'Corporate Services': 'Corporate Services',
    'Submit Requirement': 'Submit Requirement',
    Account: 'Account',
    Login: 'Login',
    'Dubai (UAE)': 'Dubai (UAE)',
    Home: 'Home',
  },
  ar: {
    Buy: 'شراء',
    Rent: 'إيجار',
    'Off-Plan': 'قيد الإنشاء',
    Commercial: 'تجاري',
    Investments: 'استثمارات',
    'RFP & Partners': 'المناقصات',
    Services: 'الخدمات',
    Account: 'الحساب',
    Login: 'دخول',
    'Dubai (UAE)': 'دبي (الإمارات)',
    Home: 'الرئيسية',
  },
  hi: {
    Buy: 'खरीदें',
    Rent: 'किराया',
    'Off-Plan': 'ऑफ-प्लान',
    Commercial: 'कमर्शियल',
    Investments: 'निवेश',
    'RFP & Partners': 'आरएफपी और पार्टनर',
    Services: 'सेवाएं',
    Account: 'खाता',
    Login: 'लॉगिन',
    'Dubai (UAE)': 'दुबई (UAE)',
    Home: 'होम',
  },
  bn: {
    Buy: 'কিনুন',
    Rent: 'ভাড়া',
    'Off-Plan': 'অফ-প্ল্যান',
    Commercial: 'বাণিজ্যিক',
    Investments: 'বিনিয়োগ',
    'RFP & Partners': 'আরএফপি ও পার্টনার',
    Services: 'সেবাসমূহ',
    Account: 'অ্যাকাউন্ট',
    Login: 'লগইন',
    'Dubai (UAE)': 'দুবাই (UAE)',
    Home: 'হোম',
  },
};

function GlobalHeaderAndBanner() {
  const { bundle, locale, setLocale, shortlistIds, compareIds, loggedIn } = usePortalContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const copy = bundle.localeCopy[locale] ?? bundle.localeCopy.en;
  const navT = NAV_TRANSLATIONS[locale] ?? NAV_TRANSLATIONS.en;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderLocaleButtons = (extraClass = '') => (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-0.5 ${extraClass}`}
    >
      {(
        [
          { code: 'en', label: 'EN' },
          { code: 'ar', label: 'عربي' },
          { code: 'hi', label: 'हि' },
          { code: 'bn', label: 'বাং' },
        ] as { code: PublicLocale; label: string }[]
      ).map((lang) => (
        <button
          key={lang.code}
          type="button"
          aria-pressed={locale === lang.code}
          onClick={() => setLocale(lang.code)}
          className={
            locale === lang.code
              ? 'h-6 rounded-[3px] bg-[var(--pc-primary)] px-2 text-[11px] font-medium text-[var(--pc-primary-fg)]'
              : 'h-6 rounded-[3px] px-2 text-[11px] font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
          }
        >
          {lang.label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* Top Utility Bar: Announcement on mobile; Announcement + Helpline + Language + Account on tablet/desktop */}
      <div className="border-b border-[var(--pc-border)] bg-[var(--pc-surface-muted)] px-4 py-1.5 text-xs text-[var(--pc-text)] sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <p className="min-w-0 truncate text-[11px] sm:text-xs">{bundle.announcement.text}</p>
            <Link
              href={bundle.announcement.href}
              className="shrink-0 whitespace-nowrap text-[11px] font-medium text-[var(--pc-primary)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] sm:text-xs"
            >
              {bundle.announcement.ctaLabel}
            </Link>
          </div>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            <a
              dir="ltr"
              href={`tel:${bundle.supportPhone.replace(/\s+/g, '')}`}
              className="whitespace-nowrap text-xs tabular-nums text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]"
            >
              {bundle.supportPhone}
            </a>
            <span className="h-3.5 w-px bg-[var(--pc-border)]" aria-hidden="true" />
            <a
              href={`https://wa.me/${bundle.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="whitespace-nowrap text-xs font-medium text-[var(--pc-success)] hover:underline"
            >
              {copy.whatsappCta}
            </a>
            <span className="h-3.5 w-px bg-[var(--pc-border)]" aria-hidden="true" />
            <Link
              href="/en-ae"
              className="whitespace-nowrap text-xs font-semibold text-[var(--pc-primary)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
            >
              {navT['Dubai (UAE)']}
            </Link>
            <span className="h-3.5 w-px bg-[var(--pc-border)]" aria-hidden="true" />
            {renderLocaleButtons()}
            <Link
              href={loggedIn ? '/account' : '/login'}
              className="inline-flex h-7 items-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
            >
              <User className="h-3 w-3" aria-hidden="true" />
              <span>{loggedIn ? navT.Account : navT.Login}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sticky Architectural Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--pc-border)] bg-[var(--pc-surface)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[68px] sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-[var(--pc-radius-input)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
          >
            <span
              aria-hidden="true"
              className="hidden h-8 w-8 items-center justify-center rounded-[4px] bg-[var(--pc-primary)] text-xs font-bold tracking-wider text-[var(--pc-primary-fg)] sm:inline-flex"
            >
              CN
            </span>
            <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-[var(--pc-text)] sm:text-[19px]">
              {bundle.siteName}
            </span>
          </Link>

          <nav aria-label="Primary website navigation" className="hidden items-center gap-4 lg:flex xl:gap-5">
            {bundle.headerMenus.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-[var(--pc-radius-input)] px-1 py-1.5 text-sm font-medium text-[var(--pc-text-secondary)] transition-colors hover:text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
              >
                {navT[item.label] ?? item.label}
              </Link>
            ))}

            <div className="relative">
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-[var(--pc-radius-input)] px-2 py-1.5 text-sm font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
              >
                <span>{navT.Services}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {moreOpen ? (
                <div
                  role="menu"
                  aria-label="More website sections"
                  className="absolute right-0 mt-2.5 grid w-80 grid-cols-2 gap-1 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-2.5 shadow-[var(--pc-shadow-overlay)]"
                >
                  {bundle.moreMenus.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      role="menuitem"
                      onClick={() => setMoreOpen(false)}
                      className="rounded-[4px] px-2.5 py-2 text-xs font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/compare"
              className="hidden h-9 items-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)] sm:inline-flex"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Compare properties, selected </span>
              <span className="tabular-nums">{compareIds.length}</span>
            </Link>

            <Link
              href="/shortlist"
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
            >
              <Heart className="h-3.5 w-3.5 text-[var(--pc-primary)]" aria-hidden="true" />
              <span className="sr-only">Saved shortlist, count </span>
              <span className="tabular-nums">{shortlistIds.length}</span>
            </Link>

            <Link
              href="/post-property"
              className="hidden h-9 shrink-0 whitespace-nowrap items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-3.5 text-xs font-medium text-[var(--pc-primary-fg)] transition-colors hover:bg-[var(--pc-primary-hover)] md:inline-flex"
            >
              {copy.postPropertyCta}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Full Navigation Drawer (< 1024px) */}
        {mobileOpen ? (
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto border-t border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-5 shadow-[var(--pc-shadow-overlay)] sm:px-6 lg:hidden">
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <Link
                  href="/post-property"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 flex h-10 items-center justify-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-xs font-medium text-[var(--pc-primary-fg)] sm:col-span-1"
                >
                  {copy.postPropertyCta}
                </Link>
                <Link
                  href={loggedIn ? '/account' : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 text-xs font-medium text-[var(--pc-text)]"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{loggedIn ? 'Customer Account' : 'Customer Login'}</span>
                </Link>
                <Link
                  href="/compare"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 text-xs font-medium text-[var(--pc-text)]"
                >
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Compare ({compareIds.length})</span>
                </Link>
                <Link
                  href="/en-ae"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 flex h-10 items-center justify-center rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 text-xs font-semibold text-[var(--pc-primary)] sm:col-span-3"
                >
                  Dubai (UAE) Portal
                </Link>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--pc-text-muted)]">
                  Explore Inventory
                </p>
                <nav aria-label="Mobile inventory navigation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {bundle.headerMenus.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 py-2.5 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--pc-text-muted)]">
                  Advisory, Tools &amp; Guides
                </p>
                <nav aria-label="Mobile services navigation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {bundle.moreMenus.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-[var(--pc-radius-input)] px-3 py-2 text-xs font-medium text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] hover:text-[var(--pc-text)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pc-border)] pt-4 md:hidden">
                <span className="text-xs text-[var(--pc-text-secondary)]">Language</span>
                {renderLocaleButtons()}
              </div>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}

function CookieAndFloatingChrome() {
  const { bundle, locale } = usePortalContext();
  const [bannerOpen, setBannerOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [deskOpen, setDeskOpen] = useState(false);
  const copy = bundle.localeCopy[locale] ?? bundle.localeCopy.en;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_KEY);
      if (!saved) {
        setBannerOpen(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const saveCookiePrefs = (analytics: boolean) => {
    try {
      window.localStorage.setItem(
        COOKIE_KEY,
        JSON.stringify({ essential: true, analytics, savedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore
    }
    setBannerOpen(false);
    setPrefsOpen(false);
  };

  return (
    <>
      <div className="fixed bottom-5 right-5 z-30 hidden flex-col items-end gap-2 md:flex">
        {deskOpen ? (
          <div className="flex flex-col gap-1.5 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-2 shadow-[var(--pc-shadow-overlay)]">
            <a
              href={`https://wa.me/${bundle.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-[4px] px-3 text-xs font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]"
            >
              <MessageCircle className="h-4 w-4 text-[var(--pc-success)]" aria-hidden="true" />
              <span>{copy.whatsappCta}</span>
            </a>
            <Link
              href="/book-site-visit"
              onClick={() => setDeskOpen(false)}
              className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-[var(--pc-primary)] px-3 text-xs font-medium text-[var(--pc-primary-fg)] hover:bg-[var(--pc-primary-hover)]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.callAdvisorCta}</span>
            </Link>
          </div>
        ) : null}
        <button
          type="button"
          aria-expanded={deskOpen}
          aria-label="Contact advisory desk"
          onClick={() => setDeskOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--pc-primary)] text-[var(--pc-primary-fg)] shadow-[var(--pc-shadow-overlay)] transition-colors hover:bg-[var(--pc-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] cursor-pointer"
        >
          {deskOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile sticky enquiry bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-2.5 md:hidden">
        <Link
          href="/book-site-visit"
          className="flex h-9 flex-1 items-center justify-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] text-xs font-medium text-[var(--pc-primary-fg)]"
        >
          Book Site Visit
        </Link>
        <a
          href={`tel:${bundle.supportPhone.replace(/\s+/g, '')}`}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] text-xs font-medium text-[var(--pc-text)]"
        >
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.callAdvisorCta}</span>
        </a>
      </div>

      {bannerOpen ? (
        <aside
          aria-label="Cookie preferences notice"
          className="fixed bottom-14 left-4 right-4 z-40 mx-auto max-w-md rounded-[4px] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] p-4 shadow-[var(--pc-shadow-overlay)] md:bottom-5 md:left-6 md:right-auto lg:max-w-xl"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="text-xs leading-relaxed text-[var(--pc-text-secondary)]">
              <strong className="text-[var(--pc-text)]">Privacy &amp; Cookies:</strong> Essential
              storage keeps your shortlist and enquiry drafts intact. Manage optional analytics in{' '}
              <Link href="/cookie-policy" className="text-[var(--pc-primary)] underline">
                Cookie Policy
              </Link>
              .
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPrefsOpen((v) => !v)}>
                Preferences
              </Button>
              <Button size="sm" variant="outline" onClick={() => saveCookiePrefs(false)}>
                Essential Only
              </Button>
              <Button size="sm" onClick={() => saveCookiePrefs(true)}>
                Accept All
              </Button>
            </div>
          </div>
          {prefsOpen ? (
            <div className="mt-3 flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-xs">
              <label className="flex items-center gap-2 text-[var(--pc-text)]">
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--pc-primary)]"
                />
                <span>Allow aggregated market insights telemetry</span>
              </label>
              <Button size="sm" onClick={() => saveCookiePrefs(analyticsEnabled)}>
                Save Preferences
              </Button>
            </div>
          ) : null}
        </aside>
      ) : null}
    </>
  );
}

function RtlAwareShellBody({
  bundle,
  breadcrumbs,
  children,
}: {
  bundle: PublicPortalBundleDto;
  breadcrumbs?: BreadcrumbItem[];
  children: ReactNode;
}) {
  const { locale } = usePortalContext();
  const isRtl = locale === 'ar';
  const navT = NAV_TRANSLATIONS[locale] ?? NAV_TRANSLATIONS.en;
  return (
    <div className="flex min-h-screen flex-col pb-14 md:pb-0">
      {/* Keep header & utility layout stable left-to-right so branding, menus, and phone digits never invert on language switch */}
      <div dir="ltr">
        <GlobalHeaderAndBanner />
      </div>

      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav
          dir={isRtl ? 'rtl' : 'ltr'}
          aria-label="Breadcrumb"
          className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)]/70"
        >
          <ol className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-4 py-2.5 text-xs text-[var(--pc-text-secondary)] sm:px-6 lg:px-8">
            <li>
              <Link href="/" className="hover:text-[var(--pc-primary)]">
                {navT.Home}
              </Link>
            </li>
            {breadcrumbs.map((crumb) => (
              <li key={crumb.label} className="flex items-center gap-1.5">
                <ChevronRight className="h-3 w-3 text-[var(--pc-text-muted)]" aria-hidden="true" />
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-[var(--pc-primary)]">
                    {navT[crumb.label] ?? crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-[var(--pc-text)]">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <main dir={isRtl ? 'rtl' : 'ltr'} className="flex-1">{children}</main>

      <PublicFooter
        siteName={bundle.siteName}
        tagline={bundle.tagline}
        columns={bundle.footerColumns}
        legalNotice={bundle.legalNotice}
      />

      <CookieAndFloatingChrome />
    </div>
  );
}

export function PortalShell({ bundle, breadcrumbs, initialLocale = 'en', children }: PortalShellProps) {
  return (
    <PortalProvider bundle={bundle} initialLocale={initialLocale}>
      <RtlAwareShellBody bundle={bundle} breadcrumbs={breadcrumbs}>
        {children}
      </RtlAwareShellBody>
    </PortalProvider>
  );
}
