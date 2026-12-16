import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  StatCard,
  TruncatedTextCell,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import type {
  PaymentTransactionRecord,
  RentInvoiceRecord,
  RentInvoiceStatus,
  RentalLeaseRecord,
} from '@propcrm/api-client';
import { apiClient } from '../../state/appStore';
import { exportToCsv } from '../../components/CrmHelpers';
import { Download, FileText, Home, Plus, Receipt, RefreshCw } from 'lucide-react';

export function RentalDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const dashQuery = useQuery({
    queryKey: ['rental-dashboard'],
    queryFn: () => apiClient.getRentalDashboard(),
  });
  const invoicesQuery = useQuery({
    queryKey: ['rent-invoices'],
    queryFn: () => apiClient.getRentInvoices(),
  });

  const d = dashQuery.data;
  const overdue = (invoicesQuery.data ?? []).filter((i) => i.status === 'overdue');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Rental Portfolio & Recurring Dues"
        subtitle="Active leases, rent collections, security deposits held, and expiring agreement tracking."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ['rental-dashboard'] });
                void queryClient.invalidateQueries({ queryKey: ['rent-invoices'] });
                pushToast({ title: 'Rental ledger metrics refreshed', tone: 'info' });
              }}
            >
              Refresh
            </Button>
            <Button variant="outline" onClick={() => navigate('/rentals/leases')}>
              Leases &amp; Deposits
            </Button>
            <Button size="lg" leftIcon={<FileText className="h-4 w-4" />} onClick={() => navigate('/rentals/invoices')}>
              Invoices &amp; Payments
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Active Leases" value={String(d?.activeLeasesCount ?? 0)} />
        <StatCard
          label="Rent Collected"
          value={formatMinorMoney(d?.rentCollectedMinor ?? 0, 'INR')}
          trend="positive"
        />
        <StatCard
          label="Rent Pending"
          value={formatMinorMoney(d?.rentPendingMinor ?? 0, 'INR')}
        />
        <StatCard
          label="Overdue Invoices"
          value={String(d?.overdueInvoicesCount ?? 0)}
          trend={d && d.overdueInvoicesCount > 0 ? 'negative' : 'neutral'}
        />
        <StatCard label="Expiring Agreements" value={String(d?.expiringSoonCount ?? 0)} />
        <StatCard
          label="Deposits Held"
          value={formatMinorMoney(d?.securityDepositsHeldMinor ?? 0, 'INR')}
        />
      </div>

      <DataTable<RentInvoiceRecord>
        caption="Overdue & attention-required rent invoices"
        data={overdue}
        loading={invoicesQuery.isLoading}
        rowKey={(i) => i.id}
        rowHeightMode="twoLine"
        columns={[
          {
            key: 'inv',
            header: 'Invoice & Tenant',
            width: 280,
            render: (i) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">
                  <span className="font-mono">{i.invoiceNumber}</span> · {i.tenantName}
                </p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {i.propertyTitle} ({i.billingPeriod})
                </p>
              </div>
            ),
          },
          { key: 'due', header: 'Due Date', width: 130, render: (i) => <span className="tabular-nums">{i.dueDate}</span> },
          {
            key: 'bal',
            header: 'Balance Due',
            width: 130,
            align: 'right',
            render: (i) => (
              <span className="font-semibold text-[var(--pc-danger)] tabular-nums">
                {formatMinorMoney(i.balanceMinor, 'INR')}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            width: 110,
            render: (i) => <Badge tone="danger">{i.status}</Badge>,
          },
        ]}
      />
    </div>
  );
}

