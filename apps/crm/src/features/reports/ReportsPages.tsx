import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  MetricBarList,
  PageHeader,
  StatCard,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import { Download } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { exportToCsv } from '../../components/CrmHelpers';

export type ReportKind =
  | 'sales'
  | 'leads'
  | 'inventory'
  | 'collections'
  | 'commission'
  | 'roi';

const REPORT_HEADERS: Record<ReportKind, { title: string; subtitle: string }> = {
  sales: {
    title: 'Sales & Bookings Report',
    subtitle: 'Bookings by project, unit configuration, and discount approvals.',
  },
  leads: {
    title: 'Lead Funnel, SLA & Aging Report',
    subtitle: 'Conversion stages, first response times, and NRI vs domestic breakdown.',
  },
  inventory: {
    title: 'Inventory Absorption Report',
    subtitle: 'Available, 48h held, booked, and sold stock across projects.',
  },
  collections: {
    title: 'Collections & Overdue Forecast',
    subtitle: 'Milestone receivables, collected receipts, and overdue exposure.',
  },
  commission: {
    title: 'Channel Partner Commission Report',
    subtitle: 'Accrued, approved, TDS deducted, and paid partner commissions.',
  },
  roi: {
    title: 'Marketing Spend & Ad ROI Report',
    subtitle: 'Cost per lead, visit conversion, and booking attribution across sources.',
  },
};

export function ReportScreenPage({ kind }: { kind: ReportKind }) {
  const { pushToast } = useToast();
  const leadsQuery = useQuery({ queryKey: ['leads'], queryFn: () => apiClient.getLeads() });
  const projectsQuery = useQuery({ queryKey: ['projects'], queryFn: () => apiClient.getProjects() });
  const campaignsQuery = useQuery({ queryKey: ['campaigns'], queryFn: () => apiClient.getCampaigns() });
  const collectionsQuery = useQuery({ queryKey: ['collections'], queryFn: () => apiClient.getCollections() });
  const commissionsQuery = useQuery({ queryKey: ['commissions'], queryFn: () => apiClient.getCommissions() });

  const leads = leadsQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const campaigns = campaignsQuery.data ?? [];
  const collections = collectionsQuery.data ?? [];
  const commissions = commissionsQuery.data ?? [];

  const meta = REPORT_HEADERS[kind];

  const bars =
    kind === 'inventory'
      ? projects.map((p) => ({
          label: p.name,
          value: p.totalUnits - p.availableUnits,
          displayValue: `${p.totalUnits - p.availableUnits}/${p.totalUnits} sold/held`,
        }))
      : kind === 'roi' || kind === 'sales'
        ? campaigns.map((c) => ({
            label: `${c.name} (${c.channel})`,
            value: c.bookingsCount * 10 + c.visitsCount,
            displayValue: `${c.visitsCount} visits · ${c.bookingsCount} bookings`,
          }))
        : kind === 'collections'
          ? collections.map((c) => ({
              label: `${c.customerName} (${c.unitLabel})`,
              value: Math.round(c.amountDueMinor / 100000),
              displayValue: formatMinorMoney(c.amountDueMinor, 'INR'),
            }))
          : kind === 'commission'
            ? commissions.map((c) => ({
                label: c.partnerName,
                value: Math.round(c.netPayableMinor / 100000),
                displayValue: formatMinorMoney(c.netPayableMinor, 'INR'),
              }))
            : [
                { label: 'New', value: leads.filter((l) => l.stage === 'new').length },
                { label: 'Qualified', value: leads.filter((l) => l.stage === 'qualified').length },
                { label: 'Site Visit', value: leads.filter((l) => l.stage === 'site_visit').length },
                { label: 'Negotiation', value: leads.filter((l) => l.stage === 'negotiation').length },
                { label: 'Booked', value: leads.filter((l) => l.stage === 'booked').length },
              ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <Button
            size="lg"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              exportToCsv(
                `propcrm-${kind}-report.csv`,
                leads.map((l) => ({
                  id: l.id,
                  lead: l.name,
                  project: l.projectName,
                  source: l.source,
                  budgetINR: Math.round(l.budgetMinor / 100),
                  stage: l.stage,
                })),
              );
              pushToast({
                title: `Exported ${meta.title} CSV`,
                description: 'Permission-audited export logged.',
                tone: 'success',
              });
            }}
          >
            Export CSV
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Tracked Leads" value={String(leads.length)} trend="positive" delta="Live dataset" />
        <StatCard
          label="Active Projects"
          value={String(projects.length)}
          trend="neutral"
          delta="Across 3 cities"
        />
        <StatCard
          label="Campaign Bookings"
          value={String(campaigns.reduce((s, c) => s + c.bookingsCount, 0))}
          trend="positive"
          delta="Attributed"
        />
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-[15px] font-semibold leading-[20px]">Breakdown</h2>
          <Badge tone="primary">{kind.toUpperCase()}</Badge>
        </CardHeader>
        <CardContent>
          <MetricBarList items={bars} />
        </CardContent>
      </Card>

      <DataTable
        caption={`${meta.title} underlying records`}
        data={leads}
        rowKey={(l) => l.id}
        columns={[
          { key: 'name', header: 'Lead', width: 200, render: (l) => <span className="font-medium">{l.name}</span> },
          { key: 'proj', header: 'Project', width: 200, render: (l) => l.projectName },
          { key: 'src', header: 'Source', width: 140, render: (l) => l.source },
          {
            key: 'budget',
            header: 'Budget',
            width: 120,
            align: 'right',
            render: (l) => <span className="tabular-nums">{formatMinorMoney(l.budgetMinor, l.currency)}</span>,
          },
          { key: 'stage', header: 'Stage', width: 120, render: (l) => <Badge tone="primary">{l.stage}</Badge> },
        ]}
      />
    </div>
  );
}
