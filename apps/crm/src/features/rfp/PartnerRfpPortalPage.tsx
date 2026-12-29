import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  DataTable,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { RfpDto, RfpProposalDto, RfpProposalOptionDto } from '@propcrm/types';
import { FileEdit, Lock, Plus, Send, Trash2, UploadCloud } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { isDeadlineLocked, PROPOSAL_STATUS_META, RFP_CATEGORY_LABEL, RFP_STATUS_META, useRfpActor } from './rfpUi';

export function PartnerRfpPortalPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { user } = useRfpActor();

  const [tab, setTab] = useState<'opportunities' | 'mine'>('opportunities');
  const [modalOpen, setModalOpen] = useState(false);
  const [targetRfp, setTargetRfp] = useState<RfpDto | null>(null);
  const [editingProposal, setEditingProposal] = useState<RfpProposalDto | null>(null);

  // Proposal form fields
  const [companyName, setCompanyName] = useState('BridgeCapital Commercial Partners');
  const [contactName, setContactName] = useState(user?.name || 'Arjun Malhotra');
  const [email, setEmail] = useState(user?.email || 'arjun@bridgecapital.demo');
  const [phone, setPhone] = useState('+971 50 321 7740');
  const [licenseNumber, setLicenseNumber] = useState('ORN-29411');
  const [experienceYears, setExperienceYears] = useState('8');
  const [companyProfile, setCompanyProfile] = useState('DLD / RERA licensed commercial & luxury brokerage team.');
  const [executiveSummary, setExecutiveSummary] = useState('');
  const [technicalNotes, setTechnicalNotes] = useState('');
  const [commercialNotes, setCommercialNotes] = useState('');
  const [budgetMajor, setBudgetMajor] = useState('2400000');
  const [recurringMajor, setRecurringMajor] = useState('120000');
  const [weeks, setWeeks] = useState('8');
  const [documentUrls, setDocumentUrls] = useState<string[]>([]);
  const [options, setOptions] = useState<RfpProposalOptionDto[]>([]);
  const [uploading, setUploading] = useState(false);

  const rfpsQ = useQuery({ queryKey: ['admin-rfps'], queryFn: () => apiClient.getAdminRfps() });
  const myProposalsQ = useQuery({
    queryKey: ['rfp-my-proposals'],
    queryFn: () => apiClient.getRfpProposals(undefined, true),
  });
  const listingsQ = useQuery({ queryKey: ['listings'], queryFn: () => apiClient.getListings() });

  const rfps = rfpsQ.data ?? [];
  const openRfps = rfps.filter((r) => ['published', 'invitation_sent', 'open', 'evaluation'].includes(r.status));
  const myProposals = myProposalsQ.data ?? [];
  const listings = listingsQ.data ?? [];

  function openNewProposal(rfp: RfpDto) {
    setTargetRfp(rfp);
    setEditingProposal(null);
    setExecutiveSummary('');
    setTechnicalNotes('');
    setCommercialNotes('');
    setDocumentUrls([]);
    setOptions([]);
    setModalOpen(true);
  }

  function openReviseProposal(prop: RfpProposalDto) {
    const rfp = rfps.find((r) => r.id === prop.rfpId) ?? null;
    setTargetRfp(rfp);
    setEditingProposal(prop);
    setCompanyName(prop.companyName);
    setContactName(prop.contactName);
    setEmail(prop.email);
    setPhone(prop.phone);
    setLicenseNumber(prop.licenseNumber ?? '');
    setExperienceYears(String(prop.experienceYears || 5));
    setCompanyProfile(prop.companyProfile);
    setExecutiveSummary(prop.executiveSummary);
    setTechnicalNotes(prop.technicalProposalNotes);
    setCommercialNotes(prop.commercialProposalNotes);
    setBudgetMajor(String(Math.round(prop.implementationBudgetMinor / 100)));
    setRecurringMajor(String(Math.round(prop.recurringCostMinor / 100)));
    setWeeks(String(prop.deliveryTimelineWeeks));
    setDocumentUrls(prop.documentUrls ?? []);
    setOptions(prop.proposedOptions ?? []);
    setModalOpen(true);
  }

  function addListingOption(listingId: string) {
    const found = listings.find((l) => l.id === listingId);
    if (!found) return;
    setOptions((prev) => [
      ...prev,
      {
        id: `opt_${Date.now()}`,
        propertyListingId: found.id,
        title: found.title,
        location: `${found.locality}, ${found.city}`,
        areaSqFt: found.areaSqFt,
        availabilityDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        proposedPriceMinor: found.transaction === 'Sale' ? found.priceMinor : 0,
        proposedRentMinor: found.transaction !== 'Sale' ? found.priceMinor : 0,
        depositTerms: found.depositMonths ? `${found.depositMonths} months deposit` : '5% security deposit',
        commissionPct: found.transaction === 'Sale' ? 2 : 5,
        leaseOrHandoverTerms: found.transaction === 'Sale' ? 'Transfer ready' : '3-5 year commercial lease',
      },
    ]);
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await apiClient.uploadMediaAssetFile(file, 'floorplan_2d');
        urls.push(res.url);
      }
      setDocumentUrls((prev) => [...prev, ...urls]);
      pushToast({ title: `Uploaded ${urls.length} proposal file(s)`, tone: 'success' });
    } catch (err) {
      pushToast({ title: (err as Error).message || 'Upload failed', tone: 'error' });
    } finally {
      setUploading(false);
    }
  }

  const submitM = useMutation({
    mutationFn: (asDraft: boolean) => {
      if (!targetRfp) throw new Error('Target RFP not found');
      if (!companyName.trim() || !executiveSummary.trim()) {
        throw new Error('Company name and executive summary are required.');
      }
      const payload = {
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim() || undefined,
        experienceYears: Number(experienceYears) || 0,
        companyProfile: companyProfile.trim(),
        executiveSummary: executiveSummary.trim(),
        technicalProposalNotes: technicalNotes.trim(),
        commercialProposalNotes: commercialNotes.trim(),
        implementationBudgetMinor: Math.round((Number(budgetMajor) || 0) * 100),
        recurringCostMinor: Math.round((Number(recurringMajor) || 0) * 100),
        deliveryTimelineWeeks: Number(weeks) || 8,
        capabilities: ['RERA Licensed Brokerage', 'Verified Inventory'],
        documentUrls,
        proposedOptions: options,
        asDraft,
      };
      return editingProposal
        ? apiClient.revisePartnerProposal(targetRfp.id, editingProposal.id, payload)
        : apiClient.submitPartnerProposal(targetRfp.id, payload);
    },
    onSuccess: (saved) => {
      setModalOpen(false);
      void qc.invalidateQueries({ queryKey: ['rfp-my-proposals'] });
      void qc.invalidateQueries({ queryKey: ['rfp-proposals'] });
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      pushToast({
        title: `${saved.status === 'draft' ? 'Saved draft' : 'Proposal submitted'}: ${saved.trackingCode}`,
        tone: 'success',
      });
      setTab('mine');
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  const withdrawM = useMutation({
    mutationFn: (proposalId: string) => apiClient.updateRfpProposalStatus(proposalId, 'withdrawn', 'Withdrawn by respondent'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['rfp-my-proposals'] });
      pushToast({ title: 'Proposal withdrawn', tone: 'info' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Broker & Partner Proposal Desk" />

      <Tabs
        activeId={tab}
        onChange={(next) => setTab(next as typeof tab)}
        items={[
          { id: 'opportunities', label: 'Open RFP Opportunities', badge: openRfps.length },
          { id: 'mine', label: 'My Submitted Proposals', badge: myProposals.length },
        ]}
      />

      {tab === 'opportunities' ? (
        <DataTable
          caption="Published Real Estate RFPs Open for Partner Submissions"
          data={openRfps}
          rowKey={(r) => r.id}
          emptyTitle="No open RFPs"
          emptyDescription="Published opportunities will appear here."
          columns={[
            {
              key: 'title',
              header: 'RFP Opportunity',
              width: 340,
              render: (r) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="font-mono text-[11px] text-[var(--pc-text-muted)]">
                    {r.code} · {RFP_CATEGORY_LABEL[r.category] ?? r.category}
                  </p>
                </div>
              ),
            },
            {
              key: 'budget',
              header: 'Budget Cap',
              width: 130,
              align: 'right',
              render: (r) => (r.budgetCapMinor ? formatMoney(r.budgetCapMinor, r.currency, { style: 'compact' }) : 'Open'),
            },
            { key: 'deadline', header: 'Deadline', width: 110, render: (r) => r.submissionDeadline.slice(0, 10) },
            {
              key: 'status',
              header: 'Status',
              width: 130,
              render: (r) => {
                const m = RFP_STATUS_META[r.status] ?? { label: r.status, tone: 'neutral' };
                return <Badge tone={m.tone}>{m.label}</Badge>;
              },
            },
            {
              key: 'action',
              header: 'Respond',
              width: 160,
              align: 'right',
              render: (r) => {
                const locked = isDeadlineLocked(r.submissionDeadline);
                return locked ? (
                  <Badge tone="neutral">
                    <Lock className="mr-1 h-3 w-3" /> Closed
                  </Badge>
                ) : (
                  <Button size="sm" leftIcon={<Send className="h-3.5 w-3.5" />} onClick={() => openNewProposal(r)}>
                    Submit Proposal
                  </Button>
                );
              },
            },
          ]}
        />
      ) : (
        <DataTable
          caption="My Submissions (Strictly Scoped to Your Organization)"
          data={myProposals}
          rowKey={(p) => p.id}
          emptyTitle="No proposals submitted yet"
          emptyDescription="Respond to an open RFP to track status and revisions."
          columns={[
            {
              key: 'code',
              header: 'Tracking & RFP',
              width: 300,
              render: (p) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.rfpTitle ?? p.rfpId}</p>
                  <p className="font-mono text-[11px] text-[var(--pc-text-muted)]">
                    {p.trackingCode} · Rev {p.revisionNumber ?? 1} · {(p.proposedOptions ?? []).length} property options
                  </p>
                </div>
              ),
            },
            {
              key: 'budget',
              header: 'Proposed Budget',
              width: 130,
              align: 'right',
              render: (p) => formatMoney(p.implementationBudgetMinor, 'AED', { style: 'compact' }),
            },
            { key: 'weeks', header: 'Timeline', width: 95, render: (p) => `${p.deliveryTimelineWeeks} wks` },
            {
              key: 'status',
              header: 'Status',
              width: 145,
              render: (p) => {
                const m = PROPOSAL_STATUS_META[p.status] ?? { label: p.status, tone: 'neutral' };
                return <Badge tone={m.tone}>{m.label}</Badge>;
              },
            },
            {
              key: 'actions',
              header: 'Actions',
              width: 185,
              align: 'right',
              render: (p) => {
                const canEdit = p.status !== 'withdrawn' && p.status !== 'approved' && p.status !== 'rejected';
                return (
                  <div className="flex justify-end gap-1.5">
                    {canEdit && (
                      <>
                        <Button size="sm" variant="outline" leftIcon={<FileEdit className="h-3.5 w-3.5" />} onClick={() => openReviseProposal(p)}>
                          Revise
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => withdrawM.mutate(p.id)}>
                          Withdraw
                        </Button>
                      </>
                    )}
                  </div>
                );
              },
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProposal ? `Revise Proposal — ${editingProposal.trackingCode}` : `Submit Proposal — ${targetRfp?.code ?? ''}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="outline" disabled={submitM.isPending} onClick={() => submitM.mutate(true)}>
              Save Draft
            </Button>
            <Button disabled={submitM.isPending} onClick={() => submitM.mutate(false)}>
              {editingProposal ? 'Submit Revision' : 'Submit Proposal'}
            </Button>
          </>
        }
      >
        <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Agency / Company Name" required>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </FormField>
            <FormField label="RERA / Trade License">
              <Input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
            </FormField>
            <FormField label="Contact Person" required>
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </FormField>
            <FormField label="Email" required>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label="Phone" required>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="Years of Experience">
              <Input type="number" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} />
            </FormField>
          </div>

          <FormField label="Executive Summary" required>
            <Textarea rows={2} value={executiveSummary} onChange={(e) => setExecutiveSummary(e.target.value)} />
          </FormField>

          <div className="rounded-md border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Attach Proposed Property Options ({options.length})</span>
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Link property from inventory"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) addListingOption(e.target.value);
                  }}
                  className="w-56"
                >
                  <option value="">+ Link CRM Inventory Listing</option>
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({l.areaSqFt} sq.ft)
                    </option>
                  ))}
                </Select>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setOptions((prev) => [
                      ...prev,
                      {
                        id: `opt_${Date.now()}`,
                        title: 'Proposed Property Option',
                        location: 'Dubai Marina',
                        areaSqFt: 5000,
                        availabilityDate: '2027-02-01',
                        proposedPriceMinor: 0,
                        proposedRentMinor: 90000000,
                        depositTerms: '5% deposit',
                        commissionPct: 5,
                        leaseOrHandoverTerms: '3-year lease',
                      },
                    ])
                  }
                >
                  Custom Option
                </Button>
              </div>
            </div>
            {options.map((opt, idx) => (
              <div key={opt.id} className="mt-2 grid items-center gap-2 rounded border border-[var(--pc-border)] bg-[var(--pc-surface)] p-2 text-xs sm:grid-cols-12">
                <Input
                  className="sm:col-span-4"
                  value={opt.title}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                />
                <Input
                  className="sm:col-span-3"
                  value={opt.location}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((x, i) => (i === idx ? { ...x, location: e.target.value } : x)))
                  }
                />
                <Input
                  type="number"
                  className="sm:col-span-2"
                  value={String(opt.areaSqFt)}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, areaSqFt: Number(e.target.value) || 0 } : x)),
                    )
                  }
                />
                <Input
                  type="number"
                  className="sm:col-span-2"
                  value={String(opt.commissionPct)}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, commissionPct: Number(e.target.value) || 0 } : x)),
                    )
                  }
                />
                <div className="flex justify-end sm:col-span-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Total / Implementation Bid (Major)">
              <Input type="number" value={budgetMajor} onChange={(e) => setBudgetMajor(e.target.value)} />
            </FormField>
            <FormField label="Annual / Recurring Cost (Major)">
              <Input type="number" value={recurringMajor} onChange={(e) => setRecurringMajor(e.target.value)} />
            </FormField>
            <FormField label="Delivery / Handover (Weeks)">
              <Input type="number" value={weeks} onChange={(e) => setWeeks(e.target.value)} />
            </FormField>
          </div>

          <div className="flex items-center justify-between rounded border border-[var(--pc-border)] px-3 py-2 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--pc-primary)]">
              <UploadCloud className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Attach Floor Plans / Commercial PDF'}
              <input type="file" multiple className="hidden" onChange={(e) => void handleUpload(e.target.files)} />
            </label>
            <span className="text-[var(--pc-text-muted)]">{documentUrls.length} file(s) attached</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
