import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  EmptyState,
  FilterBar,
  FormField,
  INVENTORY_STATUS_META,
  Input,
  Modal,
  PUBLISH_STATUS_META,
  PageHeader,
  Select,
  SkeletonCard,
  TruncatedTextCell,
  formatMinorMoney,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import { PropertyMediaPanel } from './PropertyMediaPanel';
import type {
  MandateRecord,
  OwnerRecord,
  ProjectRecord,
  PropertyListingRecord,
  UnitRecord,
  VerificationRecord,
} from '@propcrm/api-client';
import { Building2, CheckCircle2, Lock, Plus } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function ListingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewItem, setViewItem] = useState<PropertyListingRecord | null>(null);
  const [editItem, setEditItem] = useState<PropertyListingRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTx, setEditTx] = useState<'Sale' | 'Rent'>('Sale');
  const [editPriceMajor, setEditPriceMajor] = useState('0');
  const [editMandate, setEditMandate] = useState<'active' | 'expired' | 'not_required'>('active');
  const [editPublish, setEditPublish] = useState<'draft' | 'approved' | 'published'>('draft');

  const openEdit = (l: PropertyListingRecord) => {
    setEditItem(l);
    setEditTitle(l.title);
    setEditTx(l.transaction === 'Rent' ? 'Rent' : 'Sale');
    setEditPriceMajor(String(Math.round(l.priceMinor / 100)));
    setEditMandate(l.mandateStatus);
    setEditPublish(
      l.publishStatus === 'published' || l.publishStatus === 'approved' ? l.publishStatus : 'draft',
    );
  };

  const query = useQuery({ queryKey: ['listings'], queryFn: () => apiClient.getListings() });

  const items = useMemo(() => query.data ?? [], [query.data]);
  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.locality.toLowerCase().includes(q)
        );
      }),
    [items, typeFilter, search],
  );

  const togglePublish = async (l: PropertyListingRecord) => {
    if (l.publishStatus !== 'published') {
      if ((l.type === 'resale' || l.type === 'rental') && l.mandateStatus !== 'active') {
        pushToast({
          title: 'Publish blocked: Active Owner Mandate required before publishing resale/rental',
          tone: 'error',
        });
        return;
      }
      await apiClient.updateListing(l.id, { publishStatus: 'published', verified: true });
      pushToast({ title: `${l.title} published live`, tone: 'success' });
    } else {
      await apiClient.updateListing(l.id, { publishStatus: 'draft' });
      pushToast({ title: `${l.title} moved back to draft (unpublished)`, tone: 'info' });
    }
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Property Inventory & Listings"
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/properties/listings/new')}>
            Add Listing
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search property title, locality, or city..."
        chips={[
          { id: 'all', label: 'All Types', count: items.length },
          { id: 'builder_unit', label: 'Builder Unit', count: items.filter((i) => i.type === 'builder_unit').length },
          { id: 'resale', label: 'Resale', count: items.filter((i) => i.type === 'resale').length },
          { id: 'rental', label: 'Rental', count: items.filter((i) => i.type === 'rental').length },
          { id: 'commercial', label: 'Commercial', count: items.filter((i) => i.type === 'commercial').length },
        ]}
        activeChipId={typeFilter}
        onChipSelect={setTypeFilter}
        onReset={() => {
          setSearch('');
          setTypeFilter('all');
        }}
      />

      <DataTable<PropertyListingRecord>
        caption="Unified property inventory"
        data={filtered}
        loading={query.isLoading}
        rowKey={(l) => l.id}
        rowHeightMode="twoLine"
        onRowClick={(l) => setViewItem(l)}
        rowActions={{
          view: (l) => setViewItem(l),
          edit: (l) => openEdit(l),
          extra: [
            {
              label: 'Toggle Publish',
              onClick: (l) => void togglePublish(l),
            },
          ],
        }}
        columns={[
          {
            key: 'title',
            header: 'Property',
            width: 280,
            render: (l) => (
              <div className="min-w-0">
                <CrmTextLink onClick={() => setViewItem(l)}>{l.title}</CrmTextLink>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {l.type.replace('_', ' ')} · {l.locality}, {l.city} · {l.configuration} ·{' '}
                  {l.areaSqFt.toLocaleString()} sq.ft.
                </p>
              </div>
            ),
          },
          {
            key: 'price',
            header: 'Price / Rent',
            width: 130,
            align: 'right',
            sortable: true,
            sortValue: (l) => l.priceMinor,
            render: (l) => (
              <span className="font-semibold tabular-nums">
                {formatMoney(l.priceMinor, l.currency ?? 'AED', { style: 'compact' })}
              </span>
            ),
          },
          {
            key: 'mandate',
            header: 'Mandate & Trust',
            width: 180,
            render: (l) => (
              <div className="flex flex-wrap gap-1">
                <Badge tone={l.mandateStatus === 'expired' ? 'danger' : 'success'}>
                  Mandate: {l.mandateStatus}
                </Badge>
                {l.verified ? <Badge tone="info">Verified</Badge> : null}
              </div>
            ),
          },
          {
            key: 'publish',
            header: 'Publish Status',
            width: 120,
            render: (l) => {
              const meta = PUBLISH_STATUS_META[l.publishStatus];
              return (
                <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${meta.className}`}>
                  {meta.label}
                </span>
              );
            },
          },
        ]}
      />

      <Drawer
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        size="lg"
        title={viewItem?.title ?? 'Property Listing'}
        description={viewItem ? `${viewItem.locality}, ${viewItem.city} · ${viewItem.configuration}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setViewItem(null)}>
              Close
            </Button>
            {viewItem ? (
              <Button
                size="lg"
                onClick={async () => {
                  await togglePublish(viewItem);
                  setViewItem(null);
                }}
              >
                {viewItem.publishStatus === 'published' ? 'Unpublish Listing' : 'Publish Listing'}
              </Button>
            ) : null}
          </>
        }
      >
        {viewItem ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-[var(--pc-radius-card)] border border-[var(--pc-border)] p-4">
              <div>
                <p className="text-[12px] text-[var(--pc-text-muted)]">Price / Rent</p>
                <p className="font-semibold tabular-nums">
                  {formatMoney(viewItem.priceMinor, viewItem.currency ?? 'AED')}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--pc-text-muted)]">Carpet / Plot Area</p>
                <p className="font-semibold tabular-nums">{viewItem.areaSqFt.toLocaleString()} sq.ft.</p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--pc-text-muted)]">Owner</p>
                <p className="font-medium">{viewItem.ownerName}</p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--pc-text-muted)]">Mandate & Source</p>
                <p className="font-medium capitalize">
                  {viewItem.mandateStatus.replace('_', ' ')} · {viewItem.marketSource ?? 'direct'}
                </p>
              </div>
            </div>
            <PropertyMediaPanel
              propertyId={viewItem.id}
              currency={viewItem.currency ?? 'AED'}
              currentPriceMinor={viewItem.priceMinor}
            />
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title="Edit Sell / Rent Listing"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditItem(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (!editItem) return;
                if (
                  editPublish === 'published' &&
                  (editItem.type === 'resale' || editItem.type === 'rental') &&
                  editMandate !== 'active'
                ) {
                  pushToast({
                    title: 'Active Owner Mandate required before publishing resale or rental listings',
                    tone: 'error',
                  });
                  return;
                }
                await apiClient.updateListing(editItem.id, {
                  title: editTitle.trim(),
                  transaction: editTx,
                  priceMinor: Math.round((Number(editPriceMajor) || 1000) * 100),
                  mandateStatus: editMandate,
                  publishStatus: editPublish,
                });
                await queryClient.invalidateQueries({ queryKey: ['listings'] });
                pushToast({ title: 'Property listing updated', tone: 'success' });
                setEditItem(null);
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Headline" htmlFor="ed-title">
            <Input id="ed-title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Purpose (Sell / Rent)" htmlFor="ed-tx">
              <Select
                id="ed-tx"
                value={editTx}
                onChange={(e) => setEditTx(e.target.value as 'Sale' | 'Rent')}
              >
                <option value="Sale">Sale</option>
                <option value="Rent">Rent</option>
              </Select>
            </FormField>
            <FormField label={`Price / Rent (${editItem?.currency ?? 'AED'})`} htmlFor="ed-price">
              <Input
                id="ed-price"
                type="number"
                value={editPriceMajor}
                onChange={(e) => setEditPriceMajor(e.target.value)}
              />
            </FormField>
            <FormField label="Mandate Status" htmlFor="ed-mnd">
              <Select
                id="ed-mnd"
                value={editMandate}
                onChange={(e) => setEditMandate(e.target.value as typeof editMandate)}
              >
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="not_required">Not Required</option>
              </Select>
            </FormField>
            <FormField label="Publish Status" htmlFor="ed-pub">
              <Select
                id="ed-pub"
                value={editPublish}
                onChange={(e) => setEditPublish(e.target.value as typeof editPublish)}
              >
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="published">Published</option>
              </Select>
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function OwnersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['owners'], queryFn: () => apiClient.getOwners() });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [city, setCity] = useState('Mumbai');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Property Owners"
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add Owner
          </Button>
        }
      />

      <DataTable<OwnerRecord>
        caption="Property owners"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(o) => o.id}
        columns={[
          { key: 'name', header: 'Owner', width: 220, render: (o) => <span className="font-medium">{o.name}</span> },
          { key: 'phone', header: 'Phone', width: 150, render: (o) => o.phone },
          { key: 'city', header: 'City', width: 130, render: (o) => o.city },
          { key: 'props', header: 'Properties', width: 100, align: 'right', render: (o) => <span className="tabular-nums">{o.propertiesCount}</span> },
          { key: 'mandates', header: 'Active Mandates', width: 120, align: 'right', render: (o) => <span className="tabular-nums">{o.activeMandatesCount}</span> },
          {
            key: 'kyc',
            header: 'KYC',
            width: 110,
            render: (o) => <Badge tone={o.kycStatus === 'verified' ? 'success' : 'warning'}>{o.kycStatus}</Badge>,
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Verified Property Owner"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.createOwner({
                  contactId: `CNT-${Date.now().toString().slice(-3)}`,
                  name: name.trim(),
                  phone: phone.trim(),
                  city,
                  propertiesCount: 1,
                  activeMandatesCount: 1,
                  kycStatus: 'verified',
                });
                await queryClient.invalidateQueries({ queryKey: ['owners'] });
                setOpen(false);
                setName('');
                pushToast({ title: 'Owner profile saved', tone: 'success' });
              }}
            >
              Save Owner
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Owner Name" htmlFor="own-name" required>
            <Input id="own-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Phone" htmlFor="own-phone" required>
              <Input id="own-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="City" htmlFor="own-city">
              <Input id="own-city" value={city} onChange={(e) => setCity(e.target.value)} />
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function MandatesPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['mandates'], queryFn: () => apiClient.getMandates() });
  const [open, setOpen] = useState(false);
  const [propertyTitle, setPropertyTitle] = useState('');
  const [ownerName, setOwnerName] = useState('Dr. Arvind Ghosh');
  const [commissionLabel, setCommissionLabel] = useState('2.0%');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Owner Mandates"
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Create Mandate
          </Button>
        }
      />

      <DataTable<MandateRecord>
        caption="Mandates"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(m) => m.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Renew Mandate',
              onClick: async (m) => {
                await apiClient.updateMandate(m.id, { status: 'active', expiryDate: '2027-06-30' });
                await queryClient.invalidateQueries({ queryKey: ['mandates'] });
                pushToast({ title: `Mandate ${m.id} renewed`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'prop',
            header: 'Property & Owner',
            width: 260,
            render: (m) => (
              <div className="min-w-0">
                <TruncatedTextCell text={m.propertyTitle} maxLength={38} titleLabel="Property" />
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">Owner: {m.ownerName}</p>
              </div>
            ),
          },
          {
            key: 'terms',
            header: 'Terms',
            width: 170,
            render: (m) => (
              <div className="flex items-center gap-1.5">
                <Badge tone={m.exclusive ? 'primary' : 'neutral'}>
                  {m.exclusive ? 'Exclusive' : 'Non-Exclusive'}
                </Badge>
                <span className="text-[12px] font-medium tabular-nums">{m.commissionLabel}</span>
              </div>
            ),
          },
          { key: 'dates', header: 'Validity', width: 170, render: (m) => <span className="tabular-nums">{m.startDate} → {m.expiryDate}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 110,
            render: (m) => <Badge tone={m.status === 'active' ? 'success' : 'danger'}>{m.status}</Badge>,
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Owner Authorization Mandate"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.createMandate({
                  propertyId: 'LST-01',
                  propertyTitle: propertyTitle.trim() || 'New Resale Mandate',
                  ownerName,
                  type: 'sale',
                  exclusive: true,
                  commissionLabel,
                  startDate: '2026-12-16',
                  expiryDate: '2027-06-30',
                  status: 'active',
                });
                await queryClient.invalidateQueries({ queryKey: ['mandates'] });
                setOpen(false);
                setPropertyTitle('');
                pushToast({ title: 'Mandate agreement saved', tone: 'success' });
              }}
            >
              Save Mandate
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Property Title" htmlFor="man-prop" required>
            <Input id="man-prop" value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Owner" htmlFor="man-own" required>
              <Input id="man-own" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
            </FormField>
            <FormField label="Commission" htmlFor="man-comm">
              <Input id="man-comm" value={commissionLabel} onChange={(e) => setCommissionLabel(e.target.value)} />
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['projects'], queryFn: () => apiClient.getProjects() });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [locality, setLocality] = useState('Worli');
  const [reraNumber, setReraNumber] = useState('P51900059210');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Builder Projects"
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Create Project
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(query.data ?? []).map((p: ProjectRecord) => {
          const soldPct = Math.round(((p.totalUnits - p.availableUnits) / p.totalUnits) * 100);
          const visibleAmenities = p.amenities.slice(0, 3);
          const extraAmenities = p.amenities.length - visibleAmenities.length;
          return (
            <Card key={p.id} className="flex flex-col">
              <CardHeader className="items-start">
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold leading-[20px]">{p.name}</h2>
                  <p className="truncate text-[12px] font-normal leading-[16px] text-[var(--pc-text-muted)]">
                    {p.locality}, {p.city}
                  </p>
                </div>
                <span
                  className={`inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${PUBLISH_STATUS_META[p.publishStatus].className}`}
                >
                  {PUBLISH_STATUS_META[p.publishStatus].label}
                </span>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3">
                <div className="divide-y divide-[var(--pc-border)]">
                  <div className="flex items-center justify-between gap-4 py-1.5 first:pt-0">
                    <span className="shrink-0 text-[12px] leading-[16px] text-[var(--pc-text-muted)]">RERA ID</span>
                    <span title={p.reraNumber} className="truncate font-mono text-[12px] leading-[16px] font-medium text-[var(--pc-text-secondary)]">
                      {p.reraNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-1.5">
                    <span className="text-[12px] leading-[16px] text-[var(--pc-text-muted)]">Starting Price</span>
                    <span className="text-[13px] leading-[18px] font-semibold tabular-nums text-[var(--pc-text)]">
                      {formatMinorMoney(p.startingPriceMinor, 'INR')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-1.5">
                    <span className="text-[12px] leading-[16px] text-[var(--pc-text-muted)]">Possession</span>
                    <span className="text-[13px] leading-[18px] font-medium text-[var(--pc-text)]">{p.possessionDate}</span>
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[12px] leading-[16px]">
                    <span className="text-[var(--pc-text-secondary)]">Inventory Sold / Held</span>
                    <span className="font-semibold tabular-nums text-[var(--pc-text)]">
                      {p.availableUnits} / {p.totalUnits} available
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pc-surface-muted)]">
                    <div className="h-full bg-[var(--pc-primary)]" style={{ width: `${soldPct}%` }} />
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--pc-border)] pt-2.5">
                  <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                    {visibleAmenities.map((am) => (
                      <Badge key={am} tone="neutral">
                        {am}
                      </Badge>
                    ))}
                    {extraAmenities > 0 ? <Badge tone="neutral">+{extraAmenities}</Badge> : null}
                  </div>
                  <CrmTextLink onClick={() => navigate('/properties/inventory')} className="shrink-0">
                    Stack
                  </CrmTextLink>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create RERA-Registered Builder Project"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.createProject({
                  name: name.trim() || 'Horizon Crest',
                  city,
                  locality,
                  reraNumber,
                  reraValidUntil: '2029-12-31',
                  possessionDate: 'Dec 2028',
                  towersCount: 2,
                  totalUnits: 60,
                  availableUnits: 60,
                  startingPriceMinor: 2400000000,
                  publishStatus: 'draft',
                  amenities: ['Clubhouse', 'EV Charging'],
                });
                await queryClient.invalidateQueries({ queryKey: ['projects'] });
                setOpen(false);
                setName('');
                pushToast({ title: 'Project created in draft queue', tone: 'success' });
              }}
            >
              Save Project
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Project Name" htmlFor="prj-name" required>
            <Input id="prj-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="City" htmlFor="prj-city">
              <Input id="prj-city" value={city} onChange={(e) => setCity(e.target.value)} />
            </FormField>
            <FormField label="Locality" htmlFor="prj-loc">
              <Input id="prj-loc" value={locality} onChange={(e) => setLocality(e.target.value)} />
            </FormField>
          </div>
          <FormField label="RERA Registration ID" htmlFor="prj-rera">
            <Input id="prj-rera" value={reraNumber} onChange={(e) => setReraNumber(e.target.value)} className="font-mono" />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function InventoryPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUnit, setSelectedUnit] = useState<UnitRecord | null>(null);
  const [holdLeadName, setHoldLeadName] = useState('Aarav Mehta');
  const query = useQuery({ queryKey: ['units'], queryFn: () => apiClient.getUnits() });

  const units = query.data ?? [];
  const filtered = units.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.unitNumber.toLowerCase().includes(q) ||
      u.configuration.toLowerCase().includes(q) ||
      u.facing.toLowerCase().includes(q)
    );
  });
  const floors = Array.from(new Set(filtered.map((u) => u.floor))).sort((a, b) => b - a);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tower & Unit Inventory Stack"
        actions={
          <Button
            size="lg"
            leftIcon={<Lock className="h-4 w-4" />}
            onClick={() => {
              const firstAvail = units.find((u) => u.status === 'available');
              if (firstAvail) setSelectedUnit(firstAvail);
            }}
          >
            Hold Unit (48h)
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search unit number, BHK, or facing..."
        chips={[
          { id: 'all', label: 'All Units', count: units.length },
          { id: 'available', label: 'Available', count: units.filter((u) => u.status === 'available').length },
          { id: 'held', label: 'Held (48h)', count: units.filter((u) => u.status === 'held').length },
          { id: 'booked', label: 'Booked', count: units.filter((u) => u.status === 'booked').length },
          { id: 'sold', label: 'Sold', count: units.filter((u) => u.status === 'sold').length },
        ]}
        activeChipId={statusFilter}
        onChipSelect={setStatusFilter}
        onReset={() => {
          setSearch('');
          setStatusFilter('all');
        }}
      />

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={`inv-sk-${i}`} />
          ))}
        </div>
      ) : floors.length === 0 ? (
        <EmptyState
          title="No units match filters"
          description="Clear search or status filters to view all tower units."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="space-y-3">
          {floors.map((floor) => (
            <Card key={floor}>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-24 shrink-0 text-[12px] font-semibold text-[var(--pc-text-muted)]">
                  Floor {floor}
                </div>
                <div className="grid flex-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {filtered
                    .filter((u) => u.floor === floor)
                    .map((unit) => {
                      const meta = INVENTORY_STATUS_META[unit.status];
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => setSelectedUnit(unit)}
                          className="cursor-pointer rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-3 text-left transition hover:border-[var(--pc-primary)]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold">{unit.unitNumber}</span>
                            <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium leading-none ${meta.className}`}>
                              {meta.label}
                            </span>
                          </div>
                          <p className="mt-1 text-[12px] text-[var(--pc-text-secondary)]">
                            {unit.configuration} · {unit.carpetAreaSqFt} sq.ft. · {unit.facing}
                          </p>
                          <p className="mt-1 text-[13px] font-semibold tabular-nums">
                            {formatMinorMoney(unit.basePriceMinor, 'INR')}
                          </p>
                        </button>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Drawer
        open={Boolean(selectedUnit)}
        onClose={() => setSelectedUnit(null)}
        title={selectedUnit ? `Unit ${selectedUnit.unitNumber}` : 'Unit'}
        description={
          selectedUnit
            ? `${selectedUnit.projectName} · ${selectedUnit.tower} · Floor ${selectedUnit.floor}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedUnit(null)}>
              Close
            </Button>
            {selectedUnit?.status === 'available' ? (
              <Button
                size="lg"
                onClick={async () => {
                  await apiClient.updateUnitStatus(selectedUnit.id, 'held', holdLeadName.trim());
                  await queryClient.invalidateQueries({ queryKey: ['units'] });
                  pushToast({
                    title: `48h Hold locked on ${selectedUnit.unitNumber} for ${holdLeadName}`,
                    tone: 'success',
                  });
                  setSelectedUnit(null);
                }}
              >
                Lock 48h Hold
              </Button>
            ) : selectedUnit?.status === 'held' ? (
              <Button
                size="lg"
                variant="outline"
                onClick={async () => {
                  await apiClient.updateUnitStatus(selectedUnit.id, 'available');
                  await queryClient.invalidateQueries({ queryKey: ['units'] });
                  pushToast({ title: `Hold released for ${selectedUnit.unitNumber}`, tone: 'info' });
                  setSelectedUnit(null);
                }}
              >
                Release Hold
              </Button>
            ) : null}
          </>
        }
      >
        {selectedUnit ? (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[var(--pc-primary)]" />
              <span className="font-semibold">{selectedUnit.configuration}</span>
              <span
                className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${INVENTORY_STATUS_META[selectedUnit.status].className}`}
              >
                {INVENTORY_STATUS_META[selectedUnit.status].label}
              </span>
            </div>
            <p>Carpet Area: {selectedUnit.carpetAreaSqFt} sq.ft. ({selectedUnit.facing} facing)</p>
            <p className="font-semibold tabular-nums">
              Base Price: {formatMinorMoney(selectedUnit.basePriceMinor, 'INR')}
            </p>
            {selectedUnit.status === 'available' ? (
              <FormField label="Buyer / Lead Name for Hold" htmlFor="hold-lead-name">
                <Input
                  id="hold-lead-name"
                  value={holdLeadName}
                  onChange={(e) => setHoldLeadName(e.target.value)}
                />
              </FormField>
            ) : null}
            {selectedUnit.heldByLead ? (
              <div className="rounded-[var(--pc-radius-input)] bg-[var(--pc-warning-soft)] p-3 text-xs text-[var(--pc-warning-soft-fg)]">
                Held for {selectedUnit.heldByLead} until {selectedUnit.holdExpiresAt}
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

export function VerificationPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['verifications'], queryFn: () => apiClient.getVerifications() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Verification & Availability Checks"
        actions={
          <Button
            size="lg"
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={async () => {
              const target = (query.data ?? []).find((v) => v.status !== 'verified');
              if (target) {
                await apiClient.updateVerification(target.id, {
                  status: 'verified',
                  checklistScore: '10/10 Checks',
                  lastAvailableConfirmed: new Date().toISOString().slice(0, 10),
                });
                await queryClient.invalidateQueries({ queryKey: ['verifications'] });
                pushToast({ title: `${target.propertyTitle} verified & confirmed available`, tone: 'success' });
              }
            }}
          >
            Verify Next Pending
          </Button>
        }
      />

      <DataTable<VerificationRecord>
        caption="Property verification checks"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(v) => v.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Approve Verification',
              onClick: async (v) => {
                if (v.status === 'verified') return;
                await apiClient.updateVerification(v.id, {
                  status: 'verified',
                  checklistScore: '10/10 Checks',
                  lastAvailableConfirmed: new Date().toISOString().slice(0, 10),
                });
                await queryClient.invalidateQueries({ queryKey: ['verifications'] });
                pushToast({ title: `${v.propertyTitle} verified`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'prop',
            header: 'Property & Owner',
            width: 260,
            render: (v) => (
              <div className="min-w-0">
                <TruncatedTextCell text={v.propertyTitle} maxLength={38} titleLabel="Property Title" />
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">Owner: {v.ownerName}</p>
              </div>
            ),
          },
          { key: 'score', header: 'Inspection Checklist', width: 150, render: (v) => v.checklistScore },
          { key: 'inspector', header: 'Inspector', width: 140, render: (v) => v.inspector },
          { key: 'checked', header: 'Last Confirmed', width: 130, render: (v) => <span className="tabular-nums">{v.lastAvailableConfirmed}</span> },
          {
            key: 'status',
            header: 'Trust Status',
            width: 110,
            render: (v) => (
              <Badge
                tone={
                  v.status === 'verified'
                    ? 'success'
                    : v.status === 'due_check'
                      ? 'warning'
                      : 'danger'
                }
              >
                {v.status}
              </Badge>
            ),
          },
        ]}
      />
    </div>
  );
}
