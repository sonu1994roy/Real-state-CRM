import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CrmTextLink,
  DataTable,
  Drawer,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Stepper,
  TruncatedTextCell,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import type {
  BookingRecord,
  CollectionRecord,
  CostSheetRecord,
  HandoverRecord,
  PaymentTransactionRecord,
  RefundRecord,
  SupportTicketRecord,
} from '@propcrm/api-client';
import { Download, FileSpreadsheet, LifeBuoy, Plus, Receipt } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { ConfirmDialog, exportToCsv } from '../../components/CrmHelpers';

export function BookingsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['bookings'], queryFn: () => apiClient.getBookings() });
  const unitsQuery = useQuery({ queryKey: ['units'], queryFn: () => apiClient.getUnits() });

  const [createOpen, setCreateOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [unitId, setUnitId] = useState('');
  const [totalValueMajor, setTotalValueMajor] = useState(18200000);
  const [discountPercent, setDiscountPercent] = useState(1);
  const [tokenPaidMajor, setTokenPaidMajor] = useState(1000000);

  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('Home loan sanction delayed');

  const availableUnits = (unitsQuery.data ?? []).filter(
    (u) => u.status === 'available' || u.status === 'held',
  );

  const handleCreate = async () => {
    if (customerName.trim().length < 2) {
      pushToast({ title: 'Customer name is required', tone: 'error' });
      return;
    }
    const chosenUnit =
      availableUnits.find((u) => u.id === unitId) ?? availableUnits[0];
    if (!chosenUnit) {
      pushToast({ title: 'No available unit to book', tone: 'error' });
      return;
    }
    const created = await apiClient.createBooking({
      leadId: 'LD-1001',
      customerName: customerName.trim(),
      unitId: chosenUnit.id,
      unitLabel: `${chosenUnit.tower} · ${chosenUnit.unitNumber}`,
      projectName: chosenUnit.projectName,
      totalValueMinor: Math.round(totalValueMajor * 100 * (1 - discountPercent / 100)),
      discountPercent,
      tokenPaidMinor: Math.round(tokenPaidMajor * 100),
      stage: tokenPaidMajor > 0 ? 'token_received' : 'booking_requested',
    });
    await apiClient.updateUnitStatus(chosenUnit.id, 'booked', customerName.trim());
    if (tokenPaidMajor > 0) {
      await apiClient.recordSalePayment(created.id, {
        purpose: 'SALE_TOKEN',
        channel: 'MANUAL_BANK',
        amountMajor: tokenPaidMajor,
        referenceNo: `TOK-${created.id}`,
        notes: `Token allotment for ${chosenUnit.unitNumber}`,
      });
    }
    await queryClient.invalidateQueries({ queryKey: ['bookings'] });
    await queryClient.invalidateQueries({ queryKey: ['units'] });
    setCreateOpen(false);
    setCustomerName('');
    pushToast({
      title: `Booking ${created.id} created & ${chosenUnit.unitNumber} locked`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Bookings"
        subtitle="Atomic unit locks, discount approval tiers, token receipts, and cancellation inventory return."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Booking
          </Button>
        }
      />

      <div className="rounded-[var(--pc-radius-card)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
        <Stepper
          currentStepIndex={2}
          steps={[
            { id: '1', label: 'Unit Hold' },
            { id: '2', label: 'Cost Sheet' },
            { id: '3', label: 'Token Payment' },
            { id: '4', label: 'Agreement & Schedule' },
            { id: '5', label: 'Handover' },
          ]}
        />
      </div>

      <DataTable<BookingRecord>
        caption="Active sales bookings"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(b) => b.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Advance Stage',
              onClick: async (b) => {
                if (b.stage === 'cancelled') return;
                const nextStage =
                  b.stage === 'booking_requested'
                    ? 'approved'
                    : b.stage === 'approved'
                      ? 'token_received'
                      : b.stage === 'token_received'
                        ? 'agreement'
                        : 'handover';
                await apiClient.updateBooking(b.id, { stage: nextStage });
                await queryClient.invalidateQueries({ queryKey: ['bookings'] });
                pushToast({ title: `${b.id} advanced to ${nextStage}`, tone: 'success' });
              },
            },
            {
              label: 'Cancel Booking',
              danger: true,
              onClick: (b) => {
                if (b.stage !== 'cancelled') setCancelTarget(b);
              },
            },
          ],
        }}
        columns={[
          {
            key: 'cust',
            header: 'Customer & Unit',
            width: 240,
            render: (b) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">
                  {b.customerName} · {b.unitLabel}
                </p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {b.projectName} · Booked {b.bookedAt}
                </p>
              </div>
            ),
          },
          {
            key: 'val',
            header: 'Consideration',
            width: 130,
            align: 'right',
            render: (b) => (
              <span className="font-semibold tabular-nums">
                {formatMinorMoney(b.totalValueMinor, 'INR')}
              </span>
            ),
          },
          {
            key: 'tok',
            header: 'Token Paid',
            width: 120,
            align: 'right',
            render: (b) => (
              <span className="tabular-nums">{formatMinorMoney(b.tokenPaidMinor, 'INR')}</span>
            ),
          },
          {
            key: 'disc',
            header: 'Discount',
            width: 90,
            align: 'right',
            render: (b) => <span className="tabular-nums">{b.discountPercent}%</span>,
          },
          {
            key: 'stage',
            header: 'Lifecycle Stage',
            width: 140,
            render: (b) => (
              <Badge tone={b.stage === 'cancelled' ? 'danger' : 'primary'}>{b.stage}</Badge>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Sales Booking"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" onClick={() => void handleCreate()}>
              Lock Unit &amp; Confirm Booking
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Applicant / Buyer Name" htmlFor="bkg-cust" required>
            <Input
              id="bkg-cust"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rohan Sharma"
            />
          </FormField>
          <FormField label="Available / Held Unit" htmlFor="bkg-unit" required>
            <Select
              id="bkg-unit"
              value={unitId || availableUnits[0]?.id || ''}
              onChange={(e) => {
                const chosen = availableUnits.find((u) => u.id === e.target.value);
                setUnitId(e.target.value);
                if (chosen) setTotalValueMajor(Math.round(chosen.basePriceMinor / 100));
              }}
            >
              {availableUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.projectName} · {u.unitNumber} ({u.configuration} · {u.status})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Base Consideration (₹)" htmlFor="bkg-val">
              <Input
                id="bkg-val"
                type="number"
                value={totalValueMajor}
                onChange={(e) => setTotalValueMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Discount (%)" htmlFor="bkg-disc">
              <Input
                id="bkg-disc"
                type="number"
                step="0.5"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Token Paid (₹)" htmlFor="bkg-tok">
              <Input
                id="bkg-tok"
                type="number"
                value={tokenPaidMajor}
                onChange={(e) => setTokenPaidMajor(Number(e.target.value))}
              />
            </FormField>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Booking ${cancelTarget?.id ?? ''}`}
        footer={
          cancelTarget ? (
            <>
              <Button variant="ghost" onClick={() => setCancelTarget(null)}>
                Keep Booking
              </Button>
              <Button
                size="lg"
                variant="danger-solid"
                onClick={async () => {
                  await apiClient.cancelBookingWithRefund(
                    cancelTarget.id,
                    cancelReason,
                    Math.round((cancelTarget.tokenPaidMinor * 0.95) / 100),
                  );
                  await queryClient.invalidateQueries({ queryKey: ['bookings'] });
                  await queryClient.invalidateQueries({ queryKey: ['units'] });
                  await queryClient.invalidateQueries({ queryKey: ['refunds'] });
                  setCancelTarget(null);
                  pushToast({
                    title: 'Booking cancelled, unit returned & refund queued',
                    tone: 'warning',
                  });
                }}
              >
                Confirm Cancellation &amp; Refund
              </Button>
            </>
          ) : undefined
        }
      >
        {cancelTarget ? (
          <div className="space-y-4">
            <p className="text-[13px] text-[var(--pc-text-secondary)]">
              Cancelling returns <strong>{cancelTarget.unitLabel}</strong> to Available inventory and queues a Refund request.
            </p>
            <FormField label="Cancellation Reason" htmlFor="bkg-cancel-reason" required>
              <Input
                id="bkg-cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </FormField>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export function CollectionsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['collections'], queryFn: () => apiClient.getCollections() });
  const txnsQuery = useQuery({
    queryKey: ['payment-transactions'],
    queryFn: () => apiClient.getPaymentTransactions(),
  });
  const rows = query.data ?? [];
  const ledgerRows = txnsQuery.data ?? [];

  const [tab, setTab] = useState<'schedule' | 'ledger'>('schedule');
  const [payCol, setPayCol] = useState<CollectionRecord | null>(null);
  const [payAmountMajor, setPayAmountMajor] = useState(500000);
  const [payChannel, setPayChannel] = useState<'UPI' | 'MANUAL_BANK' | 'CHEQUE' | 'GATEWAY'>('MANUAL_BANK');
  const [payPurpose, setPayPurpose] = useState<'SALE_INSTALMENT' | 'SALE_TOKEN'>('SALE_INSTALMENT');
  const [payRef, setPayRef] = useState('UTR-2026-9914');

  const totalDue = rows.reduce((sum, r) => sum + r.amountDueMinor, 0);
  const totalPaid = rows.reduce((sum, r) => sum + r.amountPaidMinor, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Collections & Payment Ledger"
        subtitle="Milestone payment schedules, purpose-scoped receipts (SALE_TOKEN, SALE_INSTALMENT), and verified transaction ledger."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv('propcrm-payment-ledger.csv', ledgerRows.map((l) => ({ ...l })));
                pushToast({ title: 'Payment ledger CSV exported', tone: 'success' });
              }}
            >
              Export Ledger
            </Button>
            <Button
              size="lg"
              leftIcon={<Receipt className="h-4 w-4" />}
              onClick={() => {
                const firstDue = rows.find((r) => r.status !== 'paid') ?? rows[0];
                if (firstDue) {
                  setPayCol(firstDue);
                  setPayAmountMajor(
                    Math.max(10000, Math.round((firstDue.amountDueMinor - firstDue.amountPaidMinor) / 100)),
                  );
                }
              }}
            >
              Record Payment
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Scheduled Due" value={formatMinorMoney(totalDue, 'INR')} />
        <StatCard label="Collected" value={formatMinorMoney(totalPaid, 'INR')} trend="positive" delta={`${ledgerRows.length} verified receipts`} />
        <StatCard
          label="Overdue Accounts"
          value={String(rows.filter((r) => r.status === 'overdue').length)}
          trend="negative"
          delta="Reminder triggered"
        />
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Collections views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'schedule'}
          onClick={() => setTab('schedule')}
          className={
            tab === 'schedule'
              ? 'h-8 rounded-[6px] bg-[var(--pc-primary)] px-3 text-[13px] font-medium text-[var(--pc-primary-fg)] cursor-pointer'
              : 'h-8 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-[13px] font-medium text-[var(--pc-text)] cursor-pointer'
          }
        >
          Instalment Schedule ({rows.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ledger'}
          onClick={() => setTab('ledger')}
          className={
            tab === 'ledger'
              ? 'h-8 rounded-[6px] bg-[var(--pc-primary)] px-3 text-[13px] font-medium text-[var(--pc-primary-fg)] cursor-pointer'
              : 'h-8 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-[13px] font-medium text-[var(--pc-text)] cursor-pointer'
          }
        >
          Payment Ledger &amp; Receipts ({ledgerRows.length})
        </button>
      </div>

      {tab === 'schedule' ? (
        <DataTable<CollectionRecord>
          caption="Collections schedule"
          data={rows}
          loading={query.isLoading}
          rowKey={(c) => c.id}
          rowHeightMode="twoLine"
          rowActions={{
            view: (c) => {
              if (c.status !== 'paid') {
                setPayCol(c);
                setPayAmountMajor(Math.round((c.amountDueMinor - c.amountPaidMinor) / 100));
              } else {
                pushToast({ title: `${c.customerName} — Settled`, description: c.milestone, tone: 'info' });
              }
            },
          }}
          columns={[
            {
              key: 'cust',
              header: 'Customer & Milestone',
              width: 250,
              render: (c) => (
                <div className="min-w-0">
                  <CrmTextLink
                    onClick={() => {
                      if (c.status !== 'paid') {
                        setPayCol(c);
                        setPayAmountMajor(Math.round((c.amountDueMinor - c.amountPaidMinor) / 100));
                      }
                    }}
                  >
                    {c.customerName} ({c.unitLabel})
                  </CrmTextLink>
                  <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">{c.milestone}</p>
                </div>
              ),
            },
            { key: 'due', header: 'Due Date', width: 120, render: (c) => <span className="tabular-nums">{c.dueDate}</span> },
            {
              key: 'amtDue',
              header: 'Due Amount',
              width: 120,
              align: 'right',
              render: (c) => <span className="tabular-nums">{formatMinorMoney(c.amountDueMinor, 'INR')}</span>,
            },
            {
              key: 'amtPaid',
              header: 'Collected',
              width: 120,
              align: 'right',
              render: (c) => <span className="font-semibold tabular-nums">{formatMinorMoney(c.amountPaidMinor, 'INR')}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              width: 110,
              render: (c) => (
                <Badge tone={c.status === 'paid' ? 'success' : c.status === 'overdue' ? 'danger' : 'warning'}>
                  {c.status}
                </Badge>
              ),
            },
          ]}
        />
      ) : (
        <DataTable<PaymentTransactionRecord>
          caption="Verified payment transaction ledger"
          data={ledgerRows}
          loading={txnsQuery.isLoading}
          rowKey={(tx) => tx.id}
          rowHeightMode="twoLine"
          rowActions={{
            extra: [
              {
                label: 'Download Receipt CSV',
                onClick: (tx) => {
                  exportToCsv(`${tx.receiptNumber}.csv`, [
                    {
                      receiptNumber: tx.receiptNumber,
                      utrReference: tx.referenceNo,
                      customer: tx.customerName,
                      purpose: tx.purpose,
                      channel: tx.channel,
                      amountINR: tx.amountMinor / 100,
                      paidAt: tx.paidAt,
                      status: tx.status,
                    },
                  ]);
                  pushToast({ title: `Exported receipt ${tx.receiptNumber}`, tone: 'success' });
                },
              },
            ],
          }}
          columns={[
            {
              key: 'rcp',
              header: 'Receipt & UTR',
              width: 220,
              render: (tx) => (
                <div className="min-w-0">
                  <p className="truncate font-mono text-[13px] font-semibold leading-[18px]">{tx.receiptNumber}</p>
                  <p className="truncate font-mono text-[12px] leading-[16px] text-[var(--pc-text-muted)]">{tx.referenceNo}</p>
                </div>
              ),
            },
            { key: 'cust', header: 'Customer', width: 170, render: (tx) => <span className="font-medium">{tx.customerName}</span> },
            { key: 'purpose', header: 'Purpose', width: 150, render: (tx) => <Badge tone="primary">{tx.purpose}</Badge> },
            { key: 'chan', header: 'Channel', width: 120, render: (tx) => <Badge tone="neutral">{tx.channel}</Badge> },
            {
              key: 'amt',
              header: 'Amount',
              width: 120,
              align: 'right',
              render: (tx) => <span className="font-semibold tabular-nums">{formatMinorMoney(tx.amountMinor, 'INR')}</span>,
            },
            { key: 'date', header: 'Paid Date', width: 115, render: (tx) => <span className="tabular-nums">{tx.paidAt}</span> },
          ]}
        />
      )}

      <Drawer
        open={Boolean(payCol)}
        onClose={() => setPayCol(null)}
        title={`Record Instalment Receipt — ${payCol?.customerName ?? ''}`}
        description={payCol ? `${payCol.milestone} (${payCol.unitLabel})` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPayCol(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (!payCol || payAmountMajor <= 0 || !payRef.trim()) {
                  pushToast({ title: 'Enter valid amount and bank/UTR reference', tone: 'error' });
                  return;
                }
                await apiClient.recordCollectionPayment(payCol.id, Math.round(payAmountMajor * 100));
                await apiClient.recordSalePayment(payCol.bookingId, {
                  purpose: payPurpose,
                  channel: payChannel,
                  amountMajor: payAmountMajor,
                  referenceNo: payRef.trim(),
                  notes: payCol.milestone,
                });
                await Promise.all([
                  queryClient.invalidateQueries({ queryKey: ['collections'] }),
                  queryClient.invalidateQueries({ queryKey: ['payment-transactions'] }),
                ]);
                setPayCol(null);
                pushToast({
                  title: `${payPurpose} payment posted & Customer 360 ledger updated`,
                  tone: 'success',
                });
              }}
            >
              Confirm Payment &amp; Issue Receipt
            </Button>
          </>
        }
      >
        {payCol ? (
          <div className="space-y-4">
            <FormField label="Payment Purpose" htmlFor="cpay-purpose" required>
              <Select
                id="cpay-purpose"
                value={payPurpose}
                onChange={(e) => setPayPurpose(e.target.value as typeof payPurpose)}
              >
                <option value="SALE_INSTALMENT">Sale Instalment (SALE_INSTALMENT)</option>
                <option value="SALE_TOKEN">Booking Token (SALE_TOKEN)</option>
              </Select>
            </FormField>
            <FormField label="Payment Channel" htmlFor="cpay-chan" required>
              <Select
                id="cpay-chan"
                value={payChannel}
                onChange={(e) => setPayChannel(e.target.value as typeof payChannel)}
              >
                <option value="MANUAL_BANK">Manual Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
                <option value="GATEWAY">Online Gateway (Verified)</option>
              </Select>
            </FormField>
            <FormField label="Amount Received (₹)" htmlFor="cpay-amt" required>
              <Input
                id="cpay-amt"
                type="number"
                value={payAmountMajor}
                onChange={(e) => setPayAmountMajor(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Bank / UTR Reference" htmlFor="cpay-ref" required>
              <Input
                id="cpay-ref"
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

export function CostSheetsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['cost-sheets'], queryFn: () => apiClient.getCostSheets() });
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [unitLabel, setUnitLabel] = useState('Tower B · B-1204 (4 BHK)');
  const [baseMajor, setBaseMajor] = useState(25400000);
  const [plcMajor, setPlcMajor] = useState(350000);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cost Sheets"
        subtitle="Base price, floor rise, PLC, GST, and immutable booking snapshots."
        actions={
          <Button size="lg" leftIcon={<FileSpreadsheet className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Generate Cost Sheet
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {(query.data ?? []).map((cs: CostSheetRecord) => (
          <Card key={cs.id}>
            <CardHeader>
              <div>
                <h2 className="text-[15px] font-semibold leading-[20px]">{cs.unitLabel}</h2>
                <p className="text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {cs.projectName} · Customer: {cs.customerName}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={() => {
                  exportToCsv(`${cs.id}-cost-sheet.csv`, [{ ...cs }]);
                  pushToast({ title: `Exported ${cs.id} breakdown`, tone: 'success' });
                }}
              >
                {cs.id}
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--pc-text-secondary)]">Base Consideration</span>
                <span className="tabular-nums">{formatMinorMoney(cs.basePriceMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--pc-text-secondary)]">Floor Rise</span>
                <span className="tabular-nums">{formatMinorMoney(cs.floorRiseMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--pc-text-secondary)]">PLC (Corner / East)</span>
                <span className="tabular-nums">{formatMinorMoney(cs.plcMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--pc-text-secondary)]">GST (5%)</span>
                <span className="tabular-nums">{formatMinorMoney(cs.gstMinor, 'INR')}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--pc-border)] pt-2 font-bold">
                <span>All-Inclusive Total</span>
                <span className="tabular-nums text-[var(--pc-primary)]">
                  {formatMinorMoney(cs.totalMinor, 'INR')}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Generate Cost Sheet Snapshot"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                const basePriceMinor = Math.round(baseMajor * 100);
                const floorRiseMinor = Math.round(basePriceMinor * 0.02);
                const plcMinor = Math.round(plcMajor * 100);
                const gstMinor = Math.round((basePriceMinor + floorRiseMinor + plcMinor) * 0.05);
                await apiClient.createCostSheet({
                  unitLabel,
                  projectName: 'Apex Horizon Towers',
                  customerName: customerName.trim() || 'Walk-in Buyer',
                  basePriceMinor,
                  floorRiseMinor,
                  plcMinor,
                  gstMinor,
                  totalMinor: basePriceMinor + floorRiseMinor + plcMinor + gstMinor,
                  createdAt: new Date().toISOString().slice(0, 10),
                });
                await queryClient.invalidateQueries({ queryKey: ['cost-sheets'] });
                setOpen(false);
                pushToast({ title: 'Immutable cost sheet snapshot created', tone: 'success' });
              }}
            >
              Generate Sheet
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Prospect / Customer" htmlFor="cs-cust" required>
            <Input id="cs-cust" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </FormField>
          <FormField label="Unit Label" htmlFor="cs-unit">
            <Input id="cs-unit" value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Base Consideration (₹)" htmlFor="cs-base">
              <Input id="cs-base" type="number" value={baseMajor} onChange={(e) => setBaseMajor(Number(e.target.value))} />
            </FormField>
            <FormField label="PLC (₹)" htmlFor="cs-plc">
              <Input id="cs-plc" type="number" value={plcMajor} onChange={(e) => setPlcMajor(Number(e.target.value))} />
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function RefundsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['refunds'], queryFn: () => apiClient.getRefunds() });
  const [confirmProcess, setConfirmProcess] = useState<RefundRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [unitLabel, setUnitLabel] = useState('Tower B · B-1202');
  const [reason, setReason] = useState('Personal relocation');
  const [paidMajor, setPaidMajor] = useState(500000);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cancellations & Refunds"
        subtitle="Deduction policies, multi-step approval chain, and unit return to inventory."
        actions={<Button size="lg" onClick={() => setCreateOpen(true)}>Initiate Refund</Button>}
      />

      <DataTable<RefundRecord>
        caption="Booking refunds"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(r) => r.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Approve & Mark Paid',
              onClick: (r) => {
                if (r.approvalStatus !== 'processed') setConfirmProcess(r);
              },
            },
          ],
        }}
        columns={[
          {
            key: 'cust',
            header: 'Customer & Unit',
            width: 240,
            render: (r) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{r.customerName} ({r.unitLabel})</p>
                <TruncatedTextCell text={`Reason: ${r.reason}`} maxLength={36} titleLabel="Cancellation Reason" />
              </div>
            ),
          },
          { key: 'paid', header: 'Paid', width: 115, align: 'right', render: (r) => <span className="tabular-nums">{formatMinorMoney(r.paidMinor, 'INR')}</span> },
          { key: 'ded', header: 'Deduction', width: 115, align: 'right', render: (r) => <span className="tabular-nums">{formatMinorMoney(r.deductionMinor, 'INR')}</span> },
          { key: 'net', header: 'Net Refund', width: 120, align: 'right', render: (r) => <span className="font-semibold tabular-nums">{formatMinorMoney(r.netRefundMinor, 'INR')}</span> },
          {
            key: 'status',
            header: 'Approval',
            width: 110,
            render: (r) => (
              <Badge tone={r.approvalStatus === 'processed' ? 'success' : 'warning'}>
                {r.approvalStatus}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Initiate Cancellation Refund Request"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                const paidMinor = Math.round(paidMajor * 100);
                const deductionMinor = Math.round(paidMinor * 0.05);
                await apiClient.createRefundRequest({
                  bookingId: 'BKG-203',
                  customerName: customerName.trim() || 'Booking Customer',
                  unitLabel,
                  reason,
                  paidMinor,
                  deductionMinor,
                  netRefundMinor: paidMinor - deductionMinor,
                  approvalStatus: 'pending_manager',
                });
                await queryClient.invalidateQueries({ queryKey: ['refunds'] });
                setCreateOpen(false);
                pushToast({ title: 'Refund request queued for Manager approval', tone: 'success' });
              }}
            >
              Submit Refund Request
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Customer Name" htmlFor="ref-cust" required>
            <Input id="ref-cust" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Unit Label" htmlFor="ref-unit">
              <Input id="ref-unit" value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} />
            </FormField>
            <FormField label="Paid Amount (₹)" htmlFor="ref-paid">
              <Input id="ref-paid" type="number" value={paidMajor} onChange={(e) => setPaidMajor(Number(e.target.value))} />
            </FormField>
          </div>
          <FormField label="Reason" htmlFor="ref-reason">
            <Input id="ref-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormField>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmProcess)}
        onCancel={() => setConfirmProcess(null)}
        title="Approve & Disburse Net Refund?"
        description={
          confirmProcess
            ? `Disburse ${formatMinorMoney(confirmProcess.netRefundMinor, 'INR')} to ${confirmProcess.customerName} and close refund chain.`
            : ''
        }
        confirmLabel="Approve & Mark Paid"
        onConfirm={async () => {
          if (!confirmProcess) return;
          await apiClient.updateRefund(confirmProcess.id, { approvalStatus: 'processed' });
          await queryClient.invalidateQueries({ queryKey: ['refunds'] });
          setConfirmProcess(null);
          pushToast({ title: 'Refund disbursed and marked processed', tone: 'success' });
        }}
      />
    </div>
  );
}

export function HandoverPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['handovers'], queryFn: () => apiClient.getHandovers() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Possession & Handover"
        subtitle="Snag clearance, final dues verification, and possession letters."
        actions={
          <Button
            size="lg"
            onClick={async () => {
              const first = (query.data ?? []).find((h) => h.status !== 'handed_over');
              if (first) {
                await apiClient.updateHandover(first.id, { snagStatus: 'cleared', status: 'handed_over' });
                await queryClient.invalidateQueries({ queryKey: ['handovers'] });
                pushToast({ title: `Possession handed over for ${first.unitLabel}`, tone: 'success' });
              }
            }}
          >
            Complete Next Handover
          </Button>
        }
      />

      <DataTable<HandoverRecord>
        caption="Handover records"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(h) => h.id}
        rowActions={{
          extra: [
            {
              label: 'Mark Handed Over',
              onClick: async (h) => {
                if (h.status === 'handed_over') return;
                await apiClient.updateHandover(h.id, { snagStatus: 'cleared', status: 'handed_over' });
                await queryClient.invalidateQueries({ queryKey: ['handovers'] });
                pushToast({ title: `Handover completed for ${h.customerName}`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          { key: 'cust', header: 'Customer & Unit', width: 220, render: (h) => `${h.customerName} (${h.unitLabel})` },
          {
            key: 'snag',
            header: 'Snags',
            width: 110,
            render: (h) => (
              <Badge tone={h.snagStatus === 'cleared' ? 'success' : 'warning'}>{h.snagStatus}</Badge>
            ),
          },
          {
            key: 'dues',
            header: 'Dues Cleared',
            width: 110,
            render: (h) => <Badge tone={h.duesCleared ? 'success' : 'danger'}>{h.duesCleared ? 'Yes' : 'Pending'}</Badge>,
          },
          { key: 'date', header: 'Possession Date', width: 130, render: (h) => <span className="tabular-nums">{h.possessionDate}</span> },
          { key: 'status', header: 'Status', width: 120, render: (h) => <Badge tone={h.status === 'handed_over' ? 'success' : 'primary'}>{h.status}</Badge> },
        ]}
      />
    </div>
  );
}

export function SupportPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['support-tickets'], queryFn: () => apiClient.getSupportTickets() });
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState('Anirudh Sen');
  const [unitLabel, setUnitLabel] = useState('BKC Plaza · Suite 402');
  const [category, setCategory] = useState<SupportTicketRecord['category']>('Billing');
  const [subject, setSubject] = useState('');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Post-Sales Support Tickets"
        subtitle="Customer complaints, facility defects, and document requests with SLA timers."
        actions={
          <Button size="lg" leftIcon={<LifeBuoy className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Create Ticket
          </Button>
        }
      />

      <DataTable<SupportTicketRecord>
        caption="Support tickets"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(t) => t.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Resolve Ticket',
              onClick: async (t) => {
                if (t.status === 'resolved') return;
                await apiClient.updateSupportTicket(t.id, { status: 'resolved' });
                await queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
                pushToast({ title: `Ticket ${t.id} resolved`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'subj',
            header: 'Ticket',
            width: 260,
            render: (t) => (
              <div className="min-w-0">
                <TruncatedTextCell text={t.subject} maxLength={38} titleLabel="Ticket Subject" />
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {t.customerName} · {t.unitLabel} · {t.category}
                </p>
              </div>
            ),
          },
          {
            key: 'prio',
            header: 'Priority',
            width: 100,
            render: (t) => <Badge tone={t.priority === 'High' ? 'danger' : 'neutral'}>{t.priority}</Badge>,
          },
          { key: 'sla', header: 'SLA Due', width: 130, render: (t) => <span className="tabular-nums">{t.slaDue}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 110,
            render: (t) => (
              <Badge tone={t.status === 'resolved' ? 'success' : 'warning'}>{t.status}</Badge>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Post-Sales / Tenant Support Ticket"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (subject.trim().length < 4) {
                  pushToast({ title: 'Enter ticket subject', tone: 'error' });
                  return;
                }
                await apiClient.createSupportTicket({
                  customerName,
                  unitLabel,
                  category,
                  subject: subject.trim(),
                  priority: 'Medium',
                  slaDue: '2026-12-18 18:00',
                  status: 'open',
                });
                await queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
                setOpen(false);
                setSubject('');
                pushToast({ title: 'Support ticket created & SLA timer active', tone: 'success' });
              }}
            >
              Create Ticket
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Customer" htmlFor="sup-cust" required>
              <Input id="sup-cust" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </FormField>
            <FormField label="Unit / Property" htmlFor="sup-unit">
              <Input id="sup-unit" value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Category" htmlFor="sup-cat">
            <Select
              id="sup-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicketRecord['category'])}
            >
              <option value="Billing">Billing</option>
              <option value="Documentation">Documentation</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Electrical">Electrical</option>
            </Select>
          </FormField>
          <FormField label="Subject" htmlFor="sup-subj" required>
            <Input
              id="sup-subj"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Describe the issue..."
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
