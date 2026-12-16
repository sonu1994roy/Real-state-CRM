import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CrmTextLink,
  DataTable,
  FilterBar,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  TruncatedTextCell,
  useToast,
} from '@propcrm/ui';
import type {
  CrmContactRecord,
  CrmSiteVisitRecord,
  CrmTaskRecord,
  MockCallLogRecord,
} from '@propcrm/api-client';
import {
  Lock,
  PhoneCall,
  Plus,
  Send,
} from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { ConfirmDialog, Customer360Drawer, exportToCsv } from '../../components/CrmHelpers';

const CONTACT_ROLES = [
  'buyer',
  'seller',
  'owner',
  'tenant',
  'landlord',
  'broker',
  'investor',
] as const;

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(8, 'Phone number required'),
  email: z.string().trim().email('Valid email required'),
  city: z.string().trim().min(2, 'City is required'),
  country: z.string().trim().min(2, 'Country is required'),
  organization: z.string().optional(),
  roles: z.array(z.enum(CONTACT_ROLES)).min(1, 'Select at least one contact role'),
  consentVersion: z.string(),
});
type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CrmContactRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<CrmContactRecord | null>(null);
  const [view360, setView360] = useState<CrmContactRecord | null>(null);

  const query = useQuery({ queryKey: ['contacts'], queryFn: () => apiClient.getContacts() });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      city: 'Mumbai',
      country: 'India',
      organization: '',
      roles: ['buyer'],
      consentVersion: 'DPDP-v1.2',
    },
  });
  const selectedRoles = watch('roles');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (query.data ?? []).filter((c) => {
      if (roleFilter !== 'all' && !c.roles.includes(roleFilter as CrmContactRecord['roles'][number])) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.organization ?? '').toLowerCase().includes(q)
      );
    });
  }, [query.data, roleFilter, search]);

  const openAdd = () => {
    setEditing(null);
    reset({
      name: '',
      phone: '',
      email: '',
      city: 'Mumbai',
      country: 'India',
      organization: '',
      roles: ['buyer'],
      consentVersion: 'DPDP-v1.2',
    });
    setModalOpen(true);
  };

  const openEdit = (c: CrmContactRecord) => {
    setEditing(c);
    reset({
      name: c.name,
      phone: c.phone,
      email: c.email,
      city: c.city,
      country: c.country,
      organization: c.organization ?? '',
      roles: c.roles,
      consentVersion: c.consentVersion,
    });
    setModalOpen(true);
  };

  const onSaveContact = async (values: ContactFormValues) => {
    const isNri = values.country !== 'India' || !values.phone.startsWith('+91');
    if (editing) {
      await apiClient.updateContact(editing.id, { ...values, isNri });
      pushToast({ title: 'Contact updated', description: values.name, tone: 'success' });
    } else {
      await apiClient.createContact({ ...values, isNri });
      pushToast({ title: 'Contact added', description: values.name, tone: 'success' });
    }
    await queryClient.invalidateQueries({ queryKey: ['contacts'] });
    setModalOpen(false);
  };

  const toggleRole = (role: (typeof CONTACT_ROLES)[number]) => {
    const exists = selectedRoles.includes(role);
    const next = exists ? selectedRoles.filter((r) => r !== role) : [...selectedRoles, role];
    setValue('roles', next.length > 0 ? next : [role], { shouldValidate: true });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Unified Contacts"
        subtitle="Single master person/organization record with roles: buyer, seller, owner, tenant, landlord, broker, investor."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={openAdd}>
            Add Contact
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search contact name, phone, org, or city..."
        chips={[
          { id: 'all', label: 'All Contacts' },
          { id: 'buyer', label: 'Buyers' },
          { id: 'owner', label: 'Owners' },
          { id: 'tenant', label: 'Tenants' },
          { id: 'broker', label: 'Brokers' },
          { id: 'investor', label: 'Investors' },
        ]}
        activeChipId={roleFilter}
        onChipSelect={setRoleFilter}
        onReset={() => {
          setSearch('');
          setRoleFilter('all');
        }}
      />

      <DataTable<CrmContactRecord>
        caption="Unified contacts"
        data={filtered}
        loading={query.isLoading}
        rowKey={(c) => c.id}
        rowHeightMode="twoLine"
        onRowClick={(c) => setView360(c)}
        onExportCsv={() => {
          exportToCsv(
            'propcrm-contacts.csv',
            filtered.map((c) => ({
              id: c.id,
              name: c.name,
              phone: c.phone,
              email: c.email,
              city: c.city,
              roles: c.roles.join('|'),
            })),
          );
          pushToast({ title: 'Exported contacts CSV', tone: 'success' });
        }}
        rowActions={{
          view: (c) => setView360(c),
          edit: (c) => openEdit(c),
          delete: (c) => setArchiveTarget(c),
          extra: [
            {
              label: 'Create Linked Lead',
              onClick: async (c) => {
                await apiClient.createLead({
                  name: c.name,
                  phone: c.phone,
                  email: c.email,
                  source: 'Referral / Existing Contact',
                });
                await queryClient.invalidateQueries({ queryKey: ['leads'] });
                await queryClient.invalidateQueries({ queryKey: ['contacts'] });
                pushToast({ title: `New lead linked to ${c.name}`, tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'name',
            header: 'Contact',
            width: 240,
            sortable: true,
            sortValue: (c) => c.name,
            render: (c) => (
              <div className="min-w-0">
                <CrmTextLink onClick={() => setView360(c)}>{c.name}</CrmTextLink>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {c.phone} · {c.email}
                </p>
              </div>
            ),
          },
          {
            key: 'roles',
            header: 'Roles',
            width: 180,
            render: (c) => (
              <div className="flex flex-wrap gap-1">
                {c.roles.slice(0, 2).map((r) => (
                  <Badge key={r} tone="primary">
                    {r}
                  </Badge>
                ))}
                {c.roles.length > 2 ? <Badge tone="neutral">+{c.roles.length - 2}</Badge> : null}
              </div>
            ),
          },
          {
            key: 'location',
            header: 'Location',
            width: 160,
            render: (c) => <TruncatedTextCell text={`${c.city} (${c.country})`} maxLength={24} titleLabel="Location" />,
          },
          {
            key: 'consent',
            header: 'DPDP Consent',
            width: 120,
            render: (c) => <Badge tone="success">{c.consentVersion}</Badge>,
          },
          {
            key: 'leads',
            header: 'Linked Leads',
            width: 110,
            align: 'right',
            render: (c) => <span className="font-semibold tabular-nums">{c.linkedLeadsCount}</span>,
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Contact — ${editing.name}` : 'Add Unified Contact'}
        description="A single contact can hold multiple roles across Builder & Brokerage pipelines."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" disabled={isSubmitting} onClick={handleSubmit(onSaveContact)}>
              {isSubmitting ? 'Saving...' : editing ? 'Save Contact' : 'Create Contact'}
            </Button>
          </>
        }
      >
        <form className="space-y-3.5" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="cnt-name" required error={errors.name?.message}>
              <Input id="cnt-name" {...register('name')} />
            </FormField>
            <FormField label="Phone" htmlFor="cnt-phone" required error={errors.phone?.message}>
              <Input id="cnt-phone" {...register('phone')} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Email" htmlFor="cnt-email" required error={errors.email?.message}>
              <Input id="cnt-email" type="email" {...register('email')} />
            </FormField>
            <FormField label="Organization / Firm" htmlFor="cnt-org">
              <Input id="cnt-org" placeholder="Optional" {...register('organization')} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="City" htmlFor="cnt-city" required error={errors.city?.message}>
              <Input id="cnt-city" {...register('city')} />
            </FormField>
            <FormField label="Country" htmlFor="cnt-country" required error={errors.country?.message}>
              <Input id="cnt-country" {...register('country')} />
            </FormField>
          </div>
          <div>
            <span className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Contact Roles
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {CONTACT_ROLES.map((role) => {
                const active = selectedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRole(role)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                      active
                        ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                        : 'border border-[var(--pc-border)] bg-[var(--pc-bg)] text-[var(--pc-text)]'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
            {errors.roles ? (
              <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.roles.message}</p>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={`Archive Contact — ${archiveTarget?.name ?? ''}`}
        description="Contact will be soft-deleted from active directories while linked compliance records stay preserved."
        confirmLabel="Archive Contact"
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (!archiveTarget) return;
          await apiClient.archiveContact(archiveTarget.id);
          await queryClient.invalidateQueries({ queryKey: ['contacts'] });
          setArchiveTarget(null);
          pushToast({ title: 'Contact archived', tone: 'info' });
        }}
      />

      {view360 ? (
        <Customer360Drawer
          open={Boolean(view360)}
          onClose={() => setView360(null)}
          contactName={view360.name}
          phone={view360.phone}
          email={view360.email}
        />
      ) : null}
    </div>
  );
}

const taskSchema = z.object({
  title: z.string().trim().min(3, 'Task title is required'),
  leadName: z.string().trim().min(2, 'Lead or Contact name is required'),
  type: z.enum(['call', 'follow_up', 'visit_prep', 'document']),
  dueAt: z.string().min(2, 'Due date/time is required'),
  priority: z.enum(['High', 'Medium', 'Low']),
  assignee: z.string().min(2, 'Assignee required'),
});
type TaskFormValues = z.infer<typeof taskSchema>;

export function TasksPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [chip, setChip] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CrmTaskRecord | null>(null);

  const query = useQuery({ queryKey: ['tasks'], queryFn: () => apiClient.getTasks() });
  const tasks = query.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      leadName: 'Rahul Menon',
      type: 'follow_up',
      dueAt: 'Today 05:30 PM',
      priority: 'High',
      assignee: 'Priya Nair',
    },
  });

  const filtered = tasks.filter((t) => {
    if (chip !== 'all' && t.window !== chip) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.leadName.toLowerCase().includes(q) ||
      t.assignee.toLowerCase().includes(q)
    );
  });

  const onSaveTask = async (values: TaskFormValues) => {
    await apiClient.createTask({
      leadId: 'LD-1001',
      leadName: values.leadName,
      title: values.title,
      type: values.type,
      dueAt: values.dueAt,
      window: values.dueAt.toLowerCase().includes('today') ? 'today' : 'upcoming',
      priority: values.priority,
      assignee: values.assignee,
    });
    await queryClient.invalidateQueries({ queryKey: ['tasks'] });
    setModalOpen(false);
    reset();
    pushToast({ title: 'Task scheduled', description: values.title, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tasks & Follow-Ups"
        subtitle="Overdue SLA tasks, today's callbacks, snooze controls, and booking document reminders."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Create Task
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter tasks, lead, or assignee..."
        chips={[
          { id: 'all', label: 'All', count: tasks.length },
          { id: 'overdue', label: 'Overdue', count: tasks.filter((t) => t.window === 'overdue').length },
          { id: 'today', label: 'Due Today', count: tasks.filter((t) => t.window === 'today').length },
          { id: 'upcoming', label: 'Upcoming', count: tasks.filter((t) => t.window === 'upcoming').length },
          { id: 'completed', label: 'Completed', count: tasks.filter((t) => t.window === 'completed').length },
        ]}
        activeChipId={chip}
        onChipSelect={setChip}
        onReset={() => {
          setSearch('');
          setChip('all');
        }}
      />

      <DataTable<CrmTaskRecord>
        caption="Follow-up tasks"
        data={filtered}
        loading={query.isLoading}
        rowKey={(t) => t.id}
        rowHeightMode="twoLine"
        rowActions={{
          view: async (t) => {
            if (t.window === 'completed') {
              await apiClient.updateTask(t.id, { window: 'today' });
              await queryClient.invalidateQueries({ queryKey: ['tasks'] });
              pushToast({ title: 'Task reopened', tone: 'info' });
            } else {
              await apiClient.updateTask(t.id, { window: 'completed' });
              await queryClient.invalidateQueries({ queryKey: ['tasks'] });
              pushToast({ title: 'Task completed', description: t.title, tone: 'success' });
            }
          },
          delete: (t) => setDeleteTarget(t),
          extra: [
            {
              label: 'Snooze +1 day',
              onClick: async (t) => {
                await apiClient.updateTask(t.id, { window: 'upcoming', dueAt: 'Tomorrow 11:00 AM' });
                await queryClient.invalidateQueries({ queryKey: ['tasks'] });
                pushToast({ title: 'Snoozed +1 day', description: t.title, tone: 'info' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'title',
            header: 'Task',
            width: 280,
            render: (t) => (
              <div className="min-w-0">
                <TruncatedTextCell text={t.title} maxLength={40} titleLabel="Task Details" />
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  Lead: {t.leadName} · {t.assignee} · {t.priority}
                </p>
              </div>
            ),
          },
          { key: 'due', header: 'Due At', width: 140, render: (t) => <span className="tabular-nums">{t.dueAt}</span> },
          {
            key: 'window',
            header: 'Status',
            width: 120,
            render: (t) => (
              <Badge
                tone={
                  t.window === 'overdue'
                    ? 'danger'
                    : t.window === 'today'
                      ? 'warning'
                      : t.window === 'completed'
                        ? 'success'
                        : 'info'
                }
              >
                {t.window}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Follow-Up Task"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" disabled={isSubmitting} onClick={handleSubmit(onSaveTask)}>
              Save Task
            </Button>
          </>
        }
      >
        <form className="space-y-3" noValidate>
          <FormField label="Task Title" htmlFor="tk-title" required error={errors.title?.message}>
            <Input id="tk-title" placeholder="e.g. Share RERA cost sheet on WhatsApp" {...register('title')} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Lead / Client" htmlFor="tk-lead" required error={errors.leadName?.message}>
              <Input id="tk-lead" {...register('leadName')} />
            </FormField>
            <FormField label="Type" htmlFor="tk-type">
              <Select id="tk-type" {...register('type')}>
                <option value="call">Phone Call</option>
                <option value="follow_up">WhatsApp Follow-up</option>
                <option value="visit_prep">Site Visit Prep</option>
                <option value="document">Document Collection</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Due Slot" htmlFor="tk-due" error={errors.dueAt?.message}>
              <Input id="tk-due" {...register('dueAt')} />
            </FormField>
            <FormField label="Priority" htmlFor="tk-prio">
              <Select id="tk-prio" {...register('priority')}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </Select>
            </FormField>
            <FormField label="Assignee" htmlFor="tk-owner">
              <Input id="tk-owner" {...register('assignee')} />
            </FormField>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task"
        description={`Delete "${deleteTarget?.title ?? ''}" from the team schedule?`}
        confirmLabel="Delete Task"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await apiClient.deleteTask(deleteTarget.id);
          await queryClient.invalidateQueries({ queryKey: ['tasks'] });
          setDeleteTarget(null);
          pushToast({ title: 'Task removed', tone: 'info' });
        }}
      />
    </div>
  );
}

export function CalendarPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [kindFilter, setKindFilter] = useState<'all' | 'Site Visit' | 'Follow-up Task'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evKind, setEvKind] = useState<'visit' | 'task'>('visit');
  const [evWhen, setEvWhen] = useState('2026-12-18 11:00 AM');
  const [evOwner, setEvOwner] = useState('Priya Nair');

  const visitsQuery = useQuery({ queryKey: ['visits'], queryFn: () => apiClient.getSiteVisits() });
  const tasksQuery = useQuery({ queryKey: ['tasks'], queryFn: () => apiClient.getTasks() });

  const events = [
    ...(visitsQuery.data ?? []).map((v) => ({
      id: v.id,
      kind: 'Site Visit' as const,
      title: `${v.leadName} — ${v.projectName}`,
      when: v.scheduledAt,
      owner: v.agentName,
      status: v.status,
    })),
    ...(tasksQuery.data ?? []).map((t) => ({
      id: t.id,
      kind: 'Follow-up Task' as const,
      title: t.title,
      when: t.dueAt,
      owner: t.assignee,
      status: t.window,
    })),
  ]
    .filter((ev) => (kindFilter === 'all' ? true : ev.kind === kindFilter))
    .sort((a, b) => a.when.localeCompare(b.when));

  const handleScheduleEvent = async () => {
    if (!evTitle.trim()) return;
    if (evKind === 'visit') {
      await apiClient.createSiteVisit({
        leadId: 'LD-1001',
        leadName: evTitle.trim(),
        projectName: 'Horizon Reserve Worli',
        scheduledAt: evWhen,
        agentName: evOwner,
        pickupLocation: 'Sales Lounge',
        status: 'scheduled',
      });
    } else {
      await apiClient.createTask({
        leadId: 'LD-1001',
        leadName: 'Active Prospect',
        title: evTitle.trim(),
        type: 'call',
        dueAt: evWhen,
        window: 'upcoming',
        priority: 'Medium',
        assignee: evOwner,
      });
    }
    await queryClient.invalidateQueries({ queryKey: ['visits'] });
    await queryClient.invalidateQueries({ queryKey: ['tasks'] });
    setModalOpen(false);
    setEvTitle('');
    pushToast({ title: 'Calendar event added', tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Unified Schedule & Calendar"
        subtitle="Chronological agenda combining site visits, agent callbacks, and SLA reminders."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Schedule Event
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(['all', 'Site Visit', 'Follow-up Task'] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kindFilter === k}
            onClick={() => setKindFilter(k)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              kindFilter === k
                ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)]'
            }`}
          >
            {k === 'all' ? 'All Events' : k}
          </button>
        ))}
      </div>

      <Card>
        <div className="divide-y divide-[var(--pc-border)]">
          {events.map((ev) => (
            <div key={ev.id} className="flex min-h-[40px] flex-wrap items-center justify-between gap-3 px-4 py-2">
              <div className="flex min-w-0 items-center gap-3">
                <Badge tone={ev.kind === 'Site Visit' ? 'primary' : 'warning'}>{ev.kind}</Badge>
                <span className="truncate text-[13px] font-medium text-[var(--pc-text)]">{ev.title}</span>
                <span className="text-[12px] text-[var(--pc-text-muted)]">· {ev.owner}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[12px] tabular-nums text-[var(--pc-text-muted)]">{ev.when}</span>
                <Badge tone={ev.status === 'completed' ? 'success' : 'neutral'}>{ev.status}</Badge>
                {ev.status !== 'completed' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      if (ev.kind === 'Site Visit') {
                        await apiClient.updateSiteVisit(ev.id, { status: 'completed' });
                        await queryClient.invalidateQueries({ queryKey: ['visits'] });
                      } else {
                        await apiClient.updateTask(ev.id, { window: 'completed' });
                        await queryClient.invalidateQueries({ queryKey: ['tasks'] });
                      }
                      pushToast({ title: 'Marked completed', tone: 'success' });
                    }}
                  >
                    Mark Done
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Calendar Event"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" onClick={() => void handleScheduleEvent()}>
              Save Event
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Event Kind" htmlFor="cal-kind">
            <Select
              id="cal-kind"
              value={evKind}
              onChange={(e) => setEvKind(e.target.value as 'visit' | 'task')}
            >
              <option value="visit">Site Visit / Virtual Walkthrough</option>
              <option value="task">Follow-up Call / Review</option>
            </Select>
          </FormField>
          <FormField label={evKind === 'visit' ? 'Client Name' : 'Task Title'} htmlFor="cal-title">
            <Input id="cal-title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Date & Time" htmlFor="cal-when">
              <Input id="cal-when" value={evWhen} onChange={(e) => setEvWhen(e.target.value)} />
            </FormField>
            <FormField label="Advisor" htmlFor="cal-owner">
              <Input id="cal-owner" value={evOwner} onChange={(e) => setEvOwner(e.target.value)} />
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

const visitSchema = z.object({
  leadName: z.string().trim().min(2, 'Buyer name required'),
  projectName: z.string().trim().min(2, 'Project required'),
  scheduledAt: z.string().min(2, 'Time slot required'),
  agentName: z.string().min(2, 'Advisor required'),
  pickupLocation: z.string().min(2, 'Pickup/Mode required'),
});
type VisitFormValues = z.infer<typeof visitSchema>;

export function VisitsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const query = useQuery({ queryKey: ['visits'], queryFn: () => apiClient.getSiteVisits() });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VisitFormValues>({
    resolver: zodResolver(visitSchema),
    defaultValues: {
      leadName: '',
      projectName: 'Horizon Reserve Worli',
      scheduledAt: '2026-12-19 04:00 PM',
      agentName: 'Rohan Kulkarni',
      pickupLocation: 'Project Experience Lounge',
    },
  });

  const filtered = (query.data ?? []).filter((v) =>
    statusFilter === 'all' ? true : v.status === statusFilter,
  );

  const onCreateVisit = async (values: VisitFormValues) => {
    await apiClient.createSiteVisit({
      leadId: 'LD-1001',
      ...values,
      status: 'scheduled',
    });
    await queryClient.invalidateQueries({ queryKey: ['visits'] });
    setModalOpen(false);
    reset();
    pushToast({ title: 'Site visit scheduled', description: `${values.leadName} (${values.scheduledAt})`, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Site Visits"
        subtitle="Manage site visit slots, agent assignments, pickup pins, and completion feedback."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Schedule Visit
          </Button>
        }
      />

      <FilterBar
        searchValue=""
        onSearchChange={() => {}}
        chips={[
          { id: 'all', label: 'All' },
          { id: 'scheduled', label: 'Scheduled' },
          { id: 'completed', label: 'Completed' },
          { id: 'rescheduled', label: 'Rescheduled' },
          { id: 'no_show', label: 'No-Show' },
        ]}
        activeChipId={statusFilter}
        onChipSelect={setStatusFilter}
      />

      <DataTable<CrmSiteVisitRecord>
        caption="Site visits"
        data={filtered}
        loading={query.isLoading}
        rowKey={(v) => v.id}
        rowHeightMode="twoLine"
        rowActions={{
          view: async (v) => {
            if (v.status !== 'completed') {
              await apiClient.updateSiteVisit(v.id, {
                status: 'completed',
                feedback: 'High interest — requested cost sheet',
              });
              await queryClient.invalidateQueries({ queryKey: ['visits'] });
              pushToast({ title: 'Visit marked completed', tone: 'success' });
            } else {
              pushToast({ title: `${v.leadName} · ${v.projectName}`, description: v.feedback || 'Visit completed', tone: 'info' });
            }
          },
          extra: [
            {
              label: 'Mark No-Show',
              onClick: async (v) => {
                await apiClient.updateSiteVisit(v.id, { status: 'no_show' });
                await queryClient.invalidateQueries({ queryKey: ['visits'] });
                pushToast({ title: 'Marked no-show — follow-up recommended', tone: 'warning' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'lead',
            header: 'Buyer & Project',
            width: 220,
            render: (v) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{v.leadName}</p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">{v.projectName}</p>
              </div>
            ),
          },
          { key: 'when', header: 'Slot', width: 140, render: (v) => <span className="tabular-nums">{v.scheduledAt}</span> },
          { key: 'agent', header: 'Agent', width: 140, render: (v) => v.agentName },
          {
            key: 'pickup',
            header: 'Pickup / Mode',
            width: 180,
            render: (v) => <TruncatedTextCell text={v.pickupLocation} maxLength={26} titleLabel="Pickup Location" />,
          },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (v) => (
              <Badge
                tone={
                  v.status === 'completed'
                    ? 'success'
                    : v.status === 'scheduled'
                      ? 'info'
                      : v.status === 'no_show'
                        ? 'danger'
                        : 'warning'
                }
              >
                {v.status}
              </Badge>
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Site Visit"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" disabled={isSubmitting} onClick={handleSubmit(onCreateVisit)}>
              Confirm Visit
            </Button>
          </>
        }
      >
        <form className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Buyer Name" htmlFor="vs-lead" required error={errors.leadName?.message}>
              <Input id="vs-lead" {...register('leadName')} />
            </FormField>
            <FormField label="Project / Residence" htmlFor="vs-proj" required error={errors.projectName?.message}>
              <Input id="vs-proj" {...register('projectName')} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Date & Slot" htmlFor="vs-slot" error={errors.scheduledAt?.message}>
              <Input id="vs-slot" {...register('scheduledAt')} />
            </FormField>
            <FormField label="Advisor" htmlFor="vs-agent">
              <Input id="vs-agent" {...register('agentName')} />
            </FormField>
            <FormField label="Pickup / Mode" htmlFor="vs-pickup">
              <Input id="vs-pickup" {...register('pickupLocation')} />
            </FormField>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const callSchema = z.object({
  leadName: z.string().trim().min(2, 'Buyer name required'),
  direction: z.enum(['Outbound', 'Inbound']),
  durationLabel: z.string().trim().min(2, 'Duration required'),
  outcome: z.enum(['Connected', 'Site Visit Fixed', 'Callback Requested', 'No Answer']),
  notes: z.string().trim().min(2, 'Outcome note required'),
});
type CallFormValues = z.infer<typeof callSchema>;

export function CallsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [outcomeChip, setOutcomeChip] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const query = useQuery({ queryKey: ['calls'], queryFn: () => apiClient.getCalls() });
  const calls = query.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CallFormValues>({
    resolver: zodResolver(callSchema),
    defaultValues: {
      leadName: 'Rahul Menon',
      direction: 'Outbound',
      durationLabel: '03m 00s',
      outcome: 'Connected',
      notes: '',
    },
  });

  const filtered = calls.filter((c) => (outcomeChip === 'all' ? true : c.outcome === outcomeChip));

  const onSaveCall = async (values: CallFormValues) => {
    await apiClient.logCall({
      leadId: 'LD-1001',
      leadName: values.leadName,
      direction: values.direction,
      durationLabel: values.durationLabel,
      outcome: values.outcome,
      notes: values.notes,
      loggedBy: 'Priya Nair',
    });
    await queryClient.invalidateQueries({ queryKey: ['calls'] });
    await queryClient.invalidateQueries({ queryKey: ['activities'] });
    setModalOpen(false);
    reset();
    pushToast({ title: 'Call logged', description: `${values.leadName} (${values.outcome})`, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Calls & Outcome Log"
        subtitle="Click-to-call telephony log, call outcomes, durations, and instant follow-up task creation."
        actions={
          <Button size="lg" leftIcon={<PhoneCall className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Log Call
          </Button>
        }
      />

      <FilterBar
        searchValue=""
        onSearchChange={() => {}}
        chips={[
          { id: 'all', label: 'All Calls', count: calls.length },
          { id: 'Site Visit Fixed', label: 'Site Visit Fixed' },
          { id: 'Connected', label: 'Connected' },
          { id: 'Callback Requested', label: 'Callback' },
          { id: 'No Answer', label: 'No Answer' },
        ]}
        activeChipId={outcomeChip}
        onChipSelect={setOutcomeChip}
      />

      <DataTable<MockCallLogRecord>
        caption="Telephony call logs"
        data={filtered}
        loading={query.isLoading}
        rowKey={(c) => c.id}
        rowHeightMode="twoLine"
        rowActions={{
          view: (c) => pushToast({ title: `Dialing ${c.leadName} via Cloud Telephony...`, tone: 'info' }),
          extra: [
            {
              label: 'Add Follow-up Task',
              onClick: async (c) => {
                await apiClient.createTask({
                  leadId: c.leadId,
                  leadName: c.leadName,
                  title: `Follow-up after ${c.outcome} call`,
                  type: 'call',
                  dueAt: 'Tomorrow 11:00 AM',
                  window: 'upcoming',
                  priority: 'High',
                  assignee: c.loggedBy,
                });
                await queryClient.invalidateQueries({ queryKey: ['tasks'] });
                pushToast({ title: 'Follow-up task added', tone: 'success' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'lead',
            header: 'Buyer / Contact',
            width: 220,
            render: (c) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{c.leadName}</p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  Logged by {c.loggedBy} · {c.loggedAt}
                </p>
              </div>
            ),
          },
          { key: 'dir', header: 'Direction', width: 110, render: (c) => <Badge tone="neutral">{c.direction}</Badge> },
          {
            key: 'dur',
            header: 'Duration',
            width: 96,
            align: 'right',
            render: (c) => <span className="tabular-nums">{c.durationLabel}</span>,
          },
          {
            key: 'outcome',
            header: 'Outcome',
            width: 140,
            render: (c) => (
              <Badge
                tone={
                  c.outcome === 'Site Visit Fixed' || c.outcome === 'Connected'
                    ? 'success'
                    : c.outcome === 'Callback Requested'
                      ? 'warning'
                      : 'danger'
                }
              >
                {c.outcome}
              </Badge>
            ),
          },
          {
            key: 'notes',
            header: 'Summary',
            width: 220,
            render: (c) => <TruncatedTextCell text={c.notes} maxLength={36} titleLabel="Call Summary" />,
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Customer Call"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" disabled={isSubmitting} onClick={handleSubmit(onSaveCall)}>
              Save Call Log
            </Button>
          </>
        }
      >
        <form className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Buyer Name" htmlFor="cl-name" error={errors.leadName?.message}>
              <Input id="cl-name" {...register('leadName')} />
            </FormField>
            <FormField label="Duration" htmlFor="cl-dur" error={errors.durationLabel?.message}>
              <Input id="cl-dur" placeholder="04m 15s" {...register('durationLabel')} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Direction" htmlFor="cl-dir">
              <Select id="cl-dir" {...register('direction')}>
                <option value="Outbound">Outbound</option>
                <option value="Inbound">Inbound</option>
              </Select>
            </FormField>
            <FormField label="Outcome" htmlFor="cl-out">
              <Select id="cl-out" {...register('outcome')}>
                <option value="Connected">Connected</option>
                <option value="Site Visit Fixed">Site Visit Fixed</option>
                <option value="Callback Requested">Callback Requested</option>
                <option value="No Answer">No Answer</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Call Summary & Next Action" htmlFor="cl-notes" error={errors.notes?.message}>
            <Input id="cl-notes" placeholder="Buyer asked for 28th floor payment schedule..." {...register('notes')} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}

export function InboxPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['conversations'], queryFn: () => apiClient.getConversations() });
  const templatesQuery = useQuery({ queryKey: ['templates'], queryFn: () => apiClient.getTemplates() });

  const conversations = query.data ?? [];
  const [selectedId, setSelectedId] = useState<string>('CNV-01');
  const [draftMsg, setDraftMsg] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'open24h' | 'closed24h'>('all');
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const filteredConversations = conversations.filter((c) => {
    if (filterMode === 'open24h') return c.windowOpen24h;
    if (filterMode === 'closed24h') return !c.windowOpen24h;
    return true;
  });

  const active =
    filteredConversations.find((c) => c.id === selectedId) ??
    filteredConversations[0] ??
    conversations[0];

  const handleSend = async () => {
    if (!active || !draftMsg.trim()) return;
    await apiClient.sendConversationMessage(active.id, draftMsg.trim(), isInternalNote);
    setDraftMsg('');
    setIsInternalNote(false);
    await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    pushToast({
      title: isInternalNote ? 'Internal note saved' : 'WhatsApp reply dispatched',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shared WhatsApp & Comms Inbox"
        subtitle="24-hour WhatsApp service window enforcement, opt-in guardrails, internal notes, and Meta templates."
        actions={
          <Button variant="outline" onClick={() => setTemplateModalOpen(true)}>
            Send Approved Template
          </Button>
        }
      />

      <div className="flex gap-2">
        {(
          [
            { id: 'all', label: 'All Chats' },
            { id: 'open24h', label: '24h Window Open' },
            { id: 'closed24h', label: 'Template Required' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={filterMode === tab.id}
            onClick={() => setFilterMode(tab.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              filterMode === tab.id
                ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <h2 className="text-sm font-semibold">Conversations ({filteredConversations.length})</h2>
          </CardHeader>
          <div className="divide-y divide-[var(--pc-border)]">
            {filteredConversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelectedId(conv.id)}
                className={`w-full cursor-pointer p-3.5 text-left transition ${
                  active?.id === conv.id
                    ? 'bg-[var(--pc-primary-soft)]/50'
                    : 'hover:bg-[var(--pc-surface-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{conv.contactName}</span>
                  <span className="text-[11px] text-[var(--pc-text-muted)]">
                    {conv.lastMessageAt}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-[var(--pc-text-secondary)]">
                  {conv.lastMessagePreview}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Badge tone={conv.windowOpen24h ? 'success' : 'warning'}>
                    {conv.windowOpen24h ? '24h Open' : 'Template Only'}
                  </Badge>
                  {conv.optInStatus === 'opted_out' ? (
                    <Badge tone="danger">Opted Out</Badge>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col lg:col-span-8">
          {active ? (
            <>
              <CardHeader>
                <div>
                  <h2 className="text-sm font-semibold">
                    {active.contactName} · {active.phone}
                  </h2>
                  <p className="text-xs text-[var(--pc-text-muted)]">
                    Assigned to {active.assignedTo}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={active.optInStatus === 'opted_in' ? 'success' : 'danger'}>
                    {active.optInStatus === 'opted_in' ? 'Opted In' : 'Opted Out (Blocked)'}
                  </Badge>
                  <Badge tone={active.windowOpen24h ? 'info' : 'warning'}>
                    {active.windowOpen24h ? '24h Window Active' : '24h Window Closed'}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="flex-1 space-y-3">
                {active.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-lg rounded-[var(--pc-radius-input)] p-3 text-sm ${
                      msg.isInternalNote
                        ? 'border border-[var(--pc-warning)]/40 bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]'
                        : msg.sender === 'customer'
                          ? 'border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]'
                          : 'ml-auto bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold opacity-80">
                      {msg.authorName} {msg.isInternalNote ? '(Internal Note)' : ''} · {msg.timestamp}
                    </p>
                    <p className="mt-1">{msg.body}</p>
                  </div>
                ))}
              </CardContent>

              <div className="space-y-2 border-t border-[var(--pc-border)] p-3">
                <label className="flex items-center gap-2 text-xs text-[var(--pc-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                  />
                  <span>Internal team note only (not sent to customer)</span>
                </label>

                {!isInternalNote && (active.optInStatus === 'opted_out' || !active.windowOpen24h) ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--pc-radius-input)] bg-[var(--pc-surface-muted)] px-3 py-2 text-xs text-[var(--pc-text-secondary)]">
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5" />
                      {active.optInStatus === 'opted_out'
                        ? 'Contact opted out. All outbound WhatsApp sends are blocked by compliance.'
                        : '24-hour session window expired. Use an approved Meta template to re-initiate.'}
                    </span>
                    {active.optInStatus === 'opted_in' ? (
                      <Button size="sm" variant="outline" onClick={() => setTemplateModalOpen(true)}>
                        Pick Template
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder={
                        isInternalNote
                          ? 'Add private team note...'
                          : 'Reply to customer on WhatsApp...'
                      }
                      aria-label="WhatsApp reply or note"
                    />
                    <Button leftIcon={<Send className="h-3.5 w-3.5" />} onClick={() => void handleSend()}>
                      {isInternalNote ? 'Save Note' : 'Send'}
                    </Button>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </Card>
      </div>

      <Modal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Send Approved WhatsApp Template"
        description={
          active?.optInStatus === 'opted_out'
            ? 'Blocked: recipient opted out.'
            : `Target: ${active?.contactName ?? ''} (${active?.phone ?? ''})`
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setTemplateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="lg"
              disabled={!active || active.optInStatus === 'opted_out' || !selectedTemplate}
              onClick={async () => {
                if (!active || !selectedTemplate) return;
                await apiClient.sendConversationMessage(
                  active.id,
                  `[Template Dispatch] ${selectedTemplate}`,
                  false,
                );
                await queryClient.invalidateQueries({ queryKey: ['conversations'] });
                setTemplateModalOpen(false);
                pushToast({ title: 'Approved template dispatched', tone: 'success' });
              }}
            >
              Send Template
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {(templatesQuery.data ?? [])
            .filter((t) => t.approvalStatus === 'approved')
            .map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedTemplate(tpl.bodyPreview)}
                className={`w-full rounded-[4px] border p-3 text-left text-xs ${
                  selectedTemplate === tpl.bodyPreview
                    ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)]/50'
                    : 'border-[var(--pc-border)]'
                }`}
              >
                <p className="font-mono font-semibold text-[var(--pc-text)]">
                  {tpl.name} ({tpl.category})
                </p>
                <p className="mt-1 text-[var(--pc-text-secondary)]">{tpl.bodyPreview}</p>
              </button>
            ))}
        </div>
      </Modal>
    </div>
  );
}
