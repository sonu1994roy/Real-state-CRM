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
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { RfpDto, RfpProposalDto } from '@propcrm/types';
import { Award, Download, FileText, Globe, Plus, Star } from 'lucide-react';
import { exportToCsv } from '../../components/CrmHelpers';
import { apiClient } from '../../state/appStore';

export function RfpManagementPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'rfps' | 'proposals' | 'comparison' | 'contracts'>('rfps');
  const [createOpen, setCreateOpen] = useState(false);
  const [evalTarget, setEvalTarget] = useState<{ rfp: RfpDto; proposal: RfpProposalDto } | null>(null);
  const [awardTarget, setAwardTarget] = useState<{ rfp: RfpDto; proposal: RfpProposalDto } | null>(null);

  // Create RFP state
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [descriptionHtml, setDescriptionHtml] = useState('<h3>Technical Scope</h3><p>Outline platform deliverables, integrations, and SLA commitments.</p>');
  const [scopeText, setScopeText] = useState('Corporate Multilingual Website\nCentralised Property Inventory\nReal Estate CRM & AI Agents');
  const [eligibilityText, setEligibilityText] = useState('Proven UAE PropTech / CRM delivery\nTransparent implementation + licensing breakdown');
  const [budgetCapMajor, setBudgetCapMajor] = useState('750000');
  const [currency, setCurrency] = useState('AED');
  const [deadline, setDeadline] = useState('2027-03-31');

  // Eval state
  const [scores, setScores] = useState<Record<string, string>>({});
  const [evalComments, setEvalComments] = useState('');
  const [recommendation, setRecommendation] = useState<'shortlist' | 'hold' | 'reject'>('shortlist');

  // Award Contract state
  const [contractEnd, setContractEnd] = useState('2028-03-31');

  const rfpsQ = useQuery({ queryKey: ['admin-rfps'], queryFn: () => apiClient.getAdminRfps() });
  const proposalsQ = useQuery({ queryKey: ['rfp-proposals'], queryFn: () => apiClient.getRfpProposals() });
  const contractsQ = useQuery({ queryKey: ['rfp-contracts'], queryFn: () => apiClient.getRfpContracts() });

  const rfps = rfpsQ.data ?? [];
  const proposals = proposalsQ.data ?? [];
  const contracts = contractsQ.data ?? [];

  const createM = useMutation({
    mutationFn: () =>
      apiClient.createAdminRfp({
        title,
        summary,
        descriptionHtml,
        scopeItems: scopeText.split('\n').map((s) => s.trim()).filter(Boolean),
        eligibilityCriteria: eligibilityText.split('\n').map((s) => s.trim()).filter(Boolean),
        evaluationCriteria: [
          { key: 'architecture', label: 'Architecture & Security', weight: 35 },
          { key: 'ai_capability', label: 'AI & Automation Depth', weight: 30 },
          { key: 'commercial', label: 'Budget & TCO', weight: 20 },
          { key: 'timeline', label: 'Delivery Timeline', weight: 15 },
        ],
        currency,
        budgetCapMinor: Math.round((Number(budgetCapMajor) || 500000) * 100),
        submissionDeadline: new Date(deadline).toISOString(),
      }),
    onSuccess: () => {
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      pushToast({ title: 'RFP created cleanly as draft', tone: 'success' });
    },
    onError: (err: Error) => {
      pushToast({ title: 'Could not create RFP', description: err.message, tone: 'error' });
    },
  });

  const publishM = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      apiClient.setRfpPublished(id, publish),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      pushToast({
        title: `RFP ${res?.status === 'published' ? 'Published' : 'Unpublished'}`,
        description: res?.status === 'published' ? 'Now visible on /rfp public portal.' : 'Hidden from public portal.',
        tone: 'success',
      });
    },
  });

  const evalM = useMutation({
    mutationFn: () => {
      if (!evalTarget) throw new Error('No proposal selected');
      const numericScores: Record<string, number> = {};
      for (const c of evalTarget.rfp.evaluationCriteria) {
        numericScores[c.key] = Number(scores[c.key] ?? 80);
      }
      return apiClient.evaluateRfpProposal(evalTarget.rfp.id, evalTarget.proposal.id, {
        criteriaScores: numericScores,
        comments: evalComments || 'Evaluated via committee rubric',
        recommendation,
      });
    },
    onSuccess: (updated) => {
      setEvalTarget(null);
      setEvalComments('');
      void qc.invalidateQueries({ queryKey: ['rfp-proposals'] });
      pushToast({
        title: `Scored ${updated?.weightedScore ?? 0}/100 (${updated?.status ?? ''})`,
        tone: 'success',
      });
    },
  });

  const awardM = useMutation({
    mutationFn: () => {
      if (!awardTarget) throw new Error('No proposal selected');
      return apiClient.createRfpContract(awardTarget.rfp.id, {
        proposalId: awardTarget.proposal.id,
        contractValueMinor: awardTarget.proposal.implementationBudgetMinor,
        recurringAnnualMinor: awardTarget.proposal.recurringCostMinor,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: contractEnd,
      });
    },
    onSuccess: () => {
      setAwardTarget(null);
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      void qc.invalidateQueries({ queryKey: ['rfp-proposals'] });
      void qc.invalidateQueries({ queryKey: ['rfp-contracts'] });
      pushToast({ title: 'Partner engagement contract created', tone: 'success' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="RFP Management & Vendor Evaluation"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv(
                  'rfp-vendor-comparison.csv',
                  proposals.map((p) => ({
                    trackingCode: p.trackingCode,
                    rfp: p.rfpTitle || p.rfpId,
                    company: p.companyName,
                    budgetMajor: Math.round(p.implementationBudgetMinor / 100),
                    recurringMajor: Math.round(p.recurringCostMinor / 100),
                    weeks: p.deliveryTimelineWeeks,
                    score: p.weightedScore,
                    status: p.status,
                  })),
                );
                pushToast({ title: 'Exported RFP evaluation matrix CSV', tone: 'success' });
              }}
            >
              Export Report
            </Button>
            <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create RFP
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Total RFPs" value={String(rfps.length)} trend="neutral" delta={`${rfps.filter((r) => r.status === 'published').length} live public`} />
        <StatCard label="Vendor Proposals" value={String(proposals.length)} trend="positive" delta={`${proposals.filter((p) => p.status === 'shortlisted' || p.status === 'approved').length} shortlisted`} />
        <StatCard label="Highest Weighted Score" value={`${Math.max(0, ...proposals.map((p) => p.weightedScore))}/100`} trend="positive" delta="Committee rubric" />
        <StatCard label="Awarded Contracts" value={String(contracts.length)} trend="neutral" delta="Active SLAs" />
      </div>

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as typeof tab)}
        items={[
          { id: 'rfps', label: 'RFPs (Create & Publish)', badge: rfps.length },
          { id: 'proposals', label: 'Vendor Proposals', badge: proposals.length },
          { id: 'comparison', label: 'Comparison Matrix' },
          { id: 'contracts', label: 'Shortlisted & Contracts', badge: contracts.length },
        ]}
      />

      {tab === 'rfps' && (
        <DataTable
          caption="Configured RFP Announcements"
          data={rfps}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'title',
              header: 'RFP Title & Code',
              width: 280,
              render: (r) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="font-mono text-[11px] text-[var(--pc-text-muted)]">{r.code}</p>
                </div>
              ),
            },
            {
              key: 'cap',
              header: 'Budget Cap',
              width: 120,
              align: 'right',
              render: (r) =>
                r.budgetCapMinor ? formatMoney(r.budgetCapMinor, r.currency, { style: 'compact' }) : 'Open',
            },
            { key: 'proposals', header: 'Bids', width: 70, align: 'right', render: (r) => r.proposalsCount ?? 0 },
            {
              key: 'status',
              header: 'Status',
              width: 110,
              render: (r) => (
                <Badge tone={r.status === 'published' || r.status === 'awarded' ? 'success' : 'neutral'}>
                  {r.status}
                </Badge>
              ),
            },
            {
              key: 'actions',
              header: 'Publish / Link',
              width: 180,
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Globe className="h-3.5 w-3.5" />}
                    onClick={() => publishM.mutate({ id: r.id, publish: r.status !== 'published' })}
                  >
                    {r.status === 'published' ? 'Unpublish' : 'Publish'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'proposals' && (
        <DataTable
          caption="Submitted Vendor Proposals"
          data={proposals}
          rowKey={(p) => p.id}
          columns={[
            {
              key: 'company',
              header: 'Vendor Company',
              width: 220,
              render: (p) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.companyName}</p>
                  <p className="truncate text-[12px] text-[var(--pc-text-secondary)]">
                    {p.contactName} · {p.trackingCode}
                  </p>
                </div>
              ),
            },
            {
              key: 'impl',
              header: 'Impl. Budget',
              width: 120,
              align: 'right',
              render: (p) => formatMoney(p.implementationBudgetMinor, 'AED', { style: 'compact' }),
            },
            {
              key: 'rec',
              header: 'Annual Recurring',
              width: 120,
              align: 'right',
              render: (p) => formatMoney(p.recurringCostMinor, 'AED', { style: 'compact' }),
            },
            { key: 'weeks', header: 'Timeline', width: 90, align: 'right', render: (p) => `${p.deliveryTimelineWeeks} wks` },
            {
              key: 'score',
              header: 'Score',
              width: 90,
              align: 'right',
              render: (p) => <Badge tone={p.weightedScore >= 80 ? 'success' : 'neutral'}>{p.weightedScore}/100</Badge>,
            },
            { key: 'status', header: 'Status', width: 110, render: (p) => <Badge tone="primary">{p.status}</Badge> },
            {
              key: 'actions',
              header: 'Actions',
              width: 200,
              align: 'right',
              render: (p) => {
                const parentRfp = rfps.find((r) => r.id === p.rfpId) ?? rfps[0];
                return (
                  <div className="flex justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Star className="h-3.5 w-3.5" />}
                      onClick={() => {
                        if (!parentRfp) return;
                        const init: Record<string, string> = {};
                        for (const c of parentRfp.evaluationCriteria) init[c.key] = '85';
                        setScores(init);
                        setEvalTarget({ rfp: parentRfp, proposal: p });
                      }}
                    >
                      Evaluate
                    </Button>
                    <Button
                      size="sm"
                      leftIcon={<Award className="h-3.5 w-3.5" />}
                      onClick={() => parentRfp && setAwardTarget({ rfp: parentRfp, proposal: p })}
                    >
                      Award
                    </Button>
                  </div>
                );
              },
            },
          ]}
        />
      )}

      {tab === 'comparison' && (
        <div className="grid gap-4 md:grid-cols-2">
          {proposals.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <div>
                  <h3 className="text-[15px] font-semibold">{p.companyName}</h3>
                  <p className="text-[12px] text-[var(--pc-text-secondary)]">
                    {p.trackingCode} · {p.deliveryTimelineWeeks} weeks delivery
                  </p>
                </div>
                <Badge tone={p.weightedScore >= 80 ? 'success' : 'primary'}>
                  {p.weightedScore} / 100
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-[13px]">
                <p>
                  <strong>Implementation:</strong> {formatMoney(p.implementationBudgetMinor, 'AED')} ·{' '}
                  <strong>Annual License:</strong> {formatMoney(p.recurringCostMinor, 'AED')}
                </p>
                <p className="text-[var(--pc-text-secondary)]">{p.executiveSummary}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {p.capabilities.map((cap) => (
                    <Badge key={cap} tone="neutral">
                      {cap}
                    </Badge>
                  ))}
                </div>
                {p.documentUrls.length > 0 && (
                  <p className="text-[12px] text-[var(--pc-primary)] flex items-center gap-1 pt-1">
                    <FileText className="h-3.5 w-3.5" /> {p.documentUrls.length} proposal document(s) attached
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === 'contracts' && (
        <DataTable
          caption="Contracts & Partner Engagement Milestones"
          data={contracts}
          rowKey={(c) => c.id}
          columns={[
            { key: 'partner', header: 'Selected Partner', width: 230, render: (c) => <span className="font-semibold">{c.partnerCompany}</span> },
            { key: 'rfp', header: 'RFP Engagement', width: 220, render: (c) => c.rfpTitle || c.rfpId },
            { key: 'val', header: 'Contract Value', width: 130, align: 'right', render: (c) => formatMoney(c.contractValueMinor, 'AED', { style: 'compact' }) },
            { key: 'term', header: 'Term', width: 180, render: (c) => `${c.startDate} -> ${c.endDate}` },
            { key: 'ms', header: 'Milestones', width: 140, render: (c) => `${c.milestones.filter((m) => m.status === 'done').length}/${c.milestones.length} completed` },
            { key: 'status', header: 'Status', width: 90, render: (c) => <Badge tone="success">{c.status}</Badge> },
          ]}
        />
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Configurable RFP"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={!title.trim() || summary.trim().length < 10 || createM.isPending} onClick={() => createM.mutate()}>
              Save RFP Draft
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormField label="RFP Title" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Omnichannel AI Telephony & Brokerage Sync RFP" />
          </FormField>
          <FormField label="Executive Summary" required>
            <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} />
          </FormField>
          <FormField label="Detailed Scope & Technical Description (HTML)">
            <Textarea value={descriptionHtml} onChange={(e) => setDescriptionHtml(e.target.value)} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Project Scope Streams (one per line)">
              <Textarea value={scopeText} onChange={(e) => setScopeText(e.target.value)} />
            </FormField>
            <FormField label="Eligibility Criteria (one per line)">
              <Textarea value={eligibilityText} onChange={(e) => setEligibilityText(e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Currency">
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="AED">AED</option>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </Select>
            </FormField>
            <FormField label="Budget Cap (Major units)">
              <Input type="number" value={budgetCapMajor} onChange={(e) => setBudgetCapMajor(e.target.value)} />
            </FormField>
            <FormField label="Submission Deadline">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </FormField>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title={evalTarget ? `Evaluate ${evalTarget.proposal.companyName}` : 'Evaluate Proposal'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEvalTarget(null)}>Cancel</Button>
            <Button disabled={evalM.isPending} onClick={() => evalM.mutate()}>Submit Weighted Score</Button>
          </div>
        }
      >
        {evalTarget && (
          <div className="space-y-3">
            {evalTarget.rfp.evaluationCriteria.map((c) => (
              <FormField key={c.key} label={`${c.label} (Weight ${c.weight}% · 0-100)`}>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={scores[c.key] ?? '85'}
                  onChange={(e) => setScores((s) => ({ ...s, [c.key]: e.target.value }))}
                />
              </FormField>
            ))}
            <FormField label="Committee Recommendation">
              <Select value={recommendation} onChange={(e) => setRecommendation(e.target.value as 'shortlist' | 'hold' | 'reject')}>
                <option value="shortlist">Shortlist Partner</option>
                <option value="hold">Under Review / Clarify</option>
                <option value="reject">Reject Proposal</option>
              </Select>
            </FormField>
            <FormField label="Evaluation Notes">
              <Textarea value={evalComments} onChange={(e) => setEvalComments(e.target.value)} />
            </FormField>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(awardTarget)}
        onClose={() => setAwardTarget(null)}
        title={awardTarget ? `Award Engagement: ${awardTarget.proposal.companyName}` : 'Award Contract'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAwardTarget(null)}>Cancel</Button>
            <Button disabled={awardM.isPending} onClick={() => awardM.mutate()}>Confirm & Sign Engagement</Button>
          </div>
        }
      >
        {awardTarget && (
          <div className="space-y-3 text-[13px]">
            <p>
              Awarding contract for <strong>{awardTarget.rfp.title}</strong> to{' '}
              <strong>{awardTarget.proposal.companyName}</strong> at implementation value{' '}
              <strong>{formatMoney(awardTarget.proposal.implementationBudgetMinor, awardTarget.rfp.currency)}</strong>.
            </p>
            <FormField label="Contract End Date">
              <Input type="date" value={contractEnd} onChange={(e) => setContractEnd(e.target.value)} />
            </FormField>
          </div>
        )}
      </Modal>
    </div>
  );
}
