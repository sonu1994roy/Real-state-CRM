import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  AppShell,
  CRM_DARK_TOKENS,
  CRM_LIGHT_TOKENS,
  CommandPalette,
  DataTable,
  Drawer,
  EmptyState,
  FileUploader,
  FilterBar,
  INVENTORY_STATUS_META,
  KanbanBoard,
  Modal,
  PUBLISH_STATUS_META,
  SLA_STATUS_META,
  Skeleton,
  StatCard,
  StatusPill,
  Stepper,
  TRUST_BADGE_META,
  Timeline,
  ToastProvider,
  WEB_LIGHT_TOKENS,
  STAGE_COLORS,
  STATUS_COLORS,
  filterNavigationGroups,
  formatArea,
  formatINR,
  type NavGroupConfig,
} from '../../index';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const rgb = [0, 2, 4].map((idx) => {
    const val = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (rgb[0] ?? 0) + 0.7152 * (rgb[1] ?? 0) + 0.0722 * (rgb[2] ?? 0);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('@propcrm/ui Quiet Architectural Luxury tokens and shared components', () => {
  it('passes WCAG AA contrast (>= 4.5:1) across all CRM light, CRM dark, Web, stage, and status pairs', () => {
    const checkSet = (name: string, t: typeof CRM_LIGHT_TOKENS) => {
      const pairs: [string, string, string][] = [
        ['text on bg', t.text, t.bg],
        ['text on surface', t.text, t.surface],
        ['textSecondary on bg', t.textSecondary, t.bg],
        ['textSecondary on surface', t.textSecondary, t.surface],
        ['textMuted on bg', t.textMuted, t.bg],
        ['textMuted on surfaceMuted', t.textMuted, t.surfaceMuted],
        ['primaryFg on primary', t.primaryFg, t.primary],
        ['primaryFg on primaryHover', t.primaryFg, t.primaryHover],
        ['primarySoftFg on primarySoft', t.primarySoftFg, t.primarySoft],
        ['successSoftFg on successSoft', t.successSoftFg, t.successSoft],
        ['warningSoftFg on warningSoft', t.warningSoftFg, t.warningSoft],
        ['dangerSoftFg on dangerSoft', t.dangerSoftFg, t.dangerSoft],
        ['infoSoftFg on infoSoft', t.infoSoftFg, t.infoSoft],
      ];
      for (const [label, fg, bg] of pairs) {
        expect(contrastRatio(fg, bg), `${name} ${label} (${fg} on ${bg})`).toBeGreaterThanOrEqual(4.5);
      }
    };

    checkSet('CRM_LIGHT', CRM_LIGHT_TOKENS);
    checkSet('CRM_DARK', CRM_DARK_TOKENS);
    checkSet('WEB_LIGHT', WEB_LIGHT_TOKENS);

    for (const mode of ['light', 'dark'] as const) {
      for (const [stage, colors] of Object.entries(STAGE_COLORS[mode])) {
        expect(contrastRatio(colors.fg, colors.bg), `${mode} stage ${stage}`).toBeGreaterThanOrEqual(4.5);
      }
      const st = STATUS_COLORS[mode];
      expect(contrastRatio(st.emeraldFg, st.emeraldBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(st.ochreFg, st.ochreBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(st.bronzeFg, st.bronzeBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(st.stoneFg, st.stoneBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(st.mutedFg, st.mutedBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(st.dangerFg, st.dangerBg)).toBeGreaterThanOrEqual(4.5);
    }

    // Ensure emerald is unified on #14532D and strictly for Available & Active
    expect(CRM_LIGHT_TOKENS.success).toBe('#14532D');
    expect(INVENTORY_STATUS_META.available.dotColor).toBe('#14532D');
    expect(TRUST_BADGE_META.active.dotColor).toBe('#14532D');
    expect(STAGE_COLORS.light.booked.bg).not.toBe('#DCFCE7');
    expect(INVENTORY_STATUS_META.held.dotColor).not.toBe(CRM_LIGHT_TOKENS.primary);
  });

  it('formats INR amounts and Indian areas using en-IN', () => {
    expect(formatINR(1850000000)).toBe('₹1,85,00,000');
    expect(formatINR(1850000000, { style: 'compact' })).toBe('₹1.85 Cr');
    expect(formatINR(450000000, { style: 'compact' })).toBe('₹45 Lakh');
    expect(formatINR(6500000, { perMonth: true })).toBe('₹65,000/mo');
    expect(formatArea(1780)).toBe('1,780 sq.ft.');
  });

  it('filters Sidebar navigation by tenant module flags and RBAC permissions', () => {
    const groups: NavGroupConfig[] = [
      {
        id: 'crm',
        label: 'CRM',
        items: [
          { id: 'leads', label: 'Leads', path: '/crm/leads', requiredPermission: 'leads:read' },
          { id: 'admin', label: 'Audit', path: '/admin/audit', requiredPermission: 'audit:read' },
        ],
      },
      {
        id: 'properties',
        label: 'Properties',
        items: [
          {
            id: 'projects',
            label: 'Projects',
            path: '/properties/projects',
            requiredPermission: 'projects:read',
            requiredModulesAny: ['module.builder'],
          },
          {
            id: 'mandates',
            label: 'Mandates',
            path: '/properties/mandates',
            requiredPermission: 'mandates:read',
            requiredModulesAny: ['module.brokerage'],
          },
        ],
      },
    ];

    const builderFiltered = filterNavigationGroups(
      groups,
      { 'module.builder': true, 'module.brokerage': false },
      ['leads:read', 'projects:read', 'mandates:read'],
    );
    expect(builderFiltered[0]?.items.map((i) => i.id)).toEqual(['leads']);
    expect(builderFiltered[1]?.items.map((i) => i.id)).toEqual(['projects']);
  });

  it('renders StatusPill and all shared components cleanly', () => {
    render(
      <div data-theme="dark">
        <StatCard label="Bookings" value="12" delta="+20%" trend="positive" />
        <StatusPill meta={INVENTORY_STATUS_META.available} />
        <StatusPill meta={INVENTORY_STATUS_META.under_offer} />
        <StatusPill meta={TRUST_BADGE_META.rera_registered} />
        <StatusPill meta={SLA_STATUS_META.sla_warning} />
        <StatusPill meta={PUBLISH_STATUS_META.scheduled} />
        <FilterBar searchValue="" onSearchChange={() => {}} chips={[{ id: 'all', label: 'All' }]} />
        <DataTable
          data={[{ id: '1', name: 'Rahul Menon' }]}
          rowKey={(r) => r.id}
          columns={[{ key: 'name', header: 'Name', render: (r) => r.name }]}
        />
        <EmptyState title="Nothing here" description="Empty check" />
        <Skeleton className="h-4 w-10" />
      </div>,
    );

    expect(screen.getByText('Bookings')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
    expect(screen.getByText('Under Offer')).toBeInTheDocument();
    expect(screen.getByText('RERA Registered')).toBeInTheDocument();
    expect(screen.getByText('SLA Warning')).toBeInTheDocument();
    expect(screen.getByText('Scheduled')).toBeInTheDocument();
    expect(screen.getByText('Rahul Menon')).toBeInTheDocument();
  });

  it('renders interactive KanbanBoard, Timeline, Drawer, Modal, Stepper, FileUploader, CommandPalette, AppShell, and ToastProvider', () => {
    const onMove = vi.fn();
    render(
      <ToastProvider>
        <AppShell
          groups={[{ id: 'g1', label: 'CRM', items: [{ id: 'dash', label: 'Dashboard', path: '/' }] }]}
          activePath="/"
          onNavigate={() => {}}
        >
          <KanbanBoard
            columns={[
              { id: 'new', title: 'New', items: [{ id: 'L1', name: 'Lead 1' }] },
              { id: 'qualified', title: 'Qualified', items: [] },
            ]}
            itemKey={(i) => i.id}
            renderCard={(i) => <span>{i.name}</span>}
            onMoveItem={onMove}
          />
          <Timeline
            items={[{ id: 't1', title: 'Lead Created', actor: 'System', timestamp: '10:00 AM' }]}
          />
          <Stepper steps={[{ id: 's1', label: 'Draft' }, { id: 's2', label: 'Publish' }]} currentStepIndex={0} />
          <FileUploader files={[]} onFilesAdd={() => {}} onFileRemove={() => {}} />
          <Drawer open onClose={() => {}} title="Lead Drawer">
            Drawer Body
          </Drawer>
          <Modal open onClose={() => {}} title="Confirm Action">
            Modal Body
          </Modal>
          <CommandPalette
            open
            onClose={() => {}}
            items={[{ id: 'c1', label: 'Go to Leads', group: 'CRM', onSelect: () => {} }]}
          />
        </AppShell>
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move to Qualified' }));
    expect(onMove).toHaveBeenCalledWith('L1', 'qualified');
    expect(screen.getByText('Lead Drawer')).toBeInTheDocument();
    expect(screen.getByText('Confirm Action')).toBeInTheDocument();
    expect(screen.getByText('Go to Leads')).toBeInTheDocument();
  });
});
