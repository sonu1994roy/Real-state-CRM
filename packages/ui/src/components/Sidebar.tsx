import type { ReactNode } from 'react';
import type { TenantModuleKey } from '@propcrm/types';
import { cn, hasPermission } from '../utils';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  icon?: ReactNode;
  requiredPermission?: string;
  requiredModulesAny?: TenantModuleKey[];
  badge?: string;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  requiredModulesAny?: TenantModuleKey[];
  items: NavItemConfig[];
}

export function isModuleEnabled(
  modules: Record<string, boolean>,
  requiredAny?: TenantModuleKey[],
): boolean {
  if (!requiredAny || requiredAny.length === 0) return true;
  return requiredAny.some((mod) => modules[mod] === true);
}

export function filterNavigationGroups(
  groups: NavGroupConfig[],
  modules: Record<string, boolean>,
  permissions: string[],
): NavGroupConfig[] {
  return groups
    .filter((group) => isModuleEnabled(modules, group.requiredModulesAny))
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          isModuleEnabled(modules, item.requiredModulesAny) &&
          hasPermission(permissions, item.requiredPermission),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

export interface SidebarProps {
  groups: NavGroupConfig[];
  activePath: string;
  onNavigate: (path: string) => void;
  brandTitle?: string;
  brandSubtitle?: string;
  footerSlot?: ReactNode;
  collapsed?: boolean;
}

export function Sidebar({
  groups,
  activePath,
  onNavigate,
  brandTitle = 'PropCRM',
  brandSubtitle,
  footerSlot,
  collapsed = false,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'flex h-full flex-col border-r border-[var(--pc-border)] bg-[var(--pc-surface)] transition-all',
        collapsed ? 'w-16' : 'w-[248px]',
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-[var(--pc-border)] px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[var(--pc-primary)] text-sm font-bold tracking-tight text-[var(--pc-primary-fg)]">
          P
        </div>
        {!collapsed ? (
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-5 tracking-tight text-[var(--pc-text)]">
              {brandTitle}
            </p>
            {brandSubtitle ? (
              <p className="truncate text-[11px] leading-4 text-[var(--pc-text-muted)]">{brandSubtitle}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
        {groups.map((group) => (
          <div key={group.id}>
            {!collapsed ? (
              <p className="mb-1 px-2.5 text-[12px] leading-4 font-semibold text-[var(--pc-text-muted)]">
                {group.label}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  activePath === item.path ||
                  (item.path !== '/' && activePath.startsWith(`${item.path}/`));
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.path)}
                      aria-current={isActive ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex h-9 w-full items-center justify-between gap-2 rounded-[6px] border-l-2 px-2.5 text-left text-[13px] leading-[18px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]',
                        isActive
                          ? 'border-[var(--pc-primary)] bg-[var(--pc-surface-muted)] text-[var(--pc-text)] font-semibold'
                          : 'border-transparent text-[var(--pc-text-secondary)] hover:bg-[var(--pc-bg)] hover:text-[var(--pc-text)]',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon ? (
                          <span className="inline-flex shrink-0 items-center [&>svg]:h-[18px] [&>svg]:w-[18px]">
                            {item.icon}
                          </span>
                        ) : null}
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </span>
                      {!collapsed && item.badge ? (
                        <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--pc-surface-muted)] px-2 text-[11px] font-medium text-[var(--pc-text-secondary)]">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {footerSlot ? (
        <div className="border-t border-[var(--pc-border)] p-3">{footerSlot}</div>
      ) : null}
    </aside>
  );
}
