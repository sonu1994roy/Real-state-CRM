import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  DataTable,
  FormField,
  Input,
  Modal,
  PageHeader,
  TruncatedTextCell,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import type {
  CommissionRecord,
  PartnerLeadRecord,
  PartnerRecord,
  PayoutRecord,
} from '@propcrm/api-client';
import { CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function BrokersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['partners'], queryFn: () => apiClient.getPartners() });
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [reraNo, setReraNo] = useState('A51800049210');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Channel Partners & Brokers"
        subtitle="Partner KYC verification, RERA agent registration numbers, and commission slabs."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Broker
          </Button>
        }
      />

      <DataTable<PartnerRecord>
        caption="Channel partners"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(p) => p.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Toggle KYC Approval',
              onClick: async (p) => {
                const next = p.kycStatus === 'approved' ? 'rejected' : 'approved';
                await apiClient.updatePartner(p.id, { kycStatus: next });
                await queryClient.invalidateQueries({ queryKey: ['partners'] });
                pushToast({ title: `${p.companyName} KYC set to ${next}`, tone: 'info' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'comp',
            header: 'Partner Firm',
            width: 240,
            render: (p) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{p.companyName}</p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {p.contactName} · {p.phone}
                </p>
              </div>
            ),
          },
          { key: 'rera', header: 'RERA Agent ID', width: 150, render: (p) => <span className="font-mono text-[12px]">{p.reraAgentNumber}</span> },
          { key: 'slab', header: 'Commission Slab', width: 130, render: (p) => p.commissionSlab },
          { key: 'deals', header: 'Closed Deals', width: 100, align: 'right', render: (p) => <span className="tabular-nums">{p.closedDealsCount}</span> },
          {
            key: 'kyc',
            header: 'KYC',
            width: 110,
            render: (p) => (
              <Badge tone={p.kycStatus === 'approved' ? 'success' : p.kycStatus === 'pending' ? 'warning' : 'danger'}>
                {p.kycStatus}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Onboard Channel Partner / Broker"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.createPartner({
                  companyName: companyName.trim() || 'Prime Partner Realty',
                  contactName: contactName.trim() || 'Broker Principal',
                  phone,
                  reraAgentNumber: reraNo,
                  kycStatus: 'pending',
                  activeLeadsCount: 0,
                  closedDealsCount: 0,
                  commissionSlab: '2.0% Base',
                });
                await queryClient.invalidateQueries({ queryKey: ['partners'] });
                setOpen(false);
                setCompanyName('');
                pushToast({ title: 'Partner queued for KYC approval', tone: 'success' });
              }}
            >
              Add Broker
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Firm / Agency Name" required className="sm:col-span-2">
            <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Prime Partner Realty" />
          </FormField>
          <FormField label="Principal Broker Name" required>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Broker Principal" />
          </FormField>
          <FormField label="Phone" required>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </FormField>
          <FormField label="RERA Agent Number" className="sm:col-span-2">
            <Input value={reraNo} onChange={(e) => setReraNo(e.target.value)} className="font-mono" />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function PartnerLeadsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['partner-leads'], queryFn: () => apiClient.getPartnerLeads() });
  const [open, setOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('+91 ');
  const [projectName, setProjectName] = useState('Apex Horizon Towers');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Partner Leads & 90-Day Protection"
        subtitle="Lead registration protection windows and automatic duplicate conflict resolution."
        actions={
          <Button size="lg" leftIcon={<ShieldCheck className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Register Partner Lead
          </Button>
        }
      />

      <DataTable<PartnerLeadRecord>
        caption="Partner protected leads"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(l) => l.id}
        rowHeightMode="twoLine"
        columns={[
          {
            key: 'buyer',
            header: 'Buyer & Partner',
            width: 260,
            render: (l) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{l.buyerName}</p>
                <TruncatedTextCell text={`Partner: ${l.partnerName} · ${l.projectName}`} maxLength={36} titleLabel="Partner Lead" />
              </div>
            ),
          },
          { key: 'reg', header: 'Registered', width: 130, render: (l) => <span className="tabular-nums">{l.registeredAt}</span> },
          { key: 'exp', header: 'Protected Until', width: 130, render: (l) => <span className="tabular-nums">{l.protectionExpiresAt}</span> },
          {
            key: 'conflict',
            header: 'Conflict Check',
            width: 130,
            render: (l) => (
              <Badge tone={l.conflictStatus === 'protected' ? 'success' : 'danger'}>
                {l.conflictStatus}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Register Partner Buyer (90-Day Lock)"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                const norm = buyerPhone.replace(/\s+/g, '');
                const dup = (query.data ?? []).some((x) => x.buyerPhone.replace(/\s+/g, '') === norm);
                await apiClient.createPartnerLead({
                  partnerName: 'BridgeCapital Realty',
                  buyerName: buyerName.trim() || 'Partner Buyer',
                  buyerPhone,
                  projectName,
                  registeredAt: new Date().toISOString().slice(0, 10),
                  protectionExpiresAt: '2027-03-16',
                  conflictStatus: dup ? 'conflict_review' : 'protected',
                  stage: 'Site Visit',
                });
                await queryClient.invalidateQueries({ queryKey: ['partner-leads'] });
                setOpen(false);
                setBuyerName('');
                pushToast({
                  title: dup ? 'Duplicate phone flagged for conflict review' : '90-day partner protection active',
                  tone: dup ? 'warning' : 'success',
                });
              }}
            >
              Register &amp; Protect
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Buyer Name" required>
            <Input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Partner Buyer" />
          </FormField>
          <FormField label="Buyer Phone" required>
            <Input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} />
          </FormField>
          <FormField label="Project" className="sm:col-span-2">
            <Input value={projectName} onChange={(e) => setProjectName(e.target.value)} />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function CommissionsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['commissions'], queryFn: () => apiClient.getCommissions() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Partner Commissions"
        subtitle="Accrued commissions from closed bookings with 5% TDS calculation."
        actions={
          <Button
            size="lg"
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={async () => {
              const accrued = (query.data ?? []).find((c) => c.status === 'accrued');
              if (accrued) {
                await apiClient.updateCommission(accrued.id, { status: 'approved' });
                await queryClient.invalidateQueries({ queryKey: ['commissions'] });
                pushToast({ title: `Approved commission for ${accrued.partnerName}`, tone: 'success' });
              }
            }}
          >
            Approve Pending Commission
          </Button>
        }
      />

      <DataTable<CommissionRecord>
        caption="Commissions"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(c) => c.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Approve Commission',
              onClick: async (c) => {
                if (c.status !== 'accrued') return;
                await apiClient.updateCommission(c.id, { status: 'approved' });
                await queryClient.invalidateQueries({ queryKey: ['commissions'] });
                pushToast({ title: `${c.id} approved for payout`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'partner',
            header: 'Partner & Booking',
            width: 250,
            render: (c) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{c.partnerName}</p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {c.bookingId} · {c.projectName} ({c.ratePercent}%)
                </p>
              </div>
            ),
          },
          { key: 'gross', header: 'Gross', width: 115, align: 'right', render: (c) => <span className="tabular-nums">{formatMinorMoney(c.grossCommissionMinor, 'INR')}</span> },
          { key: 'tds', header: 'TDS (5%)', width: 110, align: 'right', render: (c) => <span className="tabular-nums">{formatMinorMoney(c.tdsMinor, 'INR')}</span> },
          { key: 'net', header: 'Net Payable', width: 120, align: 'right', render: (c) => <span className="font-semibold tabular-nums">{formatMinorMoney(c.netPayableMinor, 'INR')}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 110,
            render: (c) => <Badge tone={c.status === 'paid' ? 'success' : 'primary'}>{c.status}</Badge>,
          },
        ]}
      />
    </div>
  );
}

