'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Bell, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, X } from 'lucide-react';
import { Sidebar, type NavGroupConfig } from './Sidebar';

export interface AppShellProps {
  groups: NavGroupConfig[];
  activePath: string;
  onNavigate: (path: string) => void;
  brandTitle?: string;
  brandSubtitle?: string;
  sidebarFooter?: ReactNode;
  topbarControls?: ReactNode;
  onOpenCommandPalette?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  userLabel?: string;
  userRoleLabel?: string;
  notificationCount?: number;
  onOpenNotifications?: () => void;
  userActionsSlot?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  groups,
  activePath,
  onNavigate,
  brandTitle,
  brandSubtitle,
  sidebarFooter,
  topbarControls,
  onOpenCommandPalette,
  theme = 'light',
  onToggleTheme,
  userLabel,
  userRoleLabel,
  notificationCount = 0,
  onOpenNotifications,
  userActionsSlot,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [activePath]);

  useEffect(() => {
    if (!onOpenCommandPalette) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenCommandPalette();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenCommandPalette]);

  return (
    <div className="flex min-h-screen max-w-full overflow-x-clip bg-[var(--pc-bg)] text-[var(--pc-text)]" data-surface="crm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded bg-[var(--pc-primary)] focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <Sidebar
            groups={groups}
            activePath={activePath}
            onNavigate={onNavigate}
            brandTitle={brandTitle}
            brandSubtitle={brandSubtitle}
            footerSlot={sidebarFooter}
            collapsed={collapsed}
          />
        </div>
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">
            <Sidebar
              groups={groups}
              activePath={activePath}
              onNavigate={onNavigate}
              brandTitle={brandTitle}
              brandSubtitle={brandSubtitle}
              footerSlot={sidebarFooter}
            />
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="relative z-10 m-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--pc-surface)] text-[var(--pc-text)] shadow cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-[var(--pc-border)] bg-[var(--pc-surface)]/95 px-4 backdrop-blur sm:h-14 sm:flex-nowrap sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsed((c) => !c)}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] lg:inline-flex cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-2.5 text-[12px] leading-4 text-[var(--pc-text-muted)] hover:border-[var(--pc-primary)] cursor-pointer sm:px-3"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only md:not-sr-only">Search</span>
                <span className="hidden lg:inline" aria-hidden="true">
                  leads, properties, pages...
                </span>
                <kbd
                  aria-hidden="true"
                  className="hidden rounded border border-[var(--pc-border)] px-1 py-0.5 text-[10px] xl:inline"
                >
                  Ctrl+K
                </kbd>
              </button>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:gap-2">
            {topbarControls}

            {onToggleTheme ? (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Notifications ({notificationCount} unread)</span>
              {notificationCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--pc-danger)] px-1 text-[10px] font-bold text-white"
                >
                  {notificationCount}
                </span>
              ) : null}
            </button>

            {userLabel ? (
              <div className="hidden shrink-0 items-center gap-2.5 border-l border-[var(--pc-border)] pl-3 sm:flex">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--pc-primary-soft)] text-[11px] font-semibold text-[var(--pc-primary-soft-fg)]">
                  {userLabel.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[12px] leading-4 font-semibold text-[var(--pc-text)]">
                    {userLabel}
                  </p>
                  {userRoleLabel ? (
                    <p className="whitespace-nowrap text-[11px] leading-4 text-[var(--pc-text-muted)]">
                      {userRoleLabel}
                    </p>
                  ) : null}
                </div>
                {userActionsSlot}
              </div>
            ) : null}
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
