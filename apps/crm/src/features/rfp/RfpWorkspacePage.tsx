import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
  Tabs,
  Textarea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { RfpQuestionDto, RfpStatus } from '@propcrm/types';
import { ArrowLeft, Mail, MessageSquare, Scale, Send } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { getNextRfpTransitions, RFP_CATEGORY_LABEL, RFP_STATUS_META, useRfpActor } from './rfpUi';

export function RfpWorkspacePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { permissions } = useRfpActor();

  const [tab, setTab] = useState<'overview' | 'invitations' | 'qa' | 'history'>('overview');
  const [transitionConfirm, setTransitionConfirm] = useState<{ target: RfpStatus; label: string } | null>(null);
  const [transitionNote, setTransitionNote] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCompany, setInviteCompany] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [answerTarget, setAnswerTarget] = useState<RfpQuestionDto | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [isPublicToAll, setIsPublicToAll] = useState(true);

  const detailQ = useQuery({
    queryKey: ['rfp-detail', id],
    queryFn: () => apiClient.getRfpDetail(id),
    enabled: Boolean(id),
  });

  const transitionM = useMutation({
    mutationFn: () => {
      if (!transitionConfirm) throw new Error('No status selected');
      return apiClient.transitionRfpStatus(id, transitionConfirm.target, transitionNote);
    },
    onSuccess: (updated) => {
      setTransitionConfirm(null);
      setTransitionNote('');
      void qc.invalidateQueries({ queryKey: ['rfp-detail', id] });
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      void qc.invalidateQueries({ queryKey: ['public-rfps'] });
      pushToast({ title: `RFP transitioned to ${updated?.status ?? 'updated'}`, tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const inviteM = useMutation({
    mutationFn: () => {
      if (!inviteCompany.trim() || !inviteEmail.trim()) {
        throw new Error('Company name and email are required.');
      }
      return apiClient.inviteRfpVendors(id, [
        { companyName: inviteCompany.trim(), email: inviteEmail.trim() },
      ]);
    },
    onSuccess: () => {
      setInviteOpen(false);
      setInviteCompany('');
      setInviteEmail('');
      void qc.invalidateQueries({ queryKey: ['rfp-detail', id] });
      pushToast({ title: 'Vendor invitation dispatched', tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const answerM = useMutation({
    mutationFn: () => {
      if (!answerTarget || !answerText.trim()) throw new Error('Answer text is required.');
      return apiClient.answerRfpQuestion(answerTarget.id, {
        answer: answerText.trim(),
        isPublicToAll,
      });
    },
    onSuccess: () => {
      setAnswerTarget(null);
      setAnswerText('');
      void qc.invalidateQueries({ queryKey: ['rfp-detail', id] });
      pushToast({ title: 'Clarification answer saved', tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const rfp = detailQ.data;
  if (detailQ.isLoading) {
    return <p className="py-8 text-sm text-[var(--pc-text-muted)]">Loading RFP workspace...</p>;
  }
  if (!rfp) {
    return (
      <div className="space-y-3">
        <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/rfps')}>
          Back to RFPs
        </Button>
        <p className="text-sm text-[var(--pc-text-muted)]">RFP not found or inaccessible.</p>
      </div>
    );
  }

  const meta = RFP_STATUS_META[rfp.status] ?? { label: rfp.status, tone: 'neutral' };
  const invitations = rfp.invitations ?? [];
  const questions = rfp.questions ?? [];
  const statusHistory = rfp.statusHistory ?? [];
  const documents = rfp.documents ?? [];
  const scopeItems = rfp.scopeItems ?? [];
  const evaluationCriteria = rfp.evaluationCriteria ?? [];
  const propertyReqs = rfp.propertyRequirements ?? {};
  const commercialReqs = rfp.commercialRequirements ?? {};
  const transitions = getNextRfpTransitions(rfp).filter(
    (t) => permissions.includes('*:*') || permissions.includes(t.permission),
  );

  return (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={() => navigate('/rfps')}
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--pc-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> RFP &amp; Proposals / {rfp.code}
        </button>
        <PageHeader
          title={rfp.title}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={meta.tone}>{meta.label}</Badge>
              <Button
                variant="outline"
                leftIcon={<Scale className="h-4 w-4" />}
                onClick={() => navigate(`/rfps/compare?rfpId=${rfp.id}`)}
              >
                Compare Bids ({rfp.proposalsCount ?? 0})
              </Button>
              {transitions.map((action) => (
                <Button
                  key={action.target}
                  variant={action.variant}
                  onClick={() => setTransitionConfirm({ target: action.target, label: action.label })}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          }
        />
      </div>

      <Tabs
        activeId={tab}
        onChange={(next) => setTab(next as typeof tab)}
        items={[
          { id: 'overview', label: 'Specifications & Criteria' },
          { id: 'invitations', label: 'Invitations', badge: invitations.length },
          { id: 'qa', label: 'Vendor Q&A', badge: questions.length },
          { id: 'history', label: 'Documents & History', badge: statusHistory.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>Requirement Overview</CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid gap-3 rounded-md border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[var(--pc-text-muted)]">Category</p>
                  <p className="font-medium">{RFP_CATEGORY_LABEL[rfp.category] ?? rfp.category}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--pc-text-muted)]">Budget Cap</p>
                  <p className="font-semibold tabular-nums">
                    {rfp.budgetCapMinor ? formatMoney(rfp.budgetCapMinor, rfp.currency) : 'Open / Best Value'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--pc-text-muted)]">Submission Deadline</p>
                  <p className="font-mono text-xs font-semibold">{(rfp.submissionDeadline ?? '').slice(0, 10)}</p>
                </div>
              </div>

              <div>
                <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--pc-text-muted)]">
                  Executive Summary
                </h4>
                <p>{rfp.summary}</p>
              </div>

              <div>
                <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--pc-text-muted)]">
                  Scope Deliverables
                </h4>
                <ul className="list-disc space-y-1 pl-5">
                  {scopeItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {Object.keys(propertyReqs).length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--pc-text-muted)]">
                    Property &amp; Commercial Terms
                  </h4>
                  <div className="grid gap-2 rounded-md border border-[var(--pc-border)] p-3 text-xs sm:grid-cols-2">
                    {propertyReqs.transactionType && (
                      <p><span className="text-[var(--pc-text-muted)]">Transaction:</span> {propertyReqs.transactionType}</p>
                    )}
                    {propertyReqs.preferredCommunities && (
                      <p><span className="text-[var(--pc-text-muted)]">Locations:</span> {propertyReqs.preferredCommunities.join(', ')}</p>
                    )}
                    {(propertyReqs.minAreaSqFt || propertyReqs.maxAreaSqFt) && (
                      <p><span className="text-[var(--pc-text-muted)]">Area Range:</span> {propertyReqs.minAreaSqFt ?? '—'}–{propertyReqs.maxAreaSqFt ?? '—'} sq.ft</p>
                    )}
                    {commercialReqs.paymentTerms && (
                      <p><span className="text-[var(--pc-text-muted)]">Payment Terms:</span> {commercialReqs.paymentTerms}</p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>Evaluation Criteria (100%)</CardHeader>
            <CardContent className="space-y-2 text-sm">
              {evaluationCriteria.map((c) => (
                <div key={c.key} className="flex items-center justify-between rounded border border-[var(--pc-border)] px-3 py-2">
                  <span className="font-medium">{c.label}</span>
                  <Badge tone="neutral">{c.weight}%</Badge>
                </div>
              ))}
              <div className="pt-2 text-xs text-[var(--pc-text-muted)]">
                Issuing Desk: {rfp.issuingOrg} · {rfp.contactEmail}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'invitations' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button leftIcon={<Mail className="h-4 w-4" />} onClick={() => setInviteOpen(true)}>
              Invite Broker / Vendor
            </Button>
          </div>
          <DataTable
            caption="Invited Respondents"
            data={invitations}
            rowKey={(inv) => inv.id}
            columns={[
              { key: 'company', header: 'Company / Brokerage', width: 240, render: (i) => i.companyName },
              { key: 'email', header: 'Email', width: 220, render: (i) => i.email },
              { key: 'by', header: 'Invited By', width: 150, render: (i) => i.invitedBy },
              {
                key: 'status',
                header: 'Status',
                width: 120,
                render: (i) => <Badge tone={i.status === 'accepted' ? 'success' : 'info'}>{i.status}</Badge>,
              },
              { key: 'date', header: 'Invited Date', width: 120, render: (i) => (i.invitedAt ?? '').slice(0, 10) },
            ]}
          />
        </div>
      )}

      {tab === 'qa' && (
        <DataTable
          caption="Clarification Questions"
          data={questions}
          rowKey={(q) => q.id}
          columns={[
            {
              key: 'question',
              header: 'Question & Answer',
              width: 420,
              render: (q) => (
                <div className="space-y-1 py-1">
                  <p className="font-medium">{q.question}</p>
                  {q.answer && (
                    <p className="text-xs text-[var(--pc-text-muted)]">
                      Answer ({q.answeredBy ?? 'Committee'}): {q.answer}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: 'company',
              header: 'Asked By',
              width: 180,
              render: (q) => `${q.askedByName} · ${q.askedByCompany}`,
            },
            {
              key: 'status',
              header: 'Status',
              width: 110,
              render: (q) => <Badge tone={q.status === 'answered' ? 'success' : 'warning'}>{q.status}</Badge>,
            },
            {
              key: 'action',
              header: 'Action',
              width: 120,
              align: 'right',
              render: (q) => (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setAnswerTarget(q);
                    setAnswerText(q.answer ?? '');
                    setIsPublicToAll(q.isPublicToAll);
                  }}
                >
                  {q.answer ? 'Edit Answer' : 'Answer'}
                </Button>
              ),
            },
          ]}
        />
      )}

      {tab === 'history' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>Attached Documents</CardHeader>
            <CardContent className="space-y-2 text-sm">
              {documents.length === 0 ? (
                <p className="text-[var(--pc-text-muted)]">No documents attached.</p>
              ) : (
                documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded border border-[var(--pc-border)] px-3 py-2">
                    <a href={doc.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--pc-primary)] hover:underline">
                      {doc.name}
                    </a>
                    <Badge tone={doc.visibility === 'internal' ? 'warning' : 'neutral'}>{doc.visibility}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>Status Audit History</CardHeader>
            <CardContent className="space-y-2 text-sm">
              {statusHistory.map((h, idx) => (
                <div key={idx} className="flex items-start justify-between border-b border-[var(--pc-border)] pb-2 last:border-b-0">
                  <div>
                    <Badge tone="neutral">{h.status}</Badge>
                    {h.note && <p className="mt-1 text-xs">{h.note}</p>}
                  </div>
                  <div className="text-right text-xs text-[var(--pc-text-muted)]">
                    <p>{h.actor}</p>
                    <p>{(h.timestamp ?? '').slice(0, 10)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(transitionConfirm)}
        onClose={() => setTransitionConfirm(null)}
        title={transitionConfirm ? `Confirm: ${transitionConfirm.label}` : 'Confirm Status Change'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTransitionConfirm(null)}>Cancel</Button>
            <Button disabled={transitionM.isPending} onClick={() => transitionM.mutate()}>
              Confirm Transition
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm">
            Move <strong>{rfp.code}</strong> from <strong>{rfp.status}</strong> to{' '}
            <strong>{transitionConfirm?.target}</strong>.
          </p>
          <FormField label="Audit / Approval Note">
            <Textarea
              rows={3}
              value={transitionNote}
              onChange={(e) => setTransitionNote(e.target.value)}
              placeholder="Optional decision note logged to RFP audit trail..."
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Broker / Vendor"
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button leftIcon={<Send className="h-4 w-4" />} onClick={() => inviteM.mutate()}>
              Send Invitation
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Company / Agency Name" required>
            <Input value={inviteCompany} onChange={(e) => setInviteCompany(e.target.value)} />
          </FormField>
          <FormField label="Official Email" required>
            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
          </FormField>
        </div>
      </Modal>

      <Modal
        open={Boolean(answerTarget)}
        onClose={() => setAnswerTarget(null)}
        title="Answer Clarification Question"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAnswerTarget(null)}>Cancel</Button>
            <Button onClick={() => answerM.mutate()}>Publish Answer</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="rounded border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-2.5 text-sm">
            {answerTarget?.question}
          </p>
          <FormField label="Official Clarification Answer" required>
            <Textarea rows={3} value={answerText} onChange={(e) => setAnswerText(e.target.value)} />
          </FormField>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={isPublicToAll} onChange={(e) => setIsPublicToAll(e.target.checked)} />
            Publish Q&amp;A publicly to all prospective respondents on the website
          </label>
        </div>
      </Modal>
    </div>
  );
}