export function PayoutsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['payouts'], queryFn: () => apiClient.getPayouts() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Partner Payouts"
        subtitle="Invoice verification, TDS deduction, and payout disbursement queue."
        actions={
          <Button
            size="lg"
            onClick={async () => {
              const first = (query.data ?? []).find((p) => p.status !== 'disbursed');
              if (first) {
                await apiClient.updatePayout(first.id, { status: 'disbursed' });
                await queryClient.invalidateQueries({ queryKey: ['payouts'] });
                pushToast({ title: `Disbursed ${first.invoiceNumber}`, tone: 'success' });
              }
            }}
          >
            Disburse Next Payout
          </Button>
        }
      />

      <DataTable<PayoutRecord>
        caption="Partner payouts"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(p) => p.id}
        rowActions={{
          extra: [
            {
              label: 'Mark Paid',
              onClick: async (p) => {
                if (p.status === 'disbursed') return;
                await apiClient.updatePayout(p.id, { status: 'disbursed' });
                await queryClient.invalidateQueries({ queryKey: ['payouts'] });
                pushToast({ title: `Payout ${p.invoiceNumber} marked disbursed`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          { key: 'inv', header: 'Invoice #', width: 140, render: (p) => <span className="font-mono text-[12px]">{p.invoiceNumber}</span> },
          { key: 'partner', header: 'Partner', width: 220, render: (p) => <span className="font-medium">{p.partnerName}</span> },
          { key: 'net', header: 'Net Amount', width: 130, align: 'right', render: (p) => <span className="font-semibold tabular-nums">{formatMinorMoney(p.netMinor, 'INR')}</span> },
          { key: 'date', header: 'Scheduled', width: 130, render: (p) => <span className="tabular-nums">{p.scheduledDate}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 110,
            render: (p) => <Badge tone={p.status === 'disbursed' ? 'success' : 'warning'}>{p.status}</Badge>,
          },
        ]}
      />
    </div>
  );
}
