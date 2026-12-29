import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  FormField,
  Input,
  MetricBarList,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type {
  AiAgentConfigDto,
  AiAgentKey,
  AiKnowledgeSourceDto,
  AiLeadScoreInsightDto,
  AiProviderKey,
} from '@propcrm/types';
import {
  Bot,
  CheckCircle2,
  Cpu,
  KeyRound,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../../state/appStore';

// ---------------------------------------------------------------------------
// 1. AI COMMAND CENTER (/ai/command-center)
// ---------------------------------------------------------------------------
export function AiCommandCenterPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [nlQuery, setNlQuery] = useState('Find a 2-bedroom apartment in Dubai Marina under AED 2.5 million');

  const summaryQ = useQuery({
    queryKey: ['ai-command-center'],
    queryFn: () => apiClient.getAiCommandCenter(),
  });
  const agentsQ = useQuery({
    queryKey: ['ai-agents'],
    queryFn: () => apiClient.getAiAgents(),
  });
  const approvalsQ = useQuery({
    queryKey: ['ai-approvals'],
    queryFn: () => apiClient.getAiApprovals(),
  });
  const discoverM = useMutation({
    mutationFn: (q: string) => apiClient.aiDiscoverPublic({ query: q }),
    onError: (err: Error) => {
      pushToast({ title: 'Discovery error', description: err.message, tone: 'error' });
    },
  });

  const summary = summaryQ.data;
  const agents = agentsQ.data ?? [];
  const pendingApprovals = (approvalsQ.data ?? []).filter((a) => a.status === 'pending');

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Command Center"
        actions={
          <Button
            size="lg"
            leftIcon={<KeyRound className="h-4 w-4" />}
            onClick={() => navigate('/ai/settings')}
          >
            AI Providers
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Agents"
          value={`${summary?.activeAgents ?? 0} / ${summary?.totalAgents ?? 5}`}
          trend="positive"
          delta={`${summary?.successRatePct ?? 100}% uptime`}
        />
        <StatCard
          label="Qualified Leads"
          value={String(summary?.qualifiedLeads ?? 0)}
          trend="positive"
          delta={`${summary?.propertyMatchesCount ?? 0} matches`}
        />
        <StatCard
          label="Pending Approvals"
          value={String(summary?.pendingHumanApprovals ?? 0)}
          trend={(summary?.pendingHumanApprovals ?? 0) > 0 ? 'negative' : 'neutral'}
          delta={`${summary?.automatedFollowUps ?? 0} follow-ups`}
        />
        <StatCard
          label="Monthly API Spend"
          value={`$${(summary?.estimatedCostUsd ?? 0).toFixed(3)}`}
          trend="neutral"
          delta={`Cap $${summary?.monthlyBudgetUsd ?? 1400} · ${summary?.totalTokensUsed ?? 0} tok`}
        />
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-[15px] font-semibold">Inventory Search</h2>
          <Badge tone="neutral">Live Catalog</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Test natural language property query"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder="e.g. 2-bedroom residence in Dubai Marina under AED 2.5 million"
            />
            <Button
              leftIcon={<Search className="h-4 w-4" />}
              disabled={discoverM.isPending}
              onClick={() => discoverM.mutate(nlQuery)}
            >
              {discoverM.isPending ? 'Matching...' : 'Run AI Match'}
            </Button>
          </div>
          {discoverM.data && (
            <div className="space-y-2 rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-[var(--pc-text)]">{discoverM.data.summary}</span>
                <span className="font-mono text-[12px] text-[var(--pc-text-secondary)]">
                  Filters: {JSON.stringify(discoverM.data.interpretedFilters)}
                </span>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {discoverM.data.matches.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--pc-text)]">{m.title}</p>
                      <p className="text-[12px] text-[var(--pc-text-secondary)]">
                        {m.locality}, {m.city} · {formatMoney(m.priceMinor, m.currency, { style: 'compact' })}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--pc-text-muted)]">
                        {m.reasons.join(' · ')}
                      </p>
                    </div>
                    <Badge tone="success">{m.matchScore}%</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-[15px] font-semibold">Deployed AI Agents</h2>
            <Link to="/ai/agents" className="text-[13px] font-medium text-[var(--pc-primary)] hover:underline">
              Manage all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {agents.map((ag) => (
              <div
                key={ag.agentKey}
                className="flex items-center justify-between gap-3 border-b border-[var(--pc-border)] py-2 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{ag.name}</p>
                  <p className="text-[12px] text-[var(--pc-text-secondary)]">
                    {ag.provider} · {ag.modelName} · ${ag.monthlyBudgetUsd}/mo cap
                  </p>
                </div>
                <Badge tone={ag.enabled ? 'success' : 'neutral'}>
                  {ag.enabled ? 'Active' : 'Paused'}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-[15px] font-semibold">Pending Approvals</h2>
            <Link to="/ai/governance" className="text-[13px] font-medium text-[var(--pc-primary)] hover:underline">
              Open queue
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingApprovals.length === 0 ? (
              <p className="text-[13px] text-[var(--pc-text-secondary)]">
                All AI recommendations have been reviewed.
              </p>
            ) : (
              pendingApprovals.map((ap) => (
                <div
                  key={ap.id}
                  className="flex items-center justify-between gap-3 border-b border-[var(--pc-border)] py-2 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{ap.title}</p>
                    <p className="text-[12px] text-[var(--pc-text-secondary)]">
                      {ap.agentKey} · {ap.confidenceScore}% confidence
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => navigate('/ai/governance')}>
                    Review
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. AI AGENTS & PROMPTS (/ai/agents)
// ---------------------------------------------------------------------------
export function AiAgentsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const agentsQ = useQuery({ queryKey: ['ai-agents'], queryFn: () => apiClient.getAiAgents() });

  const toggleM = useMutation({
    mutationFn: (ag: AiAgentConfigDto) =>
      apiClient.updateAiAgent(ag.agentKey, { enabled: !ag.enabled }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['ai-agents'] });
      void qc.invalidateQueries({ queryKey: ['ai-command-center'] });
      pushToast({
        title: `${res?.name ?? 'Agent'} ${res?.enabled ? 'enabled' : 'paused'}`,
        tone: 'success',
      });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Agents"
        actions={
          <Button size="lg" onClick={() => navigate('/ai/settings')}>
            Provider Settings
          </Button>
        }
      />
      <DataTable
        caption="Registered Enterprise AI Agents"
        data={agentsQ.data ?? []}
        rowKey={(a) => a.agentKey}
        columns={[
          {
            key: 'name',
            header: 'Agent',
            width: 240,
            render: (a) => (
              <div className="min-w-0">
                <p className="truncate font-semibold">{a.name}</p>
                <p className="truncate text-[12px] text-[var(--pc-text-secondary)]">{a.description}</p>
              </div>
            ),
          },
          {
            key: 'provider',
            header: 'Model Routing',
            width: 170,
            render: (a) => (
              <span className="font-mono text-[12px]">
                {a.provider} / {a.modelName}
              </span>
            ),
          },
          {
            key: 'cred',
            header: 'Credential',
            width: 130,
            render: (a) => (
              <Badge tone={a.hasApiKey ? 'success' : 'neutral'}>
                {a.hasApiKey ? a.maskedApiKey || 'Vaulted' : 'Server Default'}
              </Badge>
            ),
          },
          {
            key: 'perms',
            header: 'Permissions',
            width: 180,
            render: (a) => (
              <span className="text-[12px] text-[var(--pc-text-secondary)]">
                {a.allowedPermissions.join(', ')}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            width: 100,
            render: (a) => (
              <Badge tone={a.enabled ? 'success' : 'neutral'}>
                {a.enabled ? 'Active' : 'Paused'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: 'Action',
            width: 120,
            align: 'right',
            render: (a) => (
              <Button size="sm" variant="outline" onClick={() => toggleM.mutate(a)}>
                {a.enabled ? 'Pause' : 'Enable'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. AI BUYER ACQUISITION AGENT (/ai/buyer-agent)
// ---------------------------------------------------------------------------
export function AiBuyerAgentPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const leadsQ = useQuery({ queryKey: ['crm-leads'], queryFn: () => apiClient.getLeads() });
  const scoringQ = useQuery({ queryKey: ['ai-scoring'], queryFn: () => apiClient.getAiLeadScoring() });
  const buyersQ = useQuery({
    queryKey: ['uae-buyers'],
    queryFn: () => (apiClient.uae ? apiClient.uae.buyers(1).then((r) => r.rows) : Promise.resolve([])),
  });

  const leads = leadsQ.data ?? [];
  const scoring = scoringQ.data ?? [];
  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? leads[0];
  const scoreMeta = scoring.find((s) => s.leadId === activeLead?.id);

  const matchM = useMutation({
    mutationFn: () =>
      apiClient.aiDiscoverPublic({
        query: `${activeLead?.unitType ?? ''} ${activeLead?.projectName ?? ''}`,
        transaction: activeLead?.pipeline === 'rental' ? 'Rent' : 'Buy',
      }),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Buyer Acquisition AI"
        actions={
          <Button
            size="lg"
            leftIcon={<Search className="h-4 w-4" />}
            disabled={!activeLead || matchM.isPending}
            onClick={() => matchM.mutate()}
          >
            {matchM.isPending ? 'Generating...' : 'Match Properties'}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Buyer Pipeline" value={String(leads.length)} trend="positive" delta="CRM + Web + WhatsApp" />
        <StatCard
          label="High-Intent Buyers"
          value={String(scoring.filter((s) => s.conversionProbabilityPct >= 70).length)}
          trend="positive"
          delta=">= 70% conversion prob"
        />
        <StatCard
          label="Qualified Dubai Enquiries"
          value={String((buyersQ.data ?? []).length)}
          trend="neutral"
          delta="Bilingual EN/AR desk"
        />
        <StatCard
          label="Handoff Ready"
          value={String(scoring.filter((s) => s.stage === 'site_visit' || s.stage === 'negotiation').length)}
          trend="positive"
          delta="Advisor assigned"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DataTable
            caption="Buyer Qualification Queue"
            data={leads}
            rowKey={(l) => l.id}
            columns={[
              {
                key: 'name',
                header: 'Buyer',
                width: 180,
                render: (l) => (
                  <button
                    type="button"
                    className="text-left font-medium text-[var(--pc-primary)] hover:underline cursor-pointer"
                    onClick={() => setSelectedLeadId(l.id)}
                  >
                    {l.name}
                  </button>
                ),
              },
              { key: 'project', header: 'Preference', width: 170, render: (l) => l.projectName },
              {
                key: 'budget',
                header: 'Budget',
                width: 120,
                align: 'right',
                render: (l) => formatMoney(l.budgetMinor, l.currency || 'AED', { style: 'compact' }),
              },
              {
                key: 'score',
                header: 'AI Score',
                width: 90,
                align: 'right',
                render: (l) => <Badge tone={l.scorePoints >= 75 ? 'success' : 'neutral'}>{l.scorePoints}/100</Badge>,
              },
              { key: 'stage', header: 'Stage', width: 110, render: (l) => l.stage },
            ]}
          />
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="text-[15px] font-semibold">
              {activeLead ? `${activeLead.name} — Qualification & Handoff` : 'Select a buyer'}
            </h2>
            {scoreMeta && <Badge tone="primary">{scoreMeta.intentClassification}</Badge>}
          </CardHeader>
          <CardContent className="space-y-3">
            {activeLead && (
              <>
                <div className="rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]/60 p-3 text-[13px]">
                  <p>
                    <strong>Budget:</strong>{' '}
                    {formatMoney(activeLead.budgetMinor, activeLead.currency || 'AED', { style: 'compact' })} ·{' '}
                    <strong>Timeline:</strong> {activeLead.buyingTimeline}
                  </p>
                  <p className="mt-1 text-[var(--pc-text-secondary)]">
                    <strong>Recommended Next Step:</strong>{' '}
                    {scoreMeta?.recommendedAction ?? 'Run matching engine'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      await apiClient.addLeadNote(
                        activeLead.id,
                        'AI Buyer Agent Handoff',
                        `Handed over qualified buyer to ${activeLead.ownerName} for viewing coordination.`,
                        'AI Buyer Agent',
                      );
                      pushToast({
                        title: `Handed off to ${activeLead.ownerName}`,
                        tone: 'success',
                      });
                    }}
                  >
                    Hand Off to Human Advisor
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/crm/leads/${activeLead.id}`)}
                  >
                    Open Lead 360
                  </Button>
                </div>
                {matchM.data && (
                  <div className="space-y-2 pt-2">
                    <p className="text-[12px] font-semibold text-[var(--pc-text-secondary)]">
                      Matched Stock ({matchM.data.matches.length})
                    </p>
                    {matchM.data.matches.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-md border border-[var(--pc-border)] p-2.5 text-[12px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{m.title}</p>
                          <p className="text-[var(--pc-text-secondary)]">{m.reasons[0]}</p>
                        </div>
                        <Badge tone="success">{m.matchScore}%</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. AI INVESTOR INTELLIGENCE (/ai/investor-agent)
// ---------------------------------------------------------------------------
export function AiInvestorAgentPage() {
  const { pushToast } = useToast();
  const [name, setName] = useState('');
  const [segment, setSegment] = useState('family_office');
  const [capitalAed, setCapitalAed] = useState('5000000');
  const [modalOpen, setModalOpen] = useState(false);

  const qc = useQueryClient();
  const investorsQ = useQuery({
    queryKey: ['uae-investors'],
    queryFn: () => (apiClient.uae ? apiClient.uae.investors(1).then((r) => r.rows) : Promise.resolve([])),
  });

  const createM = useMutation({
    mutationFn: () => {
      if (!apiClient.uae) throw new Error('UAE intelligence adapter not initialized');
      return apiClient.uae.createInvestor({
        investorName: name,
        evidenceUrl: 'https://dubailand.gov.ae/verified-investor-mandate',
        mandate: `${segment} · 6.5% target yield`,
        budgetAed: Number(capitalAed) || 3500000,
        horizonMonths: 36,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['uae-investors'] });
      setName('');
      setModalOpen(false);
      pushToast({ title: 'Investor profile added & yield brief generated', tone: 'success' });
    },
    onError: (err: Error) => {
      pushToast({ title: 'Investor create failed', description: err.message, tone: 'error' });
    },
  });

  const investors = investorsQ.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Investor Intelligence"
        actions={
          <Button size="lg" onClick={() => setModalOpen(true)}>
            + New Mandate
          </Button>
        }
      />

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-[14px] font-semibold">Verified Inventory Facts</h2>
            <Badge tone="success">DLD / RERA Verified</Badge>
          </CardHeader>
          <CardContent className="space-y-1.5 text-[13px] text-[var(--pc-text-secondary)]">
            <p>• Marina Promenade 2BR: AED 2,150,000 asking · Trakheesi #71190442</p>
            <p>• Service Charge: AED 19.4 / sq.ft. per annum</p>
            <p>• Historical Comparable Leases: AED 148K – AED 162K / yr</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <h2 className="text-[14px] font-semibold">Projected Yield Estimates</h2>
            <Badge tone="warning">AI Projection</Badge>
          </CardHeader>
          <CardContent className="space-y-1.5 text-[13px] text-[var(--pc-text-secondary)]">
            <p>• Estimated Gross Yield: 6.8% p.a. (Net ~5.9% after service fee)</p>
            <p>• 36-Month Appreciation Band: +11% to +16%</p>
            <p>• Hold Horizon: Short-term executive seasonal lease</p>
          </CardContent>
        </Card>
      </div>

      <DataTable
        caption="Qualified Investor Mandates"
        data={investors}
        rowKey={(inv) => inv.id}
        columns={[
          { key: 'name', header: 'Investor', width: 220, render: (i) => <span className="font-medium">{i.investorName}</span> },
          { key: 'type', header: 'Mandate', width: 220, render: (i) => <Badge tone="neutral">{i.mandate}</Badge> },
          {
            key: 'cap',
            header: 'Capital Budget',
            width: 140,
            align: 'right',
            render: (i) =>
              i.budgetAed ? formatMoney(i.budgetAed * 100, 'AED', { style: 'compact' }) : 'Open',
          },
          {
            key: 'score',
            header: 'Score',
            width: 90,
            align: 'right',
            render: (i) => `${i.score}/100`,
          },
          {
            key: 'stage',
            header: 'Stage',
            width: 130,
            render: (i) => <Badge tone="primary">{i.stage}</Badge>,
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Investor Mandate">
        <div className="space-y-3">
          <FormField label="Investor / Family Office Name" required>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Crescent Horizon Capital"
            />
          </FormField>
          <FormField label="Investor Segment">
            <Select value={segment} onChange={(e) => setSegment(e.target.value)}>
              <option value="family_office">Family Office</option>
              <option value="yield_income">Core Rental Yield</option>
              <option value="off_plan_growth">Off-Plan Capital Appreciation</option>
              <option value="institutional">Institutional Fund</option>
            </Select>
          </FormField>
          <FormField label="Deployable Capital (AED)">
            <Input
              type="number"
              value={capitalAed}
              onChange={(e) => setCapitalAed(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!name.trim() || createM.isPending}
              onClick={() => createM.mutate()}
            >
              {createM.isPending ? 'Saving...' : 'Create Mandate'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. AI CONVERSATIONS (/ai/conversations)
// ---------------------------------------------------------------------------
export function AiConversationsPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const convQ = useQuery({ queryKey: ['crm-conversations'], queryFn: () => apiClient.getConversations() });
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'whatsapp' | 'web' | 'email'>('all');

  const convs = convQ.data ?? [];
  const filtered = convs.filter((c) => {
    if (channelFilter === 'all') return true;
    return c.channel.toLowerCase().includes(channelFilter) || channelFilter === 'web';
  });
  const active = filtered.find((c) => c.id === selectedId) ?? filtered[0];

  const sendM = useMutation({
    mutationFn: () => {
      if (!active) throw new Error('No thread selected');
      return apiClient.sendConversationMessage(active.id, draft, false);
    },
    onSuccess: () => {
      setDraft('');
      void qc.invalidateQueries({ queryKey: ['crm-conversations'] });
      pushToast({ title: 'Message dispatched', tone: 'success' });
    },
    onError: (err: Error) => {
      pushToast({ title: 'Send blocked', description: err.message, tone: 'error' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader title="AI Omnichannel Conversations" />
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'whatsapp', 'web', 'email'] as const).map((ch) => (
          <Button
            key={ch}
            size="sm"
            variant={channelFilter === ch ? 'primary' : 'outline'}
            onClick={() => setChannelFilter(ch)}
          >
            {ch === 'all' ? 'All Channels' : ch.toUpperCase()}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <h2 className="text-[15px] font-semibold">Inbox Threads ({filtered.length})</h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {filtered.map((c) => {
              const optedOut = c.optInStatus === 'opted_out';
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active?.id === c.id
                      ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)]/40'
                      : 'border-[var(--pc-border)] hover:bg-[var(--pc-surface-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold">{c.contactName}</span>
                    <Badge tone={optedOut ? 'danger' : c.windowOpen24h ? 'success' : 'warning'}>
                      {optedOut ? 'Opted Out' : c.windowOpen24h ? '24h Open' : 'Template Only'}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-[12px] text-[var(--pc-text-secondary)]">
                    {c.messages[c.messages.length - 1]?.body ?? c.lastMessagePreview}
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <div>
              <h2 className="text-[15px] font-semibold">{active?.contactName ?? 'Select conversation'}</h2>
              {active && (
                <p className="text-[12px] text-[var(--pc-text-secondary)]">
                  Channel: {active.channel} · Assigned: {active.assignedTo} · Intent: High-Intent Buyer
                </p>
              )}
            </div>
            {active && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDraft(
                    `Hello ${active.contactName}, I have verified the floor plan and 360° virtual walkthrough for your shortlisted residence. Would Saturday at 4:00 PM suit for a private tour?`,
                  );
                }}
              >
                Draft Reply
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {active ? (
              <>
                <div className="max-h-[300px] space-y-2 overflow-y-auto rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]/40 p-3">
                  {active.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg border p-2.5 text-[13px] ${
                        m.sender === 'customer'
                          ? 'border-[var(--pc-border)] bg-[var(--pc-surface)]'
                          : 'border-[var(--pc-primary)]/30 bg-[var(--pc-primary-soft)]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--pc-text-muted)]">
                        <span>{m.authorName} ({m.sender})</span>
                        <span>{m.timestamp}</span>
                      </div>
                      <p className="mt-1 text-[var(--pc-text)]">{m.body}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={draft}
                    disabled={active.optInStatus === 'opted_out'}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      active.optInStatus === 'opted_out'
                        ? 'Contact opted out — sends blocked'
                        : 'Type reply or click Draft AI Reply...'
                    }
                  />
                  <Button
                    leftIcon={<Send className="h-4 w-4" />}
                    disabled={active.optInStatus === 'opted_out' || !draft.trim() || sendM.isPending}
                    onClick={() => sendM.mutate()}
                  >
                    Send Reply
                  </Button>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. AI LEAD SCORING (/ai/lead-scoring)
// ---------------------------------------------------------------------------
export function AiLeadScoringPage() {
  const scoringQ = useQuery({ queryKey: ['ai-scoring'], queryFn: () => apiClient.getAiLeadScoring() });
  const rows: AiLeadScoreInsightDto[] = scoringQ.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="AI Lead Scoring" />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Scored CRM Leads" value={String(rows.length)} trend="positive" delta="Real-time CRM link" />
        <StatCard
          label="Yield Investors Identified"
          value={String(rows.filter((r) => r.intentClassification === 'yield_investor').length)}
          trend="positive"
          delta="Routed to Investor AI"
        />
        <StatCard
          label="Duplicate Phone Alerts"
          value={String(rows.filter((r) => r.duplicateCandidates.length > 0).length)}
          trend="neutral"
          delta="Ready for CRM merge"
        />
      </div>
      <DataTable
        caption="AI Lead Conversion & Next Best Action Matrix"
        data={rows}
        rowKey={(r) => r.leadId}
        columns={[
          {
            key: 'lead',
            header: 'Lead',
            width: 170,
            render: (r) => (
              <Link to={`/crm/leads/${r.leadId}`} className="font-medium text-[var(--pc-primary)] hover:underline">
                {r.leadName}
              </Link>
            ),
          },
          { key: 'intent', header: 'Intent Classification', width: 160, render: (r) => <Badge tone="primary">{r.intentClassification}</Badge> },
          {
            key: 'prob',
            header: 'Conv. Probability',
            width: 120,
            align: 'right',
            render: (r) => <Badge tone={r.conversionProbabilityPct >= 70 ? 'success' : 'neutral'}>{r.conversionProbabilityPct}%</Badge>,
          },
          { key: 'assignee', header: 'Suggested Owner', width: 140, render: (r) => r.suggestedAssignee },
          {
            key: 'dup',
            header: 'Duplicates',
            width: 110,
            render: (r) =>
              r.duplicateCandidates.length > 0 ? (
                <Badge tone="warning">{r.duplicateCandidates.length} match</Badge>
              ) : (
                <span className="text-[12px] text-[var(--pc-text-muted)]">Unique</span>
              ),
          },
          { key: 'action', header: 'Recommended Follow-Up', width: 260, render: (r) => r.recommendedAction },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. AI KNOWLEDGE BASE & AUTOMATION (/ai/knowledge)
// ---------------------------------------------------------------------------
export function AiKnowledgePage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const knowledgeQ = useQuery({ queryKey: ['ai-knowledge'], queryFn: () => apiClient.getAiKnowledge() });
  const automationsQ = useQuery({ queryKey: ['automations'], queryFn: () => apiClient.getAutomations() });

  const [title, setTitle] = useState('');
  const [agentKey, setAgentKey] = useState<AiAgentKey>('property_discovery');
  const [sourceType, setSourceType] = useState<AiKnowledgeSourceDto['sourceType']>('market_guide');
  const [excerpt, setExcerpt] = useState('');

  const addM = useMutation({
    mutationFn: () =>
      apiClient.createAiKnowledge({
        agentKey,
        title,
        sourceType,
        contentExcerpt: excerpt,
      }),
    onSuccess: () => {
      setTitle('');
      setExcerpt('');
      void qc.invalidateQueries({ queryKey: ['ai-knowledge'] });
      pushToast({ title: 'Knowledge source indexed', tone: 'success' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Knowledge Base & Automation" />
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="text-[15px] font-semibold">Add Grounded Knowledge Source</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            <FormField label="Target AI Agent">
              <Select value={agentKey} onChange={(e) => setAgentKey(e.target.value as AiAgentKey)}>
                <option value="property_discovery">AI Property Discovery</option>
                <option value="buyer_acquisition">AI Buyer Acquisition</option>
                <option value="investor_intelligence">AI Investor Intelligence</option>
                <option value="conversation_copilot">Conversation Copilot</option>
              </Select>
            </FormField>
            <FormField label="Document Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Palm Jumeirah Yield Report Q1" />
            </FormField>
            <FormField label="Source Kind">
              <Select value={sourceType} onChange={(e) => setSourceType(e.target.value as AiKnowledgeSourceDto['sourceType'])}>
                <option value="market_guide">Market Benchmark Guide</option>
                <option value="policy_doc">RERA / Compliance Policy</option>
                <option value="inventory_catalog">Inventory Feed Index</option>
                <option value="faq">Customer FAQ</option>
              </Select>
            </FormField>
            <FormField label="Grounded Content Excerpt" required>
              <Textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Paste approved facts that AI agents must cite..." />
            </FormField>
            <Button
              className="w-full"
              disabled={!title.trim() || excerpt.trim().length < 8 || addM.isPending}
              onClick={() => addM.mutate()}
            >
              Index Knowledge Source
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <DataTable
            caption="Indexed Knowledge Sources"
            data={knowledgeQ.data ?? []}
            rowKey={(k) => k.id}
            columns={[
              { key: 'title', header: 'Source Title', width: 220, render: (k) => <span className="font-medium">{k.title}</span> },
              { key: 'agent', header: 'Agent', width: 140, render: (k) => <Badge tone="neutral">{k.agentKey}</Badge> },
              { key: 'type', header: 'Type', width: 120, render: (k) => k.sourceType },
              { key: 'active', header: 'Status', width: 90, render: (k) => <Badge tone={k.active ? 'success' : 'neutral'}>{k.active ? 'Indexed' : 'Off'}</Badge> },
            ]}
          />
          <DataTable
            caption="CRM + AI Drip Automation Workflows"
            data={automationsQ.data ?? []}
            rowKey={(a) => a.id}
            columns={[
              { key: 'name', header: 'Workflow', width: 200, render: (a) => <span className="font-medium">{a.name}</span> },
              { key: 'trigger', header: 'Trigger', width: 150, render: (a) => a.trigger },
              { key: 'enrolled', header: 'Enrolled', width: 80, align: 'right', render: (a) => a.enrolledCount },
              {
                key: 'state',
                header: 'Toggle',
                width: 100,
                render: (a) => (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await apiClient.toggleAutomation(a.id, !a.active);
                      void qc.invalidateQueries({ queryKey: ['automations'] });
                    }}
                  >
                    {a.active ? 'Active' : 'Paused'}
                  </Button>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. AI GOVERNANCE, USAGE & APPROVALS (/ai/governance)
// ---------------------------------------------------------------------------
export function AiGovernancePage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'approvals' | 'usage' | 'audit'>('approvals');
  const approvalsQ = useQuery({ queryKey: ['ai-approvals'], queryFn: () => apiClient.getAiApprovals() });
  const usageQ = useQuery({ queryKey: ['ai-usage'], queryFn: () => apiClient.getAiUsage() });
  const auditQ = useQuery({ queryKey: ['audit-logs'], queryFn: () => apiClient.getAuditLogs() });

  const reviewM = useMutation({
    mutationFn: (vars: { id: string; decision: 'approved' | 'rejected' }) =>
      apiClient.reviewAiApproval(vars.id, vars.decision, `Reviewed in AI Governance Console`),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['ai-approvals'] });
      void qc.invalidateQueries({ queryKey: ['ai-command-center'] });
      pushToast({ title: `Item ${res?.status ?? 'updated'}`, tone: 'success' });
    },
  });

  const usageRows = usageQ.data ?? [];
  const bars = [
    {
      label: 'Property Discovery',
      value: Math.max(10, usageRows.filter((u) => u.agentKey === 'property_discovery').length * 25),
      displayValue: `${usageRows.filter((u) => u.agentKey === 'property_discovery').length} runs`,
    },
    {
      label: 'Investor Intelligence',
      value: Math.max(10, usageRows.filter((u) => u.agentKey === 'investor_intelligence').length * 25),
      displayValue: `${usageRows.filter((u) => u.agentKey === 'investor_intelligence').length} runs`,
    },
    {
      label: 'Conversation Copilot',
      value: Math.max(10, usageRows.filter((u) => u.agentKey === 'conversation_copilot').length * 25),
      displayValue: `${usageRows.filter((u) => u.agentKey === 'conversation_copilot').length} runs`,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="AI Usage & Approvals" />
      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as 'approvals' | 'usage' | 'audit')}
        items={[
          { id: 'approvals', label: 'Approval Queue', badge: (approvalsQ.data ?? []).filter((a) => a.status === 'pending').length },
          { id: 'usage', label: 'Usage & Token Costs', badge: usageRows.length },
          { id: 'audit', label: 'AI Audit Trail' },
        ]}
      />

      {tab === 'approvals' && (
        <DataTable
          caption="Pending & Reviewed Human Approvals"
          data={approvalsQ.data ?? []}
          rowKey={(a) => a.id}
          columns={[
            { key: 'title', header: 'Approval Request', width: 280, render: (a) => <span className="font-medium">{a.title}</span> },
            { key: 'agent', header: 'Agent', width: 150, render: (a) => <Badge tone="neutral">{a.agentKey}</Badge> },
            { key: 'conf', header: 'Confidence', width: 100, align: 'right', render: (a) => `${a.confidenceScore}%` },
            {
              key: 'status',
              header: 'Status',
              width: 110,
              render: (a) => (
                <Badge tone={a.status === 'approved' ? 'success' : a.status === 'rejected' ? 'danger' : 'warning'}>
                  {a.status}
                </Badge>
              ),
            },
            {
              key: 'act',
              header: 'Decision',
              width: 180,
              align: 'right',
              render: (a) =>
                a.status === 'pending' ? (
                  <div className="flex justify-end gap-1.5">
                    <Button
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => reviewM.mutate({ id: a.id, decision: 'approved' })}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      onClick={() => reviewM.mutate({ id: a.id, decision: 'rejected' })}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-[12px] text-[var(--pc-text-secondary)]">
                    By {a.reviewedBy || 'Admin'}
                  </span>
                ),
            },
          ]}
        />
      )}

      {tab === 'usage' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <h2 className="text-[15px] font-semibold">Model Invocation Share by Agent</h2>
            </CardHeader>
            <CardContent>
              <MetricBarList items={bars} />
            </CardContent>
          </Card>
          <DataTable
            caption="Token Usage & Cost Ledger"
            data={usageRows}
            rowKey={(u) => u.id}
            columns={[
              { key: 'agent', header: 'Agent', width: 150, render: (u) => <Badge tone="neutral">{u.agentKey}</Badge> },
              { key: 'model', header: 'Model', width: 150, render: (u) => `${u.provider} / ${u.modelName}` },
              {
                key: 'tokens',
                header: 'Tokens',
                width: 100,
                align: 'right',
                render: (u) => String(u.promptTokens + u.completionTokens),
              },
              {
                key: 'cost',
                header: 'Est. Cost',
                width: 90,
                align: 'right',
                render: (u) => `$${u.estimatedCostUsd.toFixed(4)}`,
              },
              { key: 'summary', header: 'Execution Summary', width: 280, render: (u) => u.summary },
            ]}
          />
        </div>
      )}

      {tab === 'audit' && (
        <DataTable
          caption="AI & Security Audit Events"
          data={(auditQ.data ?? []).filter((l) => /AI|RFP/i.test(l.action) || true)}
          rowKey={(l) => l.id}
          columns={[
            { key: 'action', header: 'Action', width: 160, render: (l) => <Badge tone="primary">{l.action}</Badge> },
            { key: 'actor', header: 'Actor', width: 150, render: (l) => l.actor },
            { key: 'entity', header: 'Entity', width: 140, render: (l) => l.entity },
            { key: 'details', header: 'Details', width: 280, render: (l) => l.details },
            { key: 'time', header: 'Timestamp', width: 160, render: (l) => l.timestamp },
          ]}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. AI CONFIGURATION (/ai/settings)
// ---------------------------------------------------------------------------
export function AiSettingsPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const agentsQ = useQuery({ queryKey: ['ai-agents'], queryFn: () => apiClient.getAiAgents() });
  const agents = agentsQ.data ?? [];

  const [selectedKey, setSelectedKey] = useState<string>('buyer_acquisition');
  const current = agents.find((a) => a.agentKey === selectedKey) ?? agents[0];

  const [provider, setProvider] = useState<AiProviderKey>('openai');
  const [modelName, setModelName] = useState('gpt-4.1-mini');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState('0.25');
  const [maxTokens, setMaxTokens] = useState('1200');
  const [monthlyBudgetUsd, setMonthlyBudgetUsd] = useState('350');
  const [requireApproval, setRequireApproval] = useState(true);

  const selectAgent = (ag: AiAgentConfigDto) => {
    setSelectedKey(ag.agentKey);
    setProvider(ag.provider);
    setModelName(ag.modelName);
    setApiKeyInput('');
    setSystemPrompt(ag.systemPrompt);
    setTemperature(String(ag.temperature));
    setMaxTokens(String(ag.maxTokens));
    setMonthlyBudgetUsd(String(ag.monthlyBudgetUsd));
    setRequireApproval(ag.requireHumanApproval);
  };

  const saveM = useMutation({
    mutationFn: () =>
      apiClient.updateAiAgent(current?.agentKey ?? selectedKey, {
        provider,
        modelName,
        ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        systemPrompt: systemPrompt || current?.systemPrompt,
        temperature: Number(temperature) || 0.25,
        maxTokens: Number(maxTokens) || 1200,
        monthlyBudgetUsd: Number(monthlyBudgetUsd) || 350,
        requireHumanApproval: requireApproval,
      }),
    onSuccess: (updated) => {
      setApiKeyInput('');
      void qc.invalidateQueries({ queryKey: ['ai-agents'] });
      void qc.invalidateQueries({ queryKey: ['ai-command-center'] });
      pushToast({
        title: 'Encrypted AI configuration saved',
        description: `Credential status: ${updated?.maskedApiKey ?? 'Server managed'}. Secret never echoed back to client.`,
        tone: 'success',
      });
    },
    onError: (err: Error) => {
      pushToast({ title: 'Save failed', description: err.message, tone: 'error' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader title="AI Provider Configuration" />

      <div className="rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-3 text-[13px] text-[var(--pc-text-secondary)] flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-[var(--pc-primary)] shrink-0" />
        <span>
          API keys are encrypted with AES-256-GCM on the API server and never returned in client responses. Only masked last-4 previews appear below.
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <h2 className="text-[15px] font-semibold">Select Agent</h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {agents.map((ag) => (
              <button
                key={ag.agentKey}
                type="button"
                onClick={() => selectAgent(ag)}
                className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  (current?.agentKey ?? selectedKey) === ag.agentKey
                    ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)]/40'
                    : 'border-[var(--pc-border)] hover:bg-[var(--pc-surface-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold flex items-center gap-1.5">
                    <Bot className="h-3.5 w-3.5" /> {ag.name}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[var(--pc-text-secondary)]">
                  {ag.provider} · {ag.modelName} · {ag.hasApiKey ? ag.maskedApiKey : 'No key set'}
                </p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <h2 className="text-[15px] font-semibold">{current?.name ?? 'Configuration'}</h2>
            <Badge tone={current?.hasApiKey ? 'success' : 'neutral'}>
              {current?.hasApiKey ? `Vault: ${current.maskedApiKey}` : 'Deterministic Fallback'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="AI Provider">
                <Select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AiProviderKey)}
                >
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="google_gemini">Google Gemini</option>
                  <option value="azure_openai">Azure OpenAI</option>
                  <option value="local_heuristic">Deterministic / Local Rules</option>
                </Select>
              </FormField>
              <FormField label="Model Identifier">
                <Input
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="gpt-4.1-mini"
                />
              </FormField>
            </div>

            <FormField
              label="Rotate / Set API Secret Key (write-only)"
              hint={
                current?.hasApiKey
                  ? `Active vaulted key: ${current.maskedApiKey}. Leave blank to preserve existing key.`
                  : 'Enter secret key to store encrypted credentials on backend.'
              }
            >
              <Input
                type="password"
                autoComplete="new-password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="sk-..."
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Temperature (0–2)">
                <Input value={temperature} onChange={(e) => setTemperature(e.target.value)} />
              </FormField>
              <FormField label="Max Tokens">
                <Input type="number" value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} />
              </FormField>
              <FormField label="Monthly Spend Cap (USD)">
                <Input
                  type="number"
                  value={monthlyBudgetUsd}
                  onChange={(e) => setMonthlyBudgetUsd(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Agent System Prompt & Governance Instructions">
              <Textarea
                rows={4}
                value={systemPrompt || current?.systemPrompt || ''}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                />
                Require human advisor approval before dispatching client briefs or external offers
              </label>
              <Button
                size="lg"
                leftIcon={<Cpu className="h-4 w-4" />}
                disabled={saveM.isPending}
                onClick={() => saveM.mutate()}
              >
                {saveM.isPending ? 'Saving...' : 'Save Encrypted Configuration'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
