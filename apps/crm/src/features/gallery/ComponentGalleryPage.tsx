import { useState } from 'react';
import {
  Badge,
  Button,
  CRM_DARK_TOKENS,
  CRM_LIGHT_TOKENS,
  Card,
  CardContent,
  CardHeader,
  CommandPalette,
  DataTable,
  Drawer,
  EmptyState,
  FileUploader,
  FilterBar,
  INVENTORY_STATUS_META,
  KanbanBoard,
  LEAD_TEMPERATURE_META,
  Modal,
  PIPELINE_STAGE_META,
  PUBLISH_STATUS_META,
  PageHeader,
  SLA_STATUS_META,
  SkeletonCard,
  SkeletonTable,
  StatCard,
  StatusPill,
  Stepper,
  TRUST_BADGE_META,
  Timeline,
  WEB_LIGHT_TOKENS,
  formatArea,
  formatINR,
  useToast,
  type UploadedFileItem,
} from '@propcrm/ui';
import { Bell, Building2, Layers, Sparkles } from 'lucide-react';
import { useAppStore } from '../../state/appStore';

interface DemoKanbanLead {
  id: string;
  name: string;
  budgetMinor: number;
  stage: 'new' | 'qualified' | 'site_visit';
}

const INITIAL_KANBAN: DemoKanbanLead[] = [
  { id: 'LD-101', name: 'Rahul Menon (3 BHK NRI)', budgetMinor: 1850000000, stage: 'qualified' },
  { id: 'LD-102', name: 'Sneha Kapoor (Villa)', budgetMinor: 3400000000, stage: 'site_visit' },
  { id: 'LD-103', name: 'Amitabh Roy (2 BHK)', budgetMinor: 850000000, stage: 'new' },
];

