import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  CrmTextLink,
  DataTable,
  Drawer,
  FilterBar,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  TruncatedTextCell,
  formatArea,
  formatINR,
  useToast,
} from '@propcrm/ui';
import type { OwnerPropertySubmissionDto } from '@propcrm/types';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  MessageSquareWarning,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function OwnerSubmissionsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [statusChip, setStatusChip] = useState('all');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [validityDays, setValidityDays] = useState(90);
  const [inspectorInput, setInspectorInput] = useState('Kabir Mehta');
  const [reviewNoteInput, setReviewNoteInput] = useState('');

  // Correction or Reject dialog state
  const [reasonModal, setReasonModal] = useState<{
    id: string;
    mode: 'request_correction' | 'reject';
    title: string;
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const query = useQuery({
    queryKey: ['owner-submissions'],
    queryFn: () => apiClient.getOwnerSubmissions(),
  });
  const submissions = useMemo(() => query.data ?? [], [query.data]);
  const active = useMemo(
    () => submissions.find((s) => s.id === activeId) ?? null,
    [activeId, submissions],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (statusChip === 'pending_queue') {
        if (!['submitted', 'pending_review', 'verification_in_progress', 'more_info_required'].includes(s.status)) {
          return false;
        }
      } else if (statusChip !== 'all' && s.status !== statusChip) {
        return false;
      }
      if (!q) return true;
      return (
        s.trackingCode.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
      );
    });
  }, [search, statusChip, submissions]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['owner-submissions'] }),
      queryClient.invalidateQueries({ queryKey: ['listings'] }),
      queryClient.invalidateQueries({ queryKey: ['public-listings-for-crm'] }),
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] }),
    ]);
  };

  const runReviewAction = async (
    id: string,
    action: Parameters<typeof apiClient.reviewOwnerSubmission>[1],
    details?: Parameters<typeof apiClient.reviewOwnerSubmission>[2],
    toastTitle = 'Submission updated',
  ) => {
    await apiClient.reviewOwnerSubmission(id, action, details);
    await invalidate();
    pushToast({ title: toastTitle, tone: 'success' });
  };

  const statusTone = (status: OwnerPropertySubmissionDto['status']) => {
    if (status === 'published' || status === 'approved') return 'success';
    if (status === 'rejected' || status === 'expired') return 'danger';
    if (status === 'more_info_required' || status === 'verification_in_progress') return 'warning';
    return 'info';
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Owner Submission Review"
        subtitle="Owner-submitted properties remain isolated from public inventory until OTP, ownership, duplicate checks, and Admin approval pass."
        badges={
          <Badge tone="warning">
            {submissions.filter((s) => ['submitted', 'pending_review', 'verification_in_progress'].includes(s.status)).length}{' '}
            awaiting approval
          </Badge>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search tracking code, owner, locality, or title..."
        chips={[
          { id: 'all', label: 'All Submissions', count: submissions.length },
          {
            id: 'pending_queue',
            label: 'Verification Queue',
            count: submissions.filter((s) =>
              ['submitted', 'pending_review', 'verification_in_progress', 'more_info_required'].includes(s.status),
            ).length,
          },
          { id: 'approved', label: 'Approved' },
          { id: 'published', label: 'Published Live' },
          { id: 'rejected', label: 'Rejected' },
        ]}
        activeChipId={statusChip}
        onChipSelect={setStatusChip}
        onReset={() => {
          setSearch('');
          setStatusChip('all');
        }}
      />

      <DataTable<OwnerPropertySubmissionDto>
        caption="Owner submitted properties review queue"
        data={filtered}
        loading={query.isLoading}
        rowKey={(s) => s.id}
        rowHeightMode="twoLine"
        onRowClick={(s) => {
          setActiveId(s.id);
          setInspectorInput(s.assignedInspector);
          setValidityDays(s.validityDays);
          setReviewNoteInput(s.reviewNotes);
        }}
        rowActions={{
          view: (s) => {
            setActiveId(s.id);
            setInspectorInput(s.assignedInspector);
            setValidityDays(s.validityDays);
            setReviewNoteInput(s.reviewNotes);
          },
          extra: [
            {
              label: 'Start Verification',
              onClick: (s) =>
                void runReviewAction(
                  s.id,
                  'start_verification',
                  { inspector: s.assignedInspector },
                  'Verification started',
                ),
            },
            {
              label: 'Approve Submission',
              onClick: (s) =>
                void runReviewAction(
                  s.id,
                  'approve',
                  { validityDays: s.validityDays },
                  'Approved & added to CRM Inventory',
                ),
            },
            {
              label: 'Publish Live',
              onClick: (s) =>
                void runReviewAction(
                  s.id,
                  'publish',
                  { validityDays: s.validityDays },
                  'Published live to Public Portal',
                ),
            },
          ],
        }}
        columns={[
          {
            key: 'tracking',
            header: 'Submission & Owner',
            width: 280,
            render: (s) => (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <CrmTextLink
                    onClick={() => {
                      setActiveId(s.id);
                      setInspectorInput(s.assignedInspector);
                      setValidityDays(s.validityDays);
                      setReviewNoteInput(s.reviewNotes);
                    }}
                  >
                    <span className="font-mono">{s.trackingCode}</span> · {s.title}
                  </CrmTextLink>
                </div>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {s.ownerName} ({s.ownerPhone}) · {s.locality}, {s.city}
                  {s.otpVerified ? ' · OTP Verified' : ''}
                  {s.duplicateFlag ? ' · Possible Duplicate' : ''}
                </p>
              </div>
            ),
          },
          {
            key: 'spec',
            header: 'Category & Area',
            width: 170,
            render: (s) => (
              <TruncatedTextCell
                text={`${s.purpose} · ${s.propertyCategory} (${formatArea(s.areaSqFt)})`}
                maxLength={28}
                titleLabel="Property Specification"
              />
            ),
          },
          {
            key: 'price',
            header: 'Ask Price',
            width: 120,
            align: 'right',
            render: (s) => (
              <span className="font-semibold tabular-nums">
                {formatINR(s.priceMinor, {
                  style: s.purpose === 'sell' ? 'compact' : 'full',
                  perMonth: s.purpose !== 'sell',
                })}
              </span>
            ),
          },
          {
            key: 'inspector',
            header: 'Verifier',
            width: 130,
            render: (s) => <span className="truncate">{s.assignedInspector}</span>,
          },
          {
            key: 'status',
            header: 'Lifecycle State',
            width: 140,
            render: (s) => (
              <Badge tone={statusTone(s.status)}>{s.status.replace(/_/g, ' ')}</Badge>
            ),
          },
        ]}
      />

      {/* Detailed Verification Inspector Drawer */}
      <Drawer
        open={Boolean(active)}
        onClose={() => setActiveId(null)}
        size="lg"
        title={active ? `${active.trackingCode} — ${active.title}` : 'Submission'}
        description={active ? `Submitted by ${active.ownerName} (${active.submitterRole})` : undefined}
        footer={
          <Button variant="ghost" onClick={() => setActiveId(null)}>
            Close
          </Button>
        }
      >
        {active ? (
          <div className="space-y-5 text-sm">
            {active.duplicateFlag ? (
              <div className="flex items-start gap-2.5 rounded-[4px] border border-[var(--pc-danger)] bg-[var(--pc-danger-soft)] p-3 text-xs text-[var(--pc-danger-soft-fg)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Potential Duplicate Listing Detected</p>
                  <p className="mt-0.5">
                    Matches existing record: <strong>{active.duplicateMatchTitle}</strong>. Verify before approving.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3 rounded-[4px] border border-[var(--pc-border)] p-3 text-xs">
              <div>
                <p className="text-[var(--pc-text-muted)]">Purpose &amp; Category</p>
                <p className="font-semibold capitalize">
                  {active.purpose} · {active.propertyCategory}
                </p>
              </div>
              <div>
                <p className="text-[var(--pc-text-muted)]">Price / Monthly Rent</p>
                <p className="font-semibold tabular-nums">
                  {formatINR(active.priceMinor, {
                    style: active.purpose === 'sell' ? 'compact' : 'full',
                    perMonth: active.purpose !== 'sell',
                  })}
                </p>
              </div>
              <div>
                <p className="text-[var(--pc-text-muted)]">Private Address</p>
                <p className="font-medium">
                  {active.address}, {active.locality}, {active.city} ({active.pincode})
                </p>
              </div>
              <div>
                <p className="text-[var(--pc-text-muted)]">Documents ({active.documents.length})</p>
                <p className="font-mono text-[11px]">
                  {active.documents.length > 0 ? active.documents.join(', ') : 'None uploaded'}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Verification Executive" htmlFor="rev-insp">
                  <Select
                    id="rev-insp"
                    value={inspectorInput}
                    onChange={(e) => setInspectorInput(e.target.value)}
                  >
                    <option value="Kabir Mehta">Kabir Mehta</option>
                    <option value="Devika Rao">Devika Rao</option>
                    <option value="Rohan Kulkarni">Rohan Kulkarni</option>
                    <option value="Priya Nair">Priya Nair</option>
                  </Select>
                </FormField>
                <FormField label="Listing Validity (Days)" htmlFor="rev-val">
                  <Input
                    id="rev-val"
                    type="number"
                    value={validityDays}
                    onChange={(e) => setValidityDays(Number(e.target.value) || 90)}
                  />
                </FormField>
              </div>

              <FormField label="Internal Verification Notes" htmlFor="rev-note">
                <Input
                  id="rev-note"
                  value={reviewNoteInput}
                  onChange={(e) => setReviewNoteInput(e.target.value)}
                />
              </FormField>

              <Button
                size="sm"
                variant="outline"
                leftIcon={<ClipboardCheck className="h-3.5 w-3.5" />}
                onClick={() =>
                  void runReviewAction(
                    active.id,
                    'assign',
                    {
                      inspector: inspectorInput,
                      reviewNotes: reviewNoteInput,
                      validityDays,
                    },
                    'Inspector & verification notes saved',
                  )
                }
              >
                Save Assignment &amp; Notes
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[var(--pc-border)] pt-4">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<MessageSquareWarning className="h-3.5 w-3.5" />}
                onClick={() => {
                  setReasonText('');
                  setReasonModal({
                    id: active.id,
                    mode: 'request_correction',
                    title: 'Request Corrections from Owner',
                  });
                }}
              >
                Request Info
              </Button>
              <Button
                size="sm"
                variant="danger"
                leftIcon={<XCircle className="h-3.5 w-3.5" />}
                onClick={() => {
                  setReasonText('');
                  setReasonModal({
                    id: active.id,
                    mode: 'reject',
                    title: 'Reject Property Submission',
                  });
                }}
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={() =>
                  void runReviewAction(
                    active.id,
                    'approve',
                    { inspector: inspectorInput, reviewNotes: reviewNoteInput, validityDays },
                    'Approved & minted into Inventory',
                  )
                }
              >
                Approve Inventory
              </Button>
              <Button
                size="sm"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() =>
                  void runReviewAction(
                    active.id,
                    'publish',
                    { inspector: inspectorInput, reviewNotes: reviewNoteInput, validityDays },
                    'Published live to Public Website',
                  )
                }
              >
                Approve &amp; Publish Live
              </Button>
            </div>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(reasonModal)}
        onClose={() => setReasonModal(null)}
        title={reasonModal?.title ?? 'Provide Reason'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReasonModal(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              variant={reasonModal?.mode === 'reject' ? 'danger-solid' : 'primary'}
              disabled={!reasonText.trim()}
              onClick={async () => {
                if (!reasonModal) return;
                await runReviewAction(
                  reasonModal.id,
                  reasonModal.mode,
                  { reason: reasonText.trim(), reviewNotes: reasonText.trim() },
                  reasonModal.mode === 'reject' ? 'Submission rejected' : 'Correction request logged',
                );
                setReasonModal(null);
              }}
            >
              Submit Decision
            </Button>
          </>
        }
      >
        <FormField label="Reason visible to Owner / Audit" htmlFor="sub-reason" required>
          <Input
            id="sub-reason"
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder="e.g. Upload Society NOC and latest Municipal Property Tax receipt"
          />
        </FormField>
      </Modal>
    </div>
  );
}
