import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AppShell,
  CommandPalette,
  ToastProvider,
  filterNavigationGroups,
  useToast,
  type CommandItem,
} from '@propcrm/ui';
import type { DashboardPersona } from '@propcrm/types';
import { DEMO_TENANTS, type DemoTenantKey } from '@propcrm/api-client';
import { KeyRound, LogOut } from 'lucide-react';
import { CRM_NAV_GROUPS } from './navigation';
import {
  CrmForgotPasswordPage,
  CrmLandingPage,
  CrmLoginPage,
  CrmResetPasswordPage,
  CrmSecurityModal,
} from './features/auth/CrmAuthPages';
import { RoleDashboardPage } from './features/dashboard/RoleDashboardPage';
import { ComponentGalleryPage } from './features/gallery/ComponentGalleryPage';
import {
  AiAgentsPage,
  AiBuyerAgentPage,
  AiCommandCenterPage,
  AiConversationsPage,
  AiGovernancePage,
  AiInvestorAgentPage,
  AiKnowledgePage,
  AiLeadScoringPage,
  AiSettingsPage,
} from './features/ai/AiPlatformPages';
import { PropertyConnectorsPage } from './features/properties/PropertyConnectorsPage';
import { RfpOverviewPage } from './features/rfp/RfpOverviewPage';
import { RfpCreatePage } from './features/rfp/RfpCreatePage';
import { RfpWorkspacePage } from './features/rfp/RfpWorkspacePage';
import { RfpComparePage } from './features/rfp/RfpComparePage';
import { PartnerRfpPortalPage } from './features/rfp/PartnerRfpPortalPage';
import { ClientRequirementsPage } from './features/rfp/ClientRequirementsPage';
import { RfpTemplatesPage } from './features/rfp/RfpTemplatesPage';
import { LeadsPage } from './features/crm/LeadsPage';
import { LeadDetailPage } from './features/crm/LeadDetailPage';
import { LeadFormPage } from './features/crm/LeadFormPage';
import { Customer360Page } from './features/crm/Customer360Page';
import {
  LeasesPage,
  RentInvoicesPage,
  RentalDashboardPage,
} from './features/rentals/RentalsPages';
import {
  CalendarPage,
  CallsPage,
  ContactsPage,
  InboxPage,
  TasksPage,
  VisitsPage,
} from './features/crm/CrmSubModulesPages';
import { OwnerSubmissionsPage } from './features/properties/OwnerSubmissionsPage';
import { PropertyFormPage } from './features/properties/PropertyFormPage';
import {
  InventoryPage,
  ListingsPage,
  MandatesPage,
  OwnersPage,
  ProjectsPage,
  VerificationPage,
} from './features/properties/PropertiesPages';
import {
  BookingsPage,
  CollectionsPage,
  CostSheetsPage,
  HandoverPage,
  RefundsPage,
  SupportPage,
} from './features/sales/SalesPages';
import {
  BrokersPage,
  CommissionsPage,
  PartnerLeadsPage,
  PayoutsPage,
} from './features/partners/PartnersPages';
import {
  AutomationsPage,
  CampaignsPage,
  SourcesPage,
  TemplatesPage,
} from './features/marketing/MarketingPages';
import {
  BlogContentPage,
  FormsSubmissionsPage,
  MediaLibraryPage,
  MenusPage,
  PublishingQueuePage,
  SeoRedirectsPage,
  WebsiteDashboardPage,
  WebsitePagesBuilderPage,
  WebsiteSettingsPage,
} from './features/website/WebsiteCmsPages';
import { ReportScreenPage } from './features/reports/ReportsPages';
import {
  AuditLogsPage,
  CompliancePage,
  IntegrationsPage,
  ModulesPage,
  RolesPermissionsPage,
  UsersPage,
} from './features/admin/AdminPages';
import { apiClient, resolveTenantModules, useAppStore } from './state/appStore';

function CrmShellLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const {
    theme,
    toggleTheme,
    demoTenant,
    setDemoTenant,
    demoPersona,
    setDemoPersona,
    moduleOverrides,
    isAuthenticated,
    isMockMode,
    authUser,
    refreshToken,
    signOut,
  } = useAppStore();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ['session', demoTenant, demoPersona, authUser?.id ?? 'demo'],
    queryFn: () => apiClient.getSessionContext({ tenantKey: demoTenant, persona: demoPersona }),
    enabled: isAuthenticated,
    placeholderData: (prev) => prev,
  });

  const filteredGroups = useMemo(() => {
    const liveModules = sessionQuery.data?.tenant.modules;
    const modules = !isMockMode && liveModules?.['module.uae']
      ? liveModules
      : resolveTenantModules(demoTenant, moduleOverrides);
    const permissions = authUser?.permissions ?? sessionQuery.data?.user.permissions ?? ['*:*'];
    return filterNavigationGroups(CRM_NAV_GROUPS, modules, permissions);
  }, [authUser?.permissions, demoTenant, isMockMode, moduleOverrides, sessionQuery.data]);

  const commandItems = useMemo<CommandItem[]>(() => {
    return filteredGroups.flatMap((group) =>
      group.items.map((item) => ({
        id: item.id,
        label: item.label,
        group: group.label,
        icon: item.icon,
        onSelect: () => navigate(item.path),
      })),
    );
  }, [filteredGroups, navigate]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <AppShell
        groups={filteredGroups}
        activePath={location.pathname}
        onNavigate={(path) => navigate(path)}
        brandTitle="PropCRM"
        brandSubtitle={sessionQuery.data?.tenant.name ?? DEMO_TENANTS[demoTenant].name}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        userLabel={authUser?.name ?? sessionQuery.data?.user.name}
        userRoleLabel={authUser?.roleLabel ?? sessionQuery.data?.user.roleLabel}
        userActionsSlot={
          <div className="ml-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSecurityOpen(true)}
              aria-label="Account Security and Password"
              title="Security & Update Password"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)]"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await apiClient.logoutSession(refreshToken ?? undefined);
                } catch {
                  // Ignore in offline/mock
                }
                signOut(null);
                navigate('/login');
              }}
              aria-label="Sign Out"
              title="Sign Out"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        }
        notificationCount={3}
        onOpenNotifications={() =>
          pushToast({
            title: '3 unread notifications',
            description: '2 SLA warnings and 1 unit hold approval.',
            tone: 'info',
          })
        }
        topbarControls={
          isMockMode ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <label className="sr-only" htmlFor="demo-tenant-select">
                Demo Tenant Mode
              </label>
              <select
                id="demo-tenant-select"
                aria-label="Demo Tenant Mode"
                value={demoTenant}
                onChange={(e) => setDemoTenant(e.target.value as DemoTenantKey)}
                className="h-9 max-w-[110px] truncate rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-2 text-xs font-medium text-[var(--pc-text)] sm:max-w-none"
              >
                <option value="builder">Builder Tenant</option>
                <option value="brokerage">Brokerage Tenant</option>
                <option value="unified">Unified (AED · Dubai &amp; Global)</option>
              </select>

              <label className="sr-only" htmlFor="demo-persona-select">
                Demo Role Dashboard
              </label>
              <select
                id="demo-persona-select"
                aria-label="Demo Role Dashboard"
                value={demoPersona}
                onChange={(e) => setDemoPersona(e.target.value as DashboardPersona)}
                className="h-9 max-w-[110px] truncate rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-2 text-xs font-medium text-[var(--pc-text)] sm:max-w-none"
              >
                <option value="agent">Role: Agent</option>
                <option value="manager">Role: Manager</option>
                <option value="admin">Role: Admin</option>
                <option value="accounts">Role: Accounts</option>
                <option value="content_editor">Role: Content Editor</option>
                <option value="partner">Role: Partner</option>
              </select>
            </div>
          ) : null
        }
      >
        <Routes>
          <Route path="/" element={<RoleDashboardPage />} />
          <Route path="/gallery" element={<ComponentGalleryPage />} />

          {/* 1. CRM */}
          <Route path="/crm/leads" element={<LeadsPage />} />
          <Route path="/crm/leads/new" element={<LeadFormPage />} />
          <Route path="/crm/leads/:id" element={<LeadDetailPage />} />
          <Route path="/crm/leads/:id/edit" element={<LeadFormPage />} />
          <Route path="/crm/contacts" element={<ContactsPage />} />
          <Route path="/crm/customers" element={<Customer360Page />} />
          <Route path="/crm/customers/:id" element={<Customer360Page />} />
          <Route path="/crm/tasks" element={<TasksPage />} />
          <Route path="/crm/calendar" element={<CalendarPage />} />
          <Route path="/crm/visits" element={<VisitsPage />} />
          <Route path="/crm/calls" element={<CallsPage />} />
          <Route path="/crm/inbox" element={<InboxPage />} />
          <Route path="/crm/uae" element={<Navigate to="/ai/command-center" replace />} />

          {/* AI Platform */}
          <Route path="/ai/command-center" element={<AiCommandCenterPage />} />
          <Route path="/ai/agents" element={<AiAgentsPage />} />
          <Route path="/ai/buyer-agent" element={<AiBuyerAgentPage />} />
          <Route path="/ai/investor-agent" element={<AiInvestorAgentPage />} />
          <Route path="/ai/conversations" element={<AiConversationsPage />} />
          <Route path="/ai/lead-scoring" element={<AiLeadScoringPage />} />
          <Route path="/ai/knowledge" element={<AiKnowledgePage />} />
          <Route path="/ai/governance" element={<AiGovernancePage />} />
          <Route path="/ai/settings" element={<AiSettingsPage />} />

          {/* 2. Properties */}
          <Route path="/properties/submissions" element={<OwnerSubmissionsPage />} />
          <Route path="/properties/listings" element={<ListingsPage />} />
          <Route path="/properties/listings/new" element={<PropertyFormPage />} />
          <Route path="/properties/owners" element={<OwnersPage />} />
          <Route path="/properties/mandates" element={<MandatesPage />} />
          <Route path="/properties/projects" element={<ProjectsPage />} />
          <Route path="/properties/inventory" element={<InventoryPage />} />
          <Route path="/properties/verification" element={<VerificationPage />} />
          <Route path="/properties/connectors" element={<PropertyConnectorsPage />} />

          {/* 3. Sales Operations */}
          <Route path="/sales/bookings" element={<BookingsPage />} />
          <Route path="/sales/collections" element={<CollectionsPage />} />
          <Route path="/sales/cost-sheets" element={<CostSheetsPage />} />
          <Route path="/sales/refunds" element={<RefundsPage />} />
          <Route path="/sales/handover" element={<HandoverPage />} />
          <Route path="/sales/support" element={<SupportPage />} />

          {/* Rentals & Leases */}
          <Route path="/rentals/dashboard" element={<RentalDashboardPage />} />
          <Route path="/rentals/leases" element={<LeasesPage />} />
          <Route path="/rentals/invoices" element={<RentInvoicesPage />} />

          {/* 4. Partners */}
          <Route path="/partners/brokers" element={<BrokersPage />} />
          <Route path="/partners/leads" element={<PartnerLeadsPage />} />
          <Route path="/partners/commissions" element={<CommissionsPage />} />
          <Route path="/partners/payouts" element={<PayoutsPage />} />

          {/* 5. Marketing */}
          <Route path="/marketing/campaigns" element={<CampaignsPage />} />
          <Route path="/marketing/sources" element={<SourcesPage />} />
          <Route path="/marketing/automations" element={<AutomationsPage />} />
          <Route path="/marketing/templates" element={<TemplatesPage />} />

          {/* 6. Website CMS */}
          <Route path="/website/dashboard" element={<WebsiteDashboardPage />} />
          <Route path="/website/pages" element={<WebsitePagesBuilderPage />} />
          <Route path="/website/publishing" element={<PublishingQueuePage />} />
          <Route path="/website/media" element={<MediaLibraryPage />} />
          <Route path="/website/menus" element={<MenusPage />} />
          <Route path="/website/blog" element={<BlogContentPage />} />
          <Route path="/website/seo" element={<SeoRedirectsPage />} />
          <Route path="/website/forms" element={<FormsSubmissionsPage />} />
          <Route path="/website/settings" element={<WebsiteSettingsPage />} />

          {/* 7. Reports */}
          <Route path="/reports/sales" element={<ReportScreenPage kind="sales" />} />
          <Route path="/reports/leads" element={<ReportScreenPage kind="leads" />} />
          <Route path="/reports/inventory" element={<ReportScreenPage kind="inventory" />} />
          <Route path="/reports/collections" element={<ReportScreenPage kind="collections" />} />
          <Route path="/reports/commission" element={<ReportScreenPage kind="commission" />} />
          <Route path="/reports/roi" element={<ReportScreenPage kind="roi" />} />
          <Route path="/reports/executive" element={<ReportScreenPage kind="executive" />} />
          <Route path="/reports/agents" element={<ReportScreenPage kind="agents" />} />
          <Route path="/reports/investors" element={<ReportScreenPage kind="investors" />} />
          <Route path="/reports/ai" element={<ReportScreenPage kind="ai" />} />
          <Route path="/reports/integrations" element={<ReportScreenPage kind="integrations" />} />

          {/* RFP & Proposals */}
          <Route path="/rfps" element={<RfpOverviewPage />} />
          <Route path="/rfps/new" element={<RfpCreatePage />} />
          <Route path="/rfps/compare" element={<RfpComparePage />} />
          <Route path="/rfps/my-proposals" element={<PartnerRfpPortalPage />} />
          <Route path="/rfps/requirements" element={<ClientRequirementsPage />} />
          <Route path="/rfps/templates" element={<RfpTemplatesPage />} />
          <Route path="/rfps/:id" element={<RfpWorkspacePage />} />

          {/* 8. Administration */}
          <Route path="/admin/rfps" element={<RfpOverviewPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/roles" element={<RolesPermissionsPage />} />
          <Route path="/admin/modules" element={<ModulesPage />} />
          <Route path="/admin/integrations" element={<IntegrationsPage />} />
          <Route path="/admin/compliance" element={<CompliancePage />} />
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />

          <Route path="*" element={<RoleDashboardPage />} />
        </Routes>
      </AppShell>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
      />

      <CrmSecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
    </>
  );
}

export function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/welcome" element={<CrmLandingPage />} />
          <Route path="/login" element={<CrmLoginPage />} />
          <Route path="/forgot-password" element={<CrmForgotPasswordPage />} />
          <Route path="/reset-password" element={<CrmResetPasswordPage />} />
          <Route path="*" element={<CrmShellLayout />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
