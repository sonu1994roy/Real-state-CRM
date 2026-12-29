import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  DataTable,
  FilterBar,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { RfpDto } from '@propcrm/types';
import { Download, ExternalLink, Globe, Plus, Scale } from 'lucide-react';
import { exportToCsv } from '../../components/CrmHelpers';
import { apiClient } from '../../state/appStore';
import { RFP_CATEGORIES, RFP_CATEGORY_LABEL, RFP_STATUS_META, useRfpActor } from './rfpUi';

export function RfpOverviewPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { demoPersona, permissions } = useRfpActor();
  const canCreate = permissions.includes('*:*') || permissions.includes('rfp:create');
  const canPublish = permissions.includes('*:*') || permissions.includes('rfp:publish');

  const [tab, setTab] = useState<'all' | 'approvals' | 'evaluation' | 'contracts'>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const rfpsQ = useQuery({ queryKey: ['admin-rfps'], queryFn: () => apiClient.getAdminRfps() });
  const proposalsQ = useQuery({ queryKey: ['rfp-proposals'], queryFn: () => apiClient.getRfpProposals() });
  const contractsQ = useQuery({ queryKey: ['rfp-contracts'], queryFn: () => apiClient.getRfpContracts() });
  const reqsQ = useQuery({
    queryKey: ['property-requirements'],
    queryFn: () => apiClient.getPropertyRequirements(),
    enabled: demoPersona !== 'partner',
  });

  const publishM = useMutation({
    mutationFn: (vars: { id: string; publish: boolean }) => apiClient.setRfpPublished(vars.id, vars.publish),
    onSuccess: (updated) => {
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      void qc.invalidateQueries({ queryKey: ['public-rfps'] });
      pushToast({
        title: updated?.status === 'published' || updated?.status === 'open' ? 'RFP published' : 'RFP moved to draft',
        tone: 'success',
      });
    },
    onError: (err: Error) => pushToast({ title: err.message || 'Status update failed', tone: 'error' }),
  });

  const rfps = useMemo(() => rfpsQ.data ?? [], [rfpsQ.data]);
  const proposals = proposalsQ.data ?? [];
  const contracts = contractsQ.data ?? [];
  const requirements = reqsQ.data ?? [];

  const filteredRfps = useMemo(() => {
    let rows = rfps;
    if (tab === 'approvals') {
      rows = rows.filter((r) => r.status === 'pending_approval' || r.status === 'draft');
    } else if (tab === 'evaluation') {
      rows = rows.filter((r) => ['evaluation', 'under_evaluation', 'shortlisted'].includes(r.status));
    }
    if (categoryFilter !== 'all') {
      rows = rows.filter((r) => r.category === categoryFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((r) => `${r.title} ${r.code} ${r.issuingOrg}`.toLowerCase().includes(q));
    }
    return rows;
  }, [rfps, tab, categoryFilter, search]);

  const openCount = rfps.filter((r) => ['published', 'invitation_sent', 'open'].includes(r.status)).length;
  const pendingApprovalCount = rfps.filter((r) => r.status === 'pending_approval').length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="RFP Management & Proposals"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              leftIcon={<Scale className="h-4 w-4" />}
              onClick={() => navigate('/rfps/compare')}
            >
              Compare Matrix
            </Button>
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv(
                  'propcrm-rfps-register.csv',
                  filteredRfps.map((r) => ({
                    code: r.code,
                    type: r.rfpType,
                    category: RFP_CATEGORY_LABEL[r.category] ?? r.category,
                    title: r.title,
                    status: r.status,
                    proposals: r.proposalsCount ?? 0,
                    budgetCapMajor: r.budgetCapMinor ? Math.round(r.budgetCapMinor / 100) : 0,
                    currency: r.currency,
                    deadline: r.submissionDeadline.slice(0, 10),
                  })),
                );
                pushToast({ title: 'Exported RFP register CSV', tone: 'success' });
              }}
            >
              Export CSV
            </Button>
            {canCreate && (
              <Button
                size="lg"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => navigate('/rfps/new')}
              >
                Create RFP
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open Opportunities" value={String(openCount)} trend="positive" delta={`${rfps.length} total records`} />
        <StatCard label="Pending Approval" value={String(pendingApprovalCount)} trend="neutral" delta="Internal workflow queue" />
        <StatCard label="Proposals Received" value={String(proposals.length)} trend="positive" delta={`${proposals.filter((p) => p.status === 'shortlisted').length} shortlisted`} />
        <StatCard label="Client Requirements" value={String(requirements.length)} trend="neutral" delta={`${contracts.length} awarded contracts`} />
      </div>

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as typeof tab)}
        items={[
          { id: 'all', label: 'All RFPs', badge: rfps.length },
          { id: 'approvals', label: 'Drafts & Approvals', badge: rfps.filter((r) => r.status === 'pending_approval' || r.status === 'draft').length },
          { id: 'evaluation', label: 'Evaluation & Shortlist', badge: rfps.filter((r) => ['evaluation', 'under_evaluation', 'shortlisted'].includes(r.status)).length },
          { id: 'contracts', label: 'Awards & Engagements', badge: contracts.length },
        ]}
      />

      {tab !== 'contracts' ? (
        <div className="space-y-3">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by RFP code, title, or issuing entity..."
            onReset={() => {
              setSearch('');
              setCategoryFilter('all');
            }}
            advancedContent={
              <div className="flex flex-wrap items-center gap-3">
                <Select
                  aria-label="Filter by RFP category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-64"
                >
                  <option value="all">All Categories</option>
                  {RFP_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
            }
          />

          <DataTable
            caption="RFP Register"
            data={filteredRfps}
            rowKey={(r: RfpDto) => r.id}
            emptyTitle="No matching RFPs"
            emptyDescription="Create a new real-estate RFP or clear active filters."
            columns={[
              {
                key: 'title',
                header: 'RFP / Reference',
                width: 320,
                render: (r) => (
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/rfps/${r.id}`)}
                      className="truncate text-left font-medium text-[var(--pc-primary)] hover:underline"
                    >
                      {r.title}
                    </button>
                    <p className="font-mono text-[11px] text-[var(--pc-text-muted)]">
                      {r.code} · {r.rfpType} · {RFP_CATEGORY_LABEL[r.category] ?? r.category}
                    </p>
                  </div>
                ),
              },
              {
                key: 'tx',
                header: 'Transaction',
                width: 110,
                render: (r) => r.propertyRequirements?.transactionType || 'Services',
              },
              {
                key: 'cap',
                header: 'Budget Cap',
                width: 120,
                align: 'right',
                render: (r) =>
                  r.budgetCapMinor ? formatMoney(r.budgetCapMinor, r.currency, { style: 'compact' }) : 'Open',
              },
              {
                key: 'bids',
                header: 'Bids',
                width: 68,
                align: 'right',
                render: (r) => r.proposalsCount ?? 0,
              },
              {
                key: 'deadline',
                header: 'Deadline',
                width: 108,
                render: (r) => r.submissionDeadline.slice(0, 10),
              },
              {
                key: 'status',
                header: 'Status',
                width: 145,
                render: (r) => {
                  const meta = RFP_STATUS_META[r.status] ?? { label: r.status, tone: 'neutral' };
                  return <Badge tone={meta.tone}>{meta.label}</Badge>;
                },
              },
              {
                key: 'actions',
                header: 'Actions',
                width: 210,
                align: 'right',
                render: (r) => (
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => navigate(`/rfps/${r.id}`)}>
                      Open
                    </Button>
                    {canPublish && r.status !== 'awarded' && r.status !== 'closed' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Globe className="h-3.5 w-3.5" />}
                        onClick={() =>
                          publishM.mutate({
                            id: r.id,
                            publish: !['published', 'open', 'invitation_sent'].includes(r.status),
                          })
                        }
                      >
                        {['published', 'open', 'invitation_sent'].includes(r.status) ? 'Unpublish' : 'Publish'}
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      ) : (
        <DataTable
          caption="Indicative Awards & Active Partner Engagements"
          data={contracts}
          rowKey={(c) => c.id}
          emptyTitle="No awarded engagements yet"
          emptyDescription="Evaluate shortlisted proposals in Compare & Evaluate to issue an indicative award."
          columns={[
            {
              key: 'partner',
              header: 'Awarded Partner',
              width: 220,
              render: (c) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold">{c.partnerCompany}</p>
                  <p className="truncate text-xs text-[var(--pc-text-muted)]">{c.rfpTitle ?? c.rfpId}</p>
                </div>
              ),
            },
            {
              key: 'value',
              header: 'Contract Value',
              width: 130,
              align: 'right',
              render: (c) => formatMoney(c.contractValueMinor, 'AED', { style: 'compact' }),
            },
            {
              key: 'recurring',
              header: 'Annual SLA / Recurring',
              width: 140,
              align: 'right',
              render: (c) => formatMoney(c.recurringAnnualMinor, 'AED', { style: 'compact' }),
            },
            {
              key: 'term',
              header: 'Engagement Term',
              width: 165,
              render: (c) => `${c.startDate} → ${c.endDate}`,
            },
            {
              key: 'status',
              header: 'Status',
              width: 110,
              render: (c) => <Badge tone="success">{c.status}</Badge>,
            },
            {
              key: 'link',
              header: 'RFP',
              width: 100,
              align: 'right',
              render: (c) => (
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                  onClick={() => navigate(`/rfps/${c.rfpId}`)}
                >
                  View
                </Button>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