export function ComponentGalleryPage() {
  const { theme, toggleTheme } = useAppStore();
  const { pushToast } = useToast();

  const [search, setSearch] = useState('');
  const [chip, setChip] = useState('all');
  const [selectedRows, setSelectedRows] = useState<string[]>(['LD-101']);
  const [kanbanItems, setKanbanItems] = useState<DemoKanbanLead[]>(INITIAL_KANBAN);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(1);
  const [files, setFiles] = useState<UploadedFileItem[]>([
    { id: 'f1', name: 'Tower-B-Brochure.pdf', sizeBytes: 420 * 1024, type: 'application/pdf' },
  ]);

  const moveKanban = (itemId: string, targetColId: string) => {
    setKanbanItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, stage: targetColId as DemoKanbanLead['stage'] } : item,
      ),
    );
  };

  const activePalette = theme === 'dark' ? CRM_DARK_TOKENS : CRM_LIGHT_TOKENS;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quiet Architectural Luxury — Design System & Gallery"
        subtitle="Single-source tokens from tokens.ts, WCAG AA verified light/dark contrast, Indic font fallbacks, and all shared components."
        actions={
          <Button size="lg" onClick={toggleTheme}>
            Toggle {theme === 'light' ? 'Dark' : 'Light'} Mode
          </Button>
        }
      />

      {/* Tokens & Typography */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-editorial text-xl">CRM Surface Tokens ({theme})</h2>
            <Badge tone="neutral">1px hairline border · zero heavy shadow</Badge>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['bg', activePalette.bg],
                  ['surface', activePalette.surface],
                  ['surfaceMuted', activePalette.surfaceMuted],
                  ['primary', activePalette.primary],
                  ['warning', activePalette.warning],
                  ['success (Available/Active)', activePalette.success],
                  ['danger', activePalette.danger],
                ] as const
              ).map(([name, hex]) => (
                <div
                  key={name}
                  className="flex items-center gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-2.5 py-1.5"
                >
                  <span
                    className="h-4 w-4 rounded border border-[var(--pc-border-strong)]"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="font-medium">{name}</span>
                  <code className="font-mono text-[var(--pc-text-muted)]">{hex}</code>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[var(--pc-border)] pt-3">
              <p className="font-semibold text-[var(--pc-text-secondary)]">
                Typography &amp; Multilingual Fallbacks
              </p>
              <p className="font-editorial text-2xl text-[var(--pc-text)]">
                The Horizon Residence — হোয়াইটফিল্ড · व्हाइटफ़ील्ड
              </p>
              <p className="text-sm tabular-nums text-[var(--pc-text-secondary)]">
                Pricing (Plus Jakarta Sans tabular-nums): {formatINR(1850000000)} (
                {formatINR(1850000000, { style: 'compact' })}) · Rental:{' '}
                {formatINR(6500000, { perMonth: true })} · Area: {formatArea(1780)}
              </p>
              <p className="font-mono text-xs text-[var(--pc-text-muted)]">
                Technical IDs (JetBrains Mono): PRM/KA/RERA/1251/446/PR/202501 · UNIT B-1201
              </p>
            </div>
          </CardContent>
        </Card>

        <Card data-surface="web">
          <CardHeader>
            <h2 className="font-editorial text-xl">Public Website Tokens (Light Only)</h2>
            <Badge tone="neutral">Editorial Serif + Warm Alabaster</Badge>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['bg', WEB_LIGHT_TOKENS.bg],
                  ['surface', WEB_LIGHT_TOKENS.surface],
                  ['primary', WEB_LIGHT_TOKENS.primary],
                  ['primaryHover', WEB_LIGHT_TOKENS.primaryHover],
                  ['success', WEB_LIGHT_TOKENS.success],
                ] as const
              ).map(([name, hex]) => (
                <div
                  key={name}
                  className="flex items-center gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-2.5 py-1.5"
                >
                  <span
                    className="h-4 w-4 rounded border border-[var(--pc-border-strong)]"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="font-medium">{name}</span>
                  <code className="font-mono text-[var(--pc-text-muted)]">{hex}</code>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm">Primary Terracotta CTA</Button>
              <Button size="sm" variant="outline">
                Secondary Outline
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Complete Status & Stage Palette */}
      <Card>
        <CardHeader>
          <h2 className="font-editorial text-xl">
            Pipeline Stages &amp; Status Tokens (Text + Icon, Emerald Strictly Available / Active)
          </h2>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--pc-text-secondary)]">Pipeline Stages</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(PIPELINE_STAGE_META).map(([key, meta]) => (
                <StatusPill key={key} meta={meta} />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--pc-text-secondary)]">
              Inventory &amp; Transaction States (Available, Held, Under Offer, Booked, Sold, Rented)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(INVENTORY_STATUS_META).map(([key, meta]) => (
                <StatusPill key={key} meta={meta} />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--pc-text-secondary)]">
              Trust, SLA, Temperature &amp; CMS Publish Statuses
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(TRUST_BADGE_META).map(([k, meta]) => (
                <StatusPill key={k} meta={meta} />
              ))}
              <StatusPill meta={SLA_STATUS_META.on_track} />
              <StatusPill meta={SLA_STATUS_META.sla_warning} />
              <StatusPill meta={SLA_STATUS_META.breached} />
              {Object.entries(LEAD_TEMPERATURE_META).map(([k, meta]) => (
                <StatusPill key={k} meta={meta} />
              ))}
              {Object.entries(PUBLISH_STATUS_META).map(([k, meta]) => (
                <StatusPill key={k} meta={meta} />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* StatCards */}
      <section className="space-y-2">
        <h2 className="font-editorial text-xl">Executive KPI Strip (1px borders, tabular-nums)</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active Listings"
            value="142"
            delta="+14% this week"
            trend="positive"
            icon={<Sparkles className="h-4 w-4" />}
          />
          <StatCard
            label="Held Units (48h)"
            value="8"
            delta="2 expiring today"
            trend="negative"
            icon={<Building2 className="h-4 w-4" />}
          />
          <StatCard
            label="Pipeline Value"
            value={formatINR(1840000000, { style: 'compact' })}
            delta="On target"
            trend="neutral"
            icon={<Layers className="h-4 w-4" />}
          />
          <StatCard
            label="Closed Volume"
            value={formatINR(482000000, { style: 'compact' })}
            delta="92% collected"
            trend="positive"
          />
        </div>
      </section>

      {/* FilterBar & DataTable */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl">FilterBar &amp; DataTable</h2>
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          chips={[
            { id: 'all', label: 'All', count: 3 },
            { id: 'hot', label: 'Hot Leads', count: 1 },
            { id: 'nri', label: 'NRI', count: 1 },
          ]}
          activeChipId={chip}
          onChipSelect={setChip}
          advancedContent={
            <p className="text-xs text-[var(--pc-text-secondary)]">
              Project, source, and budget range filters mount here.
            </p>
          }
          onReset={() => {
            setSearch('');
            setChip('all');
          }}
        />
        <DataTable<DemoKanbanLead>
          data={kanbanItems.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))}
          rowKey={(r) => r.id}
          selectable
          selectedKeys={selectedRows}
          onSelectionChange={setSelectedRows}
          columns={[
            {
              key: 'id',
              header: 'ID',
              width: 90,
              sortable: true,
              sortValue: (r) => r.id,
              render: (r) => <span className="font-mono text-xs">{r.id}</span>,
            },
            {
              key: 'name',
              header: 'Lead',
              width: 200,
              sortable: true,
              sortValue: (r) => r.name,
              render: (r) => <span className="font-medium">{r.name}</span>,
            },
            {
              key: 'budget',
              header: 'Budget',
              width: 130,
              align: 'right',
              sortable: true,
              sortValue: (r) => r.budgetMinor,
              render: (r) => <span className="tabular-nums">{formatINR(r.budgetMinor)}</span>,
            },
            {
              key: 'stage',
              header: 'Stage',
              width: 130,
              render: (r) => <StatusPill meta={PIPELINE_STAGE_META[r.stage]} />,
            },
          ]}
        />
      </section>

      {/* KanbanBoard */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl">KanbanBoard</h2>
        <KanbanBoard
          itemKey={(i) => i.id}
          onMoveItem={moveKanban}
          columns={[
            {
              id: 'new',
              title: 'New',
              accentColor: PIPELINE_STAGE_META.new.dotColor,
              items: kanbanItems.filter((i) => i.stage === 'new'),
            },
            {
              id: 'qualified',
              title: 'Qualified',
              accentColor: PIPELINE_STAGE_META.qualified.dotColor,
              items: kanbanItems.filter((i) => i.stage === 'qualified'),
            },
            {
              id: 'site_visit',
              title: 'Site Visit',
              accentColor: PIPELINE_STAGE_META.site_visit.dotColor,
              items: kanbanItems.filter((i) => i.stage === 'site_visit'),
            },
          ]}
          renderCard={(item) => (
            <div>
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="mt-1 text-xs tabular-nums text-[var(--pc-text-muted)]">
                {formatINR(item.budgetMinor)}
              </p>
            </div>
          )}
        />
      </section>

      {/* Stepper, FileUploader, Timeline */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-editorial text-xl">Stepper &amp; FileUploader</h2>
          </CardHeader>
          <CardContent className="space-y-6">
            <Stepper
              currentStepIndex={stepIdx}
              onStepClick={setStepIdx}
              steps={[
                { id: 'draft', label: 'Draft' },
                { id: 'review', label: 'Approval' },
                { id: 'publish', label: 'Published' },
              ]}
            />
            <FileUploader
              files={files}
              onFilesAdd={(added) => setFiles((prev) => [...prev, ...added])}
              onFileRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-editorial text-xl">Timeline</h2>
          </CardHeader>
          <CardContent>
            <Timeline
              items={[
                {
                  id: 'tl1',
                  title: 'Unit B-1204 Held for 48h',
                  description: 'Hold approved via Inventory Lock service.',
                  actor: 'Priya Nair',
                  timestamp: '10:15 AM',
                  category: 'Inventory',
                  tone: 'warning',
                },
                {
                  id: 'tl2',
                  title: 'Website Enquiry Captured',
                  description: 'UTM: meta_launch_offer · Deduped onto existing Contact.',
                  actor: 'System',
                  timestamp: '09:42 AM',
                  category: 'Lead',
                  tone: 'info',
                },
              ]}
            />
          </CardContent>
        </Card>
      </section>

      {/* Overlays & States */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-editorial text-xl">Drawer, Modal, Toast &amp; CommandPalette</h2>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Open Drawer
            </Button>
            <Button variant="outline" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button
              variant="outline"
              leftIcon={<Bell className="h-4 w-4" />}
              onClick={() =>
                pushToast({
                  title: 'Lead assigned',
                  description: 'Rahul Menon routed to Priya Nair.',
                  tone: 'info',
                })
              }
            >
              Trigger Toast
            </Button>
            <Button variant="outline" onClick={() => setPaletteOpen(true)}>
              Open CommandPalette
            </Button>
          </CardContent>
        </Card>

        <EmptyState
          title="EmptyState Preview"
          description="Shown when no bookings or records match the current filter."
          actionLabel="Reset Filters"
          onAction={() => pushToast({ title: 'Filters cleared', tone: 'info' })}
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-editorial text-xl">Skeleton Loaders</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonTable rows={3} columns={3} />
        </div>
      </section>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Lead Quick Preview"
        description="Slide-over drawer for timeline & quick actions."
        footer={
          <Button size="sm" onClick={() => setDrawerOpen(false)}>
            Done
          </Button>
        }
      >
        <p className="text-sm text-[var(--pc-text-secondary)]">
          Rahul Menon · +971 50 123 4821 · Interested in Tower B 3 BHK.
        </p>
      </Drawer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Confirm Unit Hold"
        description="Backend enforces 48-hour expiry and unique lock."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setModalOpen(false);
                pushToast({ title: 'Mock modal action triggered', tone: 'info' });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--pc-text-secondary)]">
          This modal demonstrates accessible keyboard escape handling and backdrop dismissal.
        </p>
      </Modal>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={[
          {
            id: 'cmd-1',
            label: 'Jump to Leads',
            group: 'CRM',
            onSelect: () => pushToast({ title: 'Command selected: Leads' }),
          },
          {
            id: 'cmd-2',
            label: 'Jump to Inventory',
            group: 'Properties',
            onSelect: () => pushToast({ title: 'Command selected: Inventory' }),
          },
        ]}
      />
    </div>
  );
}
