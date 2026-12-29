import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { RfpProposalDto } from '@propcrm/types';
import { Award, Download, Scale, Star } from 'lucide-react';
import { exportToCsv } from '../../components/CrmHelpers';
import { apiClient } from '../../state/appStore';
import { PROPOSAL_STATUS_META, useRfpActor } from './rfpUi';

export function RfpComparePage() {
  const [searchParams] = useSearchParams();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { permissions } = useRfpActor();
  const canScore = permissions.includes('*:*') || permissions.includes('proposal:score');
  const canAward = permissions.includes('*:*') || permissions.includes('rfp:award');

  const rfpsQ = useQuery({ queryKey: ['admin-rfps'], queryFn: () => apiClient.getAdminRfps() });
  const rfps = rfpsQ.data ?? [];

  const [selectedRfpId, setSelectedRfpId] = useState(searchParams.get('rfpId') ?? '');
  const activeRfpId = selectedRfpId || rfps[0]?.id || '';
  const activeRfp = rfps.find((r) => r.id === activeRfpId);

  const proposalsQ = useQuery({
    queryKey: ['rfp-proposals', activeRfpId],
    queryFn: () => apiClient.getRfpProposals(activeRfpId),
    enabled: Boolean(activeRfpId),
  });
  const proposals = useMemo(
    () => (proposalsQ.data ?? []).filter((p) => p.status !== 'draft' && p.status !== 'withdrawn'),
    [proposalsQ.data],
  );

  const [evalTarget, setEvalTarget] = useState<RfpProposalDto | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [evalComments, setEvalComments] = useState('');
  const [recommendation, setRecommendation] = useState<'shortlist' | 'hold' | 'reject'>('shortlist');

  const [awardTarget, setAwardTarget] = useState<RfpProposalDto | null>(null);
  const [contractEnd, setContractEnd] = useState('2028-03-31');

  const evalM = useMutation({
    mutationFn: () => {
      if (!activeRfp || !evalTarget) throw new Error('No proposal selected');
      const numericScores: Record<string, number> = {};
      for (const c of activeRfp.evaluationCriteria) {
        numericScores[c.key] = Math.max(0, Math.min(100, Number(scores[c.key] ?? 80)));
      }
      return apiClient.evaluateRfpProposal(activeRfp.id, evalTarget.id, {
        criteriaScores: numericScores,
        comments: evalComments || 'Evaluated via committee weighted rubric',
        recommendation,
      });
    },
    onSuccess: (updated) => {
      setEvalTarget(null);
      setEvalComments('');
      void qc.invalidateQueries({ queryKey: ['rfp-proposals'] });
      pushToast({ title: `Scored ${updated?.weightedScore ?? 0}/100 (${updated?.status ?? ''})`, tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const awardM = useMutation({
    mutationFn: () => {
      if (!activeRfp || !awardTarget) throw new Error('No proposal selected');
      return apiClient.createRfpContract(activeRfp.id, {
        proposalId: awardTarget.id,
        contractValueMinor: awardTarget.implementationBudgetMinor,
        recurringAnnualMinor: awardTarget.recurringCostMinor,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: contractEnd,
      });
    },
    onSuccess: () => {
      setAwardTarget(null);
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      void qc.invalidateQueries({ queryKey: ['rfp-proposals'] });
      void qc.invalidateQueries({ queryKey: ['rfp-contracts'] });
      pushToast({ title: 'Indicative RFP award recorded', tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const liveWeightedPreview = useMemo(() => {
    if (!activeRfp) return 0;
    const totalWeight = activeRfp.evaluationCriteria.reduce((acc, c) => acc + c.weight, 0) || 100;
    const weighted = activeRfp.evaluationCriteria.reduce(
      (acc, c) => acc + (Math.max(0, Math.min(100, Number(scores[c.key] ?? 80))) * c.weight) / totalWeight,
      0,
    );
    return Math.round(weighted * 10) / 10;
  }, [activeRfp, scores]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Proposal Comparison & Evaluation"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Select RFP to compare"
              value={activeRfpId}
              onChange={(e) => setSelectedRfpId(e.target.value)}
              className="w-72"
            >
              {rfps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.title}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv(
                  `rfp-comparison-${activeRfp?.code ?? 'matrix'}.csv`,
                    proposals.map((p) => ({
                      trackingCode: p.trackingCode,
                      company: p.companyName,
                      experienceYears: p.experienceYears ?? 0,
                      optionsCount: (p.proposedOptions ?? []).length,
                      budgetMajor: Math.round((p.implementationBudgetMinor || 0) / 100),
                      recurringMajor: Math.round((p.recurringCostMinor || 0) / 100),
                      timelineWeeks: p.deliveryTimelineWeeks,
                      score: p.weightedScore,
                      status: p.status,
                    })),
                );
                pushToast({ title: 'Exported comparison matrix CSV', tone: 'success' });
              }}
            >
              Export Matrix
            </Button>
          </div>
        }
      />

      {proposals.length === 0 ? (
        <EmptyState
          title="No submitted proposals to compare"
          description="Published proposals will appear side-by-side here once respondents submit formal bids."
          icon={<Scale className="h-6 w-6" />}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {proposals.map((p) => {
            const st = PROPOSAL_STATUS_META[p.status] ?? { label: p.status, tone: 'neutral' };
            const opts = p.proposedOptions ?? [];
            const totalSqFt = opts.reduce((sum, o) => sum + (Number(o.areaSqFt) || 0), 0);
            const avgCommission =
              opts.length > 0
                ? (opts.reduce((sum, o) => sum + (o.commissionPct || 0), 0) / opts.length).toFixed(1)
                : '—';

            return (
              <Card key={p.id}>
                <CardHeader>
                  <span className="truncate">{p.companyName}</span>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-[var(--pc-text-muted)]">
                    <span className="font-mono">{p.trackingCode} · v{p.revisionNumber ?? 1}</span>
                    <span>{p.experienceYears ?? 0} yrs · {p.licenseNumber || 'Licensed'}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-md border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-2.5 text-xs">
                    <div>
                      <p className="text-[var(--pc-text-muted)]">One-Time / Total Bid</p>
                      <p className="font-semibold tabular-nums">
                        {formatMoney(p.implementationBudgetMinor, activeRfp?.currency || 'AED')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--pc-text-muted)]">Recurring / Annual</p>
                      <p className="font-semibold tabular-nums">
                        {formatMoney(p.recurringCostMinor, activeRfp?.currency || 'AED')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--pc-text-muted)]">Delivery Timeline</p>
                      <p className="font-semibold">{p.deliveryTimelineWeeks} weeks</p>
                    </div>
                    <div>
                      <p className="text-[var(--pc-text-muted)]">Weighted Score</p>
                      <p className="font-semibold tabular-nums text-[var(--pc-primary)]">
                        {p.weightedScore}/100
                      </p>
                    </div>
                  </div>

                  {opts.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold">
                        Proposed Property Options ({opts.length} · {totalSqFt.toLocaleString()} sq.ft · Avg Comm {avgCommission}%)
                      </p>
                      {opts.map((opt) => (
                        <div key={opt.id} className="rounded border border-[var(--pc-border)] px-2.5 py-1.5 text-xs">
                          <p className="font-medium">{opt.title}</p>
                          <p className="text-[var(--pc-text-muted)]">
                            {opt.location} · {(opt.areaSqFt ?? 0).toLocaleString()} sq.ft · Avail {opt.availabilityDate}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="line-clamp-2 text-xs text-[var(--pc-text-muted)]">{p.executiveSummary}</p>

                  <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--pc-border)] pt-2">
                    {canScore && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Star className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEvalTarget(p);
                          const init: Record<string, string> = {};
                          for (const c of activeRfp?.evaluationCriteria ?? []) {
                            init[c.key] = String(p.evaluations?.[0]?.criteriaScores?.[c.key] ?? 82);
                          }
                          setScores(init);
                          setEvalComments(p.reviewerNotes || '');
                        }}
                      >
                        Score Bid
                      </Button>
                    )}
                    {canAward && activeRfp && activeRfp.status !== 'awarded' && activeRfp.status !== 'closed' && (
                      <Button
                        size="sm"
                        leftIcon={<Award className="h-3.5 w-3.5" />}
                        onClick={() => setAwardTarget(p)}
                      >
                        Award
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(evalTarget && activeRfp)}
        onClose={() => setEvalTarget(null)}
        title={evalTarget ? `Score Proposal — ${evalTarget.companyName}` : 'Score Proposal'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEvalTarget(null)}>Cancel</Button>
            <Button disabled={evalM.isPending} onClick={() => evalM.mutate()}>
              Save Weighted Score ({liveWeightedPreview}/100)
            </Button>
          </>
        }
      >
        {activeRfp && (
          <div className="space-y-3">
            {activeRfp.evaluationCriteria.map((c) => (
              <FormField key={c.key} label={`${c.label} (${c.weight}% weight)`}>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={scores[c.key] ?? '80'}
                  onChange={(e) => setScores((prev) => ({ ...prev, [c.key]: e.target.value }))}
                />
              </FormField>
            ))}
            <FormField label="Recommendation">
              <Select
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value as typeof recommendation)}
              >
                <option value="shortlist">Shortlist</option>
                <option value="hold">Hold / Request Clarification</option>
                <option value="reject">Reject</option>
              </Select>
            </FormField>
            <FormField label="Committee Evaluation Notes">
              <Textarea rows={3} value={evalComments} onChange={(e) => setEvalComments(e.target.value)} />
            </FormField>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(awardTarget && activeRfp)}
        onClose={() => setAwardTarget(null)}
        title={awardTarget ? `Issue Indicative Award — ${awardTarget.companyName}` : 'Issue Award'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAwardTarget(null)}>Cancel</Button>
            <Button disabled={awardM.isPending} onClick={() => awardM.mutate()}>
              Confirm Indicative Award
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p className="rounded border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-3 text-xs">
            Issuing an award marks the RFP as awarded and creates an indicative partner engagement record.
            Binding commercial execution remains subject to signed legal agreement and RERA documentation.
          </p>
          <FormField label="Initial Engagement End Date">
            <Input type="date" value={contractEnd} onChange={(e) => setContractEnd(e.target.value)} />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