export function LeasesPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['rental-leases'], queryFn: () => apiClient.getRentalLeases() });

  const [createOpen, setCreateOpen] = useState(false);
  const [tenantName, setTenantName] = useState('');
  const [tenantPhone, setTenantPhone] = useState('+91 ');
  const [propertyTitle, setPropertyTitle] = useState('Indiranagar 100ft Road Corner 3 BHK');
  const [monthlyRentMajor, setMonthlyRentMajor] = useState(75000);
  const [maintenanceMajor, setMaintenanceMajor] = useState(6000);
  const [securityDepositMajor, setSecurityDepositMajor] = useState(450000);
  const [startDate, setStartDate] = useState('2026-12-16');
  const [endDate, setEndDate] = useState('2027-12-15');

  const [moveOutLease, setMoveOutLease] = useState<RentalLeaseRecord | null>(null);
  const [deductionsMajor, setDeductionsMajor] = useState(15000);
  const [renewLease, setRenewLease] = useState<RentalLeaseRecord | null>(null);
  const [renewEndDate, setRenewEndDate] = useState('2028-11-30');

  const handleCreate = async () => {
    if (tenantName.trim().length < 2 || tenantPhone.trim().length < 8) {
      pushToast({ title: 'Enter valid tenant name and phone', tone: 'error' });
      return;
    }
    await apiClient.createRentalLease({
      tenantName,
      tenantPhone,
      propertyId: 'LST-03',
      propertyTitle,
      monthlyRentMajor,
      maintenanceMajor,
      securityDepositMajor,
      startDate,
      endDate,
    });
    await queryClient.invalidateQueries({ queryKey: ['rental-leases'] });
    await queryClient.invalidateQueries({ queryKey: ['rental-dashboard'] });
    setCreateOpen(false);
    setTenantName('');
    pushToast({ title: 'Lease created & RENTAL_DEPOSIT logged in Customer 360', tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Rental Leases & Agreements"
        subtitle="Manage tenant agreements, security deposits, rent revisions, renewals, and move-out deposit settlement."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Lease Agreement
          </Button>
        }
      />

      <DataTable<RentalLeaseRecord>
        caption="Rental agreements"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(l) => l.id}
        rowHeightMode="twoLine"
        rowActions={{
          view: (l) => setRenewLease(l),
          extra: [
            {
              label: 'Settle Move-Out',
              onClick: (l) => {
                if (l.status !== 'moved_out') setMoveOutLease(l);
              },
            },
          ],
        }}
        columns={[
          {
            key: 'tenant',
            header: 'Tenant & Property',
            width: 240,
            render: (l) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{l.tenantName}</p>
                <TruncatedTextCell text={l.propertyTitle} maxLength={32} titleLabel="Property Title" />
              </div>
            ),
          },
          {
            key: 'rent',
            header: 'Rent + Maint.',
            width: 140,
            align: 'right',
            render: (l) => (
              <div className="tabular-nums">
                <p className="text-[13px] font-semibold leading-[18px]">{formatMinorMoney(l.monthlyRentMinor, 'INR')}/mo</p>
                <p className="text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  + {formatMinorMoney(l.maintenanceMinor, 'INR')}
                </p>
              </div>
            ),
          },
          {
            key: 'deposit',
            header: 'Security Deposit',
            width: 130,
            align: 'right',
            render: (l) => (
              <span className="tabular-nums">{formatMinorMoney(l.securityDepositMinor, 'INR')}</span>
            ),
          },
          { key: 'term', header: 'Term', width: 170, render: (l) => <span className="tabular-nums">{l.startDate} → {l.endDate}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (l) => (
              <Badge
                tone={
                  l.status === 'active' || l.status === 'renewed'
                    ? 'success'
                    : l.status === 'expiring_soon'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {l.status}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Rental Lease Agreement"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" onClick={() => void handleCreate()}>
              Create Lease &amp; Log Deposit
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tenant Name" htmlFor="lse-tenant" required>
              <Input id="lse-tenant" value={tenantName} onChange={(e) => setTenantName(e.target.value)} />
            </FormField>
            <FormField label="Tenant Phone" htmlFor="lse-phone" required>
              <Input id="lse-phone" value={tenantPhone} onChange={(e) => setTenantPhone(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Property Title" htmlFor="lse-prop" required>
            <Input id="lse-prop" value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Monthly Rent (₹)" htmlFor="lse-rent" required>
              <Input
                id="lse-rent"
                type="number"
                value={monthlyRentMajor}
                onChange={(e) => setMonthlyRentMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Maintenance (₹)" htmlFor="lse-maint">
              <Input
                id="lse-maint"
                type="number"
                value={maintenanceMajor}
                onChange={(e) => setMaintenanceMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Security Deposit (₹)" htmlFor="lse-dep">
              <Input
                id="lse-dep"
                type="number"
                value={securityDepositMajor}
                onChange={(e) => setSecurityDepositMajor(Number(e.target.value))}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Start Date" htmlFor="lse-start">
              <Input id="lse-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </FormField>
            <FormField label="End Date" htmlFor="lse-end">
              <Input id="lse-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </FormField>
          </div>
        </div>
      </Modal>

      <Drawer
        open={Boolean(renewLease)}
        onClose={() => setRenewLease(null)}
        title="Renew Agreement & Escalate Rent"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenewLease(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (!renewLease) return;
                await apiClient.renewRentalLease(renewLease.id, renewEndDate);
                await queryClient.invalidateQueries({ queryKey: ['rental-leases'] });
                setRenewLease(null);
                pushToast({ title: 'Lease renewed with revised rent', tone: 'success' });
              }}
            >
              Confirm Lease Renewal
            </Button>
          </>
        }
      >
        {renewLease ? (
          <div className="space-y-4">
            <p className="text-[14px] font-semibold text-[var(--pc-text)]">
              {renewLease.tenantName} — {renewLease.propertyTitle}
            </p>
            <p className="text-[13px] text-[var(--pc-text-secondary)]">
              Applies configured {renewLease.escalationPercent}% escalation to current monthly rent of{' '}
              {formatMinorMoney(renewLease.monthlyRentMinor, 'INR')}.
            </p>
            <FormField label="New Agreement End Date" htmlFor="ren-end">
              <Input id="ren-end" type="date" value={renewEndDate} onChange={(e) => setRenewEndDate(e.target.value)} />
            </FormField>
          </div>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(moveOutLease)}
        onClose={() => setMoveOutLease(null)}
        title="Move-Out & Deposit Settlement"
        footer={
          <>
            <Button variant="ghost" onClick={() => setMoveOutLease(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              leftIcon={<Home className="h-4 w-4" />}
              onClick={async () => {
                if (!moveOutLease) return;
                await apiClient.moveOutRentalLease(
                  moveOutLease.id,
                  new Date().toISOString().slice(0, 10),
                  deductionsMajor,
                );
                await queryClient.invalidateQueries({ queryKey: ['rental-leases'] });
                await queryClient.invalidateQueries({ queryKey: ['rental-dashboard'] });
                setMoveOutLease(null);
                pushToast({ title: 'Move-out completed & REFUND settled in ledger', tone: 'success' });
              }}
            >
              Complete Move-Out &amp; Settle Deposit
            </Button>
          </>
        }
      >
        {moveOutLease ? (
          <div className="space-y-4">
            <p className="text-[14px] font-semibold text-[var(--pc-text)]">
              {moveOutLease.tenantName} — Held Deposit: {formatMinorMoney(moveOutLease.securityDepositMinor, 'INR')}
            </p>
            <FormField label="Painting / Damage Deductions (₹)" htmlFor="mo-ded">
              <Input
                id="mo-ded"
                type="number"
                value={deductionsMajor}
                onChange={(e) => setDeductionsMajor(Number(e.target.value))}
              />
            </FormField>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

export function RentInvoicesPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const leasesQuery = useQuery({ queryKey: ['rental-leases'], queryFn: () => apiClient.getRentalLeases() });
  const invoicesQuery = useQuery({ queryKey: ['rent-invoices'], queryFn: () => apiClient.getRentInvoices() });
  const txnsQuery = useQuery({
    queryKey: ['payment-transactions'],
    queryFn: () => apiClient.getPaymentTransactions(),
  });

  const [search, setSearch] = useState('');
  const [statusChip, setStatusChip] = useState('all');

  const [genOpen, setGenOpen] = useState(false);
  const [selectedLeaseId, setSelectedLeaseId] = useState('');
  const [billingPeriod, setBillingPeriod] = useState('Jan 2027');
  const [dueDate, setDueDate] = useState('2027-01-05');
  const [otherChargesMajor, setOtherChargesMajor] = useState(0);
  const [taxMajor, setTaxMajor] = useState(0);
  const [discountMajor, setDiscountMajor] = useState(0);
  const [lateFeeMajor, setLateFeeMajor] = useState(0);
  const [initialStatus, setInitialStatus] = useState<RentInvoiceStatus>('issued');

  const [viewInvoice, setViewInvoice] = useState<RentInvoiceRecord | null>(null);
  const [payInvoice, setPayInvoice] = useState<RentInvoiceRecord | null>(null);
  const [payAmountMajor, setPayAmountMajor] = useState(25000);
  const [payChannel, setPayChannel] = useState<'UPI' | 'MANUAL_BANK' | 'CHEQUE' | 'GATEWAY'>('UPI');
  const [payPurpose, setPayPurpose] = useState<'MONTHLY_RENT' | 'MAINTENANCE' | 'ADJUSTMENT'>('MONTHLY_RENT');
  const [payRef, setPayRef] = useState('UPI-RENT-9910');

  const leases = useMemo(() => leasesQuery.data ?? [], [leasesQuery.data]);
  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data]);
  const activeLeaseForGen = leases.find((l) => l.id === (selectedLeaseId || leases[0]?.id));
  const previewTotalMinor =
    (activeLeaseForGen?.monthlyRentMinor ?? 0) +
    (activeLeaseForGen?.maintenanceMinor ?? 0) +
    Math.round((otherChargesMajor + taxMajor + lateFeeMajor - discountMajor) * 100);

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        if (statusChip !== 'all' && inv.status !== statusChip) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.tenantName.toLowerCase().includes(q) ||
          inv.billingPeriod.toLowerCase().includes(q) ||
          inv.propertyTitle.toLowerCase().includes(q)
        );
      }),
    [invoices, search, statusChip],
  );

  const openPayDrawer = (inv: RentInvoiceRecord) => {
    setPayInvoice(inv);
    setPayAmountMajor(Math.max(1000, Math.round(inv.balanceMinor / 100)));
    setPayPurpose('MONTHLY_RENT');
    setPayRef(`UPI-RENT-${Date.now().toString().slice(-4)}`);
  };

  const statusTone = (status: RentInvoiceStatus) => {
    if (status === 'paid') return 'success';
    if (status === 'overdue' || status === 'cancelled') return 'danger';
    if (status === 'partially_paid' || status === 'adjusted') return 'warning';
    return 'info';
  };

  const invoicePayments: PaymentTransactionRecord[] = (txnsQuery.data ?? []).filter(
    (t) => viewInvoice && t.rentInvoiceId === viewInvoice.id,
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Rent Invoices & Collections"
        subtitle="Generate recurring monthly invoices (rent, maintenance, tax, late fee) and record verified payments & receipts."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leftIcon={<Receipt className="h-4 w-4" />}
              onClick={() => {
                const unpaid =
                  invoices.find((i) => i.balanceMinor > 0 && i.status !== 'cancelled') ?? invoices[0];
                if (unpaid) {
                  openPayDrawer(unpaid);
                } else {
                  pushToast({ title: 'Generate an invoice first to record payment', tone: 'info' });
                }
              }}
            >
              Record Payment
            </Button>
            <Button size="lg" leftIcon={<FileText className="h-4 w-4" />} onClick={() => setGenOpen(true)}>
              Generate Monthly Invoice
            </Button>
          </div>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice #, tenant, property, or billing month..."
        chips={[
          { id: 'all', label: 'All', count: invoices.length },
          { id: 'overdue', label: 'Overdue', count: invoices.filter((i) => i.status === 'overdue').length },
          { id: 'issued', label: 'Issued', count: invoices.filter((i) => i.status === 'issued').length },
          { id: 'partially_paid', label: 'Partially Paid', count: invoices.filter((i) => i.status === 'partially_paid').length },
          { id: 'paid', label: 'Paid', count: invoices.filter((i) => i.status === 'paid').length },
          { id: 'draft', label: 'Draft', count: invoices.filter((i) => i.status === 'draft').length },
        ]}
        activeChipId={statusChip}
        onChipSelect={setStatusChip}
        onReset={() => {
          setSearch('');
          setStatusChip('all');
        }}
      />

      <DataTable<RentInvoiceRecord>
        caption="Recurring rent invoices"
        data={filteredInvoices}
        loading={invoicesQuery.isLoading}
        rowKey={(i) => i.id}
        rowHeightMode="twoLine"
        onRowClick={(i) => setViewInvoice(i)}
        onExportCsv={() => {
          exportToCsv(
            'propcrm-rent-invoices.csv',
            filteredInvoices.map((i) => ({
              invoiceNumber: i.invoiceNumber,
              tenant: i.tenantName,
              period: i.billingPeriod,
              totalINR: i.totalMinor / 100,
              paidINR: i.paidMinor / 100,
              balanceINR: i.balanceMinor / 100,
              dueDate: i.dueDate,
              status: i.status,
            })),
          );
          pushToast({ title: 'Rent invoices CSV exported', tone: 'success' });
        }}
        rowActions={{
          view: (i) => setViewInvoice(i),
          extra: [
            {
              label: 'Record Payment',
              onClick: (i) => {
                if (i.balanceMinor > 0 && i.status !== 'cancelled') {
                  openPayDrawer(i);
                } else {
                  setViewInvoice(i);
                }
              },
            },
            {
              label: 'Issue Draft Invoice',
              onClick: async (i) => {
                if (i.status !== 'draft') return;
                await apiClient.updateRentInvoiceStatus(i.id, 'issued');
                await queryClient.invalidateQueries({ queryKey: ['rent-invoices'] });
                pushToast({ title: `${i.invoiceNumber} issued to tenant`, tone: 'success' });
              },
            },
            {
              label: 'Mark Overdue',
              danger: true,
              onClick: async (i) => {
                await apiClient.updateRentInvoiceStatus(i.id, 'overdue');
                await queryClient.invalidateQueries({ queryKey: ['rent-invoices'] });
                pushToast({ title: `${i.invoiceNumber} flagged overdue`, tone: 'warning' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'num',
            header: 'Invoice & Period',
            width: 240,
            render: (i) => (
              <div className="min-w-0">
                <CrmTextLink onClick={() => setViewInvoice(i)} className="font-mono">
                  {i.invoiceNumber}
                </CrmTextLink>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {i.tenantName} · {i.billingPeriod}
                </p>
              </div>
            ),
          },
          {
            key: 'total',
            header: 'Total (Rent+Maint)',
            width: 140,
            align: 'right',
            render: (i) => <span className="tabular-nums">{formatMinorMoney(i.totalMinor, 'INR')}</span>,
          },
          {
            key: 'paid',
            header: 'Paid',
            width: 110,
            align: 'right',
            render: (i) => (
              <span className="text-[var(--pc-success)] tabular-nums">
                {formatMinorMoney(i.paidMinor, 'INR')}
              </span>
            ),
          },
          {
            key: 'bal',
            header: 'Balance Due',
            width: 120,
            align: 'right',
            render: (i) => (
              <span className="font-semibold tabular-nums">{formatMinorMoney(i.balanceMinor, 'INR')}</span>
            ),
          },
          { key: 'due', header: 'Due Date', width: 120, render: (i) => <span className="tabular-nums">{i.dueDate}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (i) => <Badge tone={statusTone(i.status)}>{i.status}</Badge>,
          },
        ]}
      />

      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Recurring Rent Invoice"
        description="Calculates base rent, maintenance, optional GST/charges, discounts, and late fee from lease terms."
        footer={
          <>
            <Button variant="ghost" onClick={() => setGenOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                const targetLeaseId = selectedLeaseId || leases[0]?.id;
                if (!targetLeaseId) return;
                await apiClient.generateRentInvoice(targetLeaseId, {
                  billingPeriod,
                  dueDate,
                  otherChargesMajor,
                  taxMajor,
                  discountMajor,
                  lateFeeMajor,
                  initialStatus,
                });
                await queryClient.invalidateQueries({ queryKey: ['rent-invoices'] });
                await queryClient.invalidateQueries({ queryKey: ['rental-dashboard'] });
                setGenOpen(false);
                pushToast({ title: `Rent invoice generated (${initialStatus})`, tone: 'success' });
              }}
            >
              Generate Invoice
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Lease Agreement" htmlFor="inv-lease" required>
            <Select
              id="inv-lease"
              value={selectedLeaseId || leases[0]?.id || ''}
              onChange={(e) => setSelectedLeaseId(e.target.value)}
            >
              {leases.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.tenantName} — {l.propertyTitle} ({formatMinorMoney(l.monthlyRentMinor, 'INR')}/mo)
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Billing Period" htmlFor="inv-period" required>
              <Input id="inv-period" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} />
            </FormField>
            <FormField label="Due Date" htmlFor="inv-due" required>
              <Input id="inv-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </FormField>
            <FormField label="Initial Status" htmlFor="inv-status">
              <Select
                id="inv-status"
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as RentInvoiceStatus)}
              >
                <option value="issued">Issued (Ready to Pay)</option>
                <option value="draft">Draft (Hold Review)</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <FormField label="Other Charges (₹)" htmlFor="inv-other">
              <Input
                id="inv-other"
                type="number"
                value={otherChargesMajor}
                onChange={(e) => setOtherChargesMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Tax / GST (₹)" htmlFor="inv-tax">
              <Input id="inv-tax" type="number" value={taxMajor} onChange={(e) => setTaxMajor(Number(e.target.value))} />
            </FormField>
            <FormField label="Late Fee (₹)" htmlFor="inv-late">
              <Input
                id="inv-late"
                type="number"
                value={lateFeeMajor}
                onChange={(e) => setLateFeeMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Discount (₹)" htmlFor="inv-disc">
              <Input
                id="inv-disc"
                type="number"
                value={discountMajor}
                onChange={(e) => setDiscountMajor(Number(e.target.value))}
              />
            </FormField>
          </div>
          <div className="flex items-center justify-between rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-4 py-3 text-sm">
            <span className="text-[var(--pc-text-secondary)]">Calculated Invoice Total</span>
            <span className="text-[16px] font-semibold tabular-nums text-[var(--pc-primary)]">
              {formatMinorMoney(Math.max(0, previewTotalMinor), 'INR')}
            </span>
          </div>
        </div>
      </Modal>

      <Drawer
        open={Boolean(viewInvoice)}
        onClose={() => setViewInvoice(null)}
        size="lg"
        title={viewInvoice ? `Invoice ${viewInvoice.invoiceNumber}` : 'Rent Invoice'}
        description={viewInvoice ? `${viewInvoice.tenantName} · ${viewInvoice.propertyTitle}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setViewInvoice(null)}>
              Close
            </Button>
            {viewInvoice ? (
              <Button
                variant="outline"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => {
                  exportToCsv(`${viewInvoice.invoiceNumber}.csv`, [
                    {
                      invoiceNumber: viewInvoice.invoiceNumber,
                      tenant: viewInvoice.tenantName,
                      property: viewInvoice.propertyTitle,
                      billingPeriod: viewInvoice.billingPeriod,
                      rentINR: viewInvoice.rentMinor / 100,
                      maintenanceINR: viewInvoice.maintenanceMinor / 100,
                      otherChargesINR: viewInvoice.otherChargesMinor / 100,
                      taxINR: viewInvoice.taxMinor / 100,
                      lateFeeINR: viewInvoice.lateFeeMinor / 100,
                      totalINR: viewInvoice.totalMinor / 100,
                      paidINR: viewInvoice.paidMinor / 100,
                      balanceINR: viewInvoice.balanceMinor / 100,
                      dueDate: viewInvoice.dueDate,
                      status: viewInvoice.status,
                    },
                  ]);
                  pushToast({ title: `Exported ${viewInvoice.invoiceNumber}`, tone: 'success' });
                }}
              >
                Download Statement
              </Button>
            ) : null}
            {viewInvoice && viewInvoice.balanceMinor > 0 && viewInvoice.status !== 'cancelled' ? (
              <Button
                size="lg"
                leftIcon={<Receipt className="h-4 w-4" />}
                onClick={() => {
                  const target = viewInvoice;
                  setViewInvoice(null);
                  openPayDrawer(target);
                }}
              >
                Record Payment
              </Button>
            ) : null}
          </>
        }
      >
        {viewInvoice ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[var(--pc-text-secondary)]">
                Period: {viewInvoice.billingPeriod} · Due {viewInvoice.dueDate}
              </span>
              <Badge tone={statusTone(viewInvoice.status)}>{viewInvoice.status}</Badge>
            </div>
            <div className="divide-y divide-[var(--pc-border)] rounded-[8px] border border-[var(--pc-border)] px-4">
              <div className="flex justify-between py-2 text-[13px]">
                <span className="text-[var(--pc-text-secondary)]">Base Monthly Rent</span>
                <span className="tabular-nums">{formatMinorMoney(viewInvoice.rentMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between py-2 text-[13px]">
                <span className="text-[var(--pc-text-secondary)]">Society Maintenance</span>
                <span className="tabular-nums">{formatMinorMoney(viewInvoice.maintenanceMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between py-2 text-[13px]">
                <span className="text-[var(--pc-text-secondary)]">Other Charges &amp; Tax</span>
                <span className="tabular-nums">
                  {formatMinorMoney(viewInvoice.otherChargesMinor + viewInvoice.taxMinor, 'INR')}
                </span>
              </div>
              <div className="flex justify-between py-2 text-[13px]">
                <span className="text-[var(--pc-text-secondary)]">Late Fee</span>
                <span className="tabular-nums">{formatMinorMoney(viewInvoice.lateFeeMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between py-2 text-[13px] font-semibold">
                <span>Invoice Total</span>
                <span className="tabular-nums">{formatMinorMoney(viewInvoice.totalMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between py-2 text-[13px]">
                <span className="text-[var(--pc-success)]">Paid to Date</span>
                <span className="font-medium tabular-nums text-[var(--pc-success)]">
                  {formatMinorMoney(viewInvoice.paidMinor, 'INR')}
                </span>
              </div>
              <div className="flex justify-between py-2.5 text-[14px] font-semibold">
                <span>Balance Due</span>
                <span className="tabular-nums text-[var(--pc-primary)]">
                  {formatMinorMoney(viewInvoice.balanceMinor, 'INR')}
                </span>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-[var(--pc-text)]">
                Linked Payment Receipts ({invoicePayments.length})
              </h3>
              {invoicePayments.length === 0 ? (
                <p className="rounded-[6px] border border-[var(--pc-border)] p-3 text-[12px] text-[var(--pc-text-muted)]">
                  No verified receipts recorded against this invoice yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--pc-border)] rounded-[8px] border border-[var(--pc-border)]">
                  {invoicePayments.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between px-3 py-2 text-[12px]">
                      <div>
                        <p className="font-mono font-medium">{tx.receiptNumber}</p>
                        <p className="text-[var(--pc-text-muted)]">
                          {tx.channel} · {tx.referenceNo} · {tx.paidAt}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[var(--pc-success)]">
                        {formatMinorMoney(tx.amountMinor, 'INR')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        title={`Record Rent Receipt — ${payInvoice?.invoiceNumber ?? ''}`}
        description={payInvoice ? `${payInvoice.tenantName} · ${payInvoice.billingPeriod}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPayInvoice(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (!payInvoice || payAmountMajor <= 0 || !payRef.trim()) {
                  pushToast({ title: 'Enter valid amount and UTR/payment reference', tone: 'error' });
                  return;
                }
                await apiClient.recordRentPayment(payInvoice.id, {
                  amountMajor: payAmountMajor,
                  channel: payChannel,
                  purpose: payPurpose,
                  referenceNo: payRef.trim(),
                });
                await Promise.all([
                  queryClient.invalidateQueries({ queryKey: ['rent-invoices'] }),
                  queryClient.invalidateQueries({ queryKey: ['rental-dashboard'] }),
                  queryClient.invalidateQueries({ queryKey: ['payment-transactions'] }),
                ]);
                setPayInvoice(null);
                pushToast({
                  title: `${payPurpose} payment verified & receipt issued`,
                  tone: 'success',
                });
              }}
            >
              Verify &amp; Post Payment
            </Button>
          </>
        }
      >
        {payInvoice ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 py-2.5 text-[13px]">
              <span className="text-[var(--pc-text-secondary)]">Outstanding Balance Due</span>
              <span className="font-semibold tabular-nums text-[var(--pc-danger)]">
                {formatMinorMoney(payInvoice.balanceMinor, 'INR')}
              </span>
            </div>
            <FormField label="Payment Amount (₹)" htmlFor="rpay-amt" required>
              <Input
                id="rpay-amt"
                type="number"
                value={payAmountMajor}
                onChange={(e) => setPayAmountMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Payment Purpose" htmlFor="rpay-purpose" required>
              <Select
                id="rpay-purpose"
                value={payPurpose}
                onChange={(e) => setPayPurpose(e.target.value as typeof payPurpose)}
              >
                <option value="MONTHLY_RENT">Monthly Rent (MONTHLY_RENT)</option>
                <option value="MAINTENANCE">Maintenance Charges</option>
                <option value="ADJUSTMENT">Credit Adjustment</option>
              </Select>
            </FormField>
            <FormField label="Payment Channel" htmlFor="rpay-channel" required>
              <Select
                id="rpay-channel"
                value={payChannel}
                onChange={(e) => setPayChannel(e.target.value as typeof payChannel)}
              >
                <option value="UPI">UPI</option>
                <option value="MANUAL_BANK">Manual Bank Transfer (NEFT/RTGS)</option>
                <option value="CHEQUE">Cheque</option>
                <option value="GATEWAY">Online Gateway (Verified)</option>
              </Select>
            </FormField>
            <FormField label="Transaction / UTR Reference" htmlFor="rpay-ref" required>
              <Input
                id="rpay-ref"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                className="font-mono"
              />
            </FormField>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
