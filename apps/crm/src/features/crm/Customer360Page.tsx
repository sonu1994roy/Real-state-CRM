import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CrmTextLink,
  DataTable,
  EmptyState,
  FilterBar,
  PageHeader,
  StatCard,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import type { CrmContactRecord } from '@propcrm/api-client';
import { apiClient, useAppStore } from '../../state/appStore';
import { ArrowLeft, Download, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { exportToCsv } from '../../components/CrmHelpers';

export function Customer360Page() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const persona = useAppStore((s) => s.demoPersona);
  const canViewFinance =
    persona === 'admin' || persona === 'manager' || persona === 'accounts';

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(id ?? '');
  const [activeTab, setActiveTab] = useState<
    'overview' | 'sales' | 'rentals' | 'ledger' | 'tickets'
  >('overview');

  useEffect(() => {
    if (id) setSelectedId(id);
  }, [id]);

  const contactsQuery = useQuery({
    queryKey: ['contacts'],
    queryFn: () => apiClient.getContacts(),
  });

  const contacts = useMemo(() => contactsQuery.data ?? [], [contactsQuery.data]);
  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.roles.some((r) => r.includes(q)),
    );
  }, [contacts, search]);

  const activeContactId = selectedId || contacts[0]?.id || '';

  const profileQuery = useQuery({
    queryKey: ['customer-360', activeContactId],
    queryFn: () =>
      activeContactId ? apiClient.getCustomer360ById(activeContactId) : Promise.resolve(null),
    enabled: Boolean(activeContactId),
  });

  const profile = profileQuery.data;

  const downloadReceipt = (receiptNumber: string, purpose: string, amountMinor: number) => {
    exportToCsv(
      `${receiptNumber}.csv`,
      [{ receiptNumber, purpose, amountINR: amountMinor / 100, customer: profile?.contact.name }],
    );
    pushToast({ title: `Receipt ${receiptNumber} exported`, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb={id ? `Customers · ${profile?.contact.name ?? id}` : undefined}
        title="Customer 360° Identity & Lifecycle"
        subtitle="Single consolidated profile linking enquiries, site visits, purchase bookings, rental leases, and purpose-scoped payment ledgers."
        actions={
          id ? (
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/crm/customers')}
            >
              All Customers
            </Button>
          ) : (
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv(
                  'customers-360-directory.csv',
                  filteredContacts.map((c) => ({
                    id: c.id,
                    name: c.name,
                    phone: c.phone,
                    email: c.email,
                    roles: c.roles.join(', '),
                    city: c.city,
                    consent: c.consentVersion,
                  })),
                );
                pushToast({ title: 'Customer directory CSV exported', tone: 'success' });
              }}
            >
              Export Directory
            </Button>
          )
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search name, phone, role..."
          />
          <DataTable<CrmContactRecord>
            caption="Unified Customer 360 directory"
            data={filteredContacts}
            loading={contactsQuery.isLoading}
            rowKey={(c) => c.id}
            rowHeightMode="twoLine"
            onRowClick={(c) => {
              setSelectedId(c.id);
              navigate(`/crm/customers/${c.id}`);
            }}
            columns={[
              {
                key: 'name',
                header: 'Customer',
                width: 240,
                render: (c) => (
                  <div className="min-w-0">
                    <CrmTextLink
                      onClick={() => {
                        setSelectedId(c.id);
                        navigate(`/crm/customers/${c.id}`);
                      }}
                    >
                      {c.name}
                    </CrmTextLink>
                    <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                      {c.phone} · {c.city}
                    </p>
                  </div>
                ),
              },
              {
                key: 'roles',
                header: 'Roles',
                width: 110,
                render: (c) => (
                  <div className="flex flex-wrap gap-1">
                    {c.roles.slice(0, 1).map((r) => (
                      <Badge key={r} tone={c.id === activeContactId ? 'primary' : 'neutral'}>
                        {r}
                      </Badge>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </div>

        <div className="space-y-5 lg:col-span-8">
          {profileQuery.isLoading ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-[var(--pc-text-muted)]">
                Loading Customer 360° profile...
              </CardContent>
            </Card>
          ) : !profile ? (
            <EmptyState
              title="Select a customer record"
              description="Choose any contact on the left to inspect all cross-module enquiries, bookings, leases, and receipts."
            />
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold text-[var(--pc-text)]">
                          {profile.contact.name}
                        </h2>
                        <Badge tone="success">
                          <ShieldCheck className="mr-1 inline h-3 w-3" />
                          {profile.contact.consentVersion}
                        </Badge>
                        {profile.contact.isNri ? <Badge tone="info">NRI</Badge> : null}
                      </div>
                      <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                        {profile.contact.phone} · {profile.contact.email} · {profile.contact.city},{' '}
                        {profile.contact.country}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                      onClick={() => {
                        void queryClient.invalidateQueries({
                          queryKey: ['customer-360', activeContactId],
                        });
                        pushToast({ title: 'Customer 360 ledger refreshed', tone: 'info' });
                      }}
                    >
                      Sync Timeline
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <StatCard
                      label="Enquiries & Leads"
                      value={String(profile.leads.length)}
                      delta="Unified history"
                    />
                    <StatCard
                      label="Sales Bookings"
                      value={String(profile.bookings.length)}
                      delta={
                        canViewFinance
                          ? `Paid ${formatMinorMoney(profile.saleTotalPaidMinor, 'INR')}`
                          : 'RBAC Masked'
                      }
                    />
                    <StatCard
                      label="Rental Leases"
                      value={String(profile.leases.length)}
                      delta={
                        canViewFinance
                          ? `Rent Due ${formatMinorMoney(profile.rentDueMinor, 'INR')}`
                          : 'RBAC Masked'
                      }
                    />
                    <StatCard
                      label="Support Tickets"
                      value={String(profile.supportTickets.length)}
                      delta="Post-sales / Tenant"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-wrap gap-1.5 border-b border-[var(--pc-border)] pb-2">
                {(
                  [
                    { key: 'overview', label: `Enquiries (${profile.leads.length})` },
                    { key: 'sales', label: `Purchases (${profile.bookings.length})` },
                    {
                      key: 'rentals',
                      label: `Rentals & Invoices (${profile.leases.length}/${profile.rentInvoices.length})`,
                    },
                    {
                      key: 'ledger',
                      label: `Payment Ledger (${canViewFinance ? profile.paymentTransactions.length : 'Restricted'})`,
                    },
                    { key: 'tickets', label: `Tickets (${profile.supportTickets.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`rounded-[var(--pc-radius-button)] px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === t.key
                        ? 'bg-[var(--pc-primary)] text-white'
                        : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activeTab === 'overview' ? (
                <Card>
                  <CardHeader>
                    <h3 className="text-sm font-bold">Unified Lead &amp; Enquiry History</h3>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {profile.leads.length === 0 ? (
                      <p className="text-xs text-[var(--pc-text-muted)]">No active leads logged yet.</p>
                    ) : (
                      profile.leads.map((l) => (
                        <div
                          key={l.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--pc-border)] p-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[var(--pc-text)]">
                              {l.projectName} ({l.unitType})
                            </p>
                            <p className="text-[var(--pc-text-muted)]">
                              Source: {l.source} · Campaign: {l.utmCampaign} · Owner: {l.ownerName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tabular-nums">
                              {formatMinorMoney(l.budgetMinor, 'INR')}
                            </span>
                            <Badge tone="primary">{l.stage}</Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ) : null}

              {activeTab === 'sales' ? (
                <Card>
                  <CardHeader>
                    <h3 className="text-sm font-bold">Sale Bookings &amp; Instalment Summary</h3>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {!canViewFinance ? (
                      <div className="flex items-center gap-2 rounded border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4 text-xs text-[var(--pc-text-secondary)]">
                        <Lock className="h-4 w-4 text-[var(--pc-warning)]" />
                        Booking values and payment balances are restricted to Accounts, Manager, and Admin roles.
                      </div>
                    ) : profile.bookings.length === 0 ? (
                      <p className="text-xs text-[var(--pc-text-muted)]">No sale bookings recorded.</p>
                    ) : (
                      profile.bookings.map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--pc-border)] p-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[var(--pc-text)]">
                              {b.projectName} · {b.unitLabel}
                            </p>
                            <p className="text-[var(--pc-text-muted)]">
                              Booked {b.bookedAt} · Discount {b.discountPercent}%
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold tabular-nums">
                              Value: {formatMinorMoney(b.totalValueMinor, 'INR')}
                            </p>
                            <p className="text-[var(--pc-success)] tabular-nums">
                              Token Paid: {formatMinorMoney(b.tokenPaidMinor, 'INR')}
                            </p>
                            <Badge tone={b.stage === 'cancelled' ? 'danger' : 'success'}>
                              {b.stage}
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ) : null}

              {activeTab === 'rentals' ? (
                <Card>
                  <CardHeader>
                    <h3 className="text-sm font-bold">Rental Agreements &amp; Monthly Invoices</h3>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {profile.leases.length === 0 ? (
                      <p className="text-xs text-[var(--pc-text-muted)]">No rental leases linked to this customer.</p>
                    ) : (
                      profile.leases.map((l) => (
                        <div key={l.id} className="rounded border border-[var(--pc-border)] p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-[var(--pc-text)]">{l.propertyTitle}</p>
                            <Badge tone="success">{l.status}</Badge>
                          </div>
                          <p className="mt-1 text-[var(--pc-text-muted)]">
                            Term: {l.startDate} → {l.endDate} · Due day: {l.dueDayOfMonth}th · Deposit:{' '}
                            {canViewFinance
                              ? formatMinorMoney(l.securityDepositMinor, 'INR')
                              : 'Masked'}
                          </p>
                        </div>
                      ))
                    )}
                    {canViewFinance &&
                      profile.rentInvoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-dashed border-[var(--pc-border)] p-2.5 text-xs"
                        >
                          <div>
                            <span className="font-mono font-semibold">{inv.invoiceNumber}</span> ·{' '}
                            {inv.billingPeriod}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums">
                              Total {formatMinorMoney(inv.totalMinor, 'INR')} · Bal{' '}
                              {formatMinorMoney(inv.balanceMinor, 'INR')}
                            </span>
                            <Badge
                              tone={
                                inv.status === 'paid'
                                  ? 'success'
                                  : inv.status === 'overdue'
                                    ? 'danger'
                                    : 'warning'
                              }
                            >
                              {inv.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              ) : null}

              {activeTab === 'ledger' ? (
                <Card>
                  <CardHeader>
                    <h3 className="text-sm font-bold">
                      Purpose-Scoped Payment Ledger (Sale Token · Instalment · Deposit · Rent · Refund)
                    </h3>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {!canViewFinance ? (
                      <div className="flex items-center gap-2 rounded border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4 text-xs text-[var(--pc-text-secondary)]">
                        <Lock className="h-4 w-4 text-[var(--pc-warning)]" />
                        Financial receipts and ledger lines require Accounts, Sales Manager, or Admin authorization.
                      </div>
                    ) : profile.paymentTransactions.length === 0 ? (
                      <p className="text-xs text-[var(--pc-text-muted)]">No payment ledger transactions.</p>
                    ) : (
                      profile.paymentTransactions.map((txn) => (
                        <div
                          key={txn.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--pc-border)] p-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Badge tone={txn.purpose === 'REFUND' ? 'danger' : 'primary'}>
                                {txn.purpose}
                              </Badge>
                              <span className="font-mono font-semibold">{txn.receiptNumber}</span>
                              <span className="text-[var(--pc-text-muted)]">({txn.channel})</span>
                            </div>
                            <p className="mt-1 text-[var(--pc-text-muted)]">
                              {txn.notes} · Ref {txn.referenceNo} · {txn.paidAt}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold tabular-nums">
                              {formatMinorMoney(txn.amountMinor, 'INR')}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                downloadReceipt(txn.receiptNumber, txn.purpose, txn.amountMinor)
                              }
                            >
                              Receipt
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ) : null}

              {activeTab === 'tickets' ? (
                <Card>
                  <CardHeader>
                    <h3 className="text-sm font-bold">Post-Sales &amp; Tenant Support Tickets</h3>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {profile.supportTickets.length === 0 ? (
                      <p className="text-xs text-[var(--pc-text-muted)]">No support tickets logged.</p>
                    ) : (
                      profile.supportTickets.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--pc-border)] p-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold">{t.subject}</p>
                            <p className="text-[var(--pc-text-muted)]">
                              {t.category} · {t.unitLabel} · SLA Due {t.slaDue}
                            </p>
                          </div>
                          <Badge tone={t.status === 'resolved' ? 'success' : 'warning'}>
                            {t.status}
                          </Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
