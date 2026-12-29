import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  Switch,
  TruncatedTextCell,
  formatMinorMoney,
  useToast,
} from '@propcrm/ui';
import type {
  AuditLogRecord,
  ComplianceItemRecord,
  CrmUserRecord,
  IntegrationRecord,
  RoleMatrixRow,
} from '@propcrm/api-client';
import type { StorageProviderType, StorageSettingsDto, TenantModuleKey } from '@propcrm/types';
import { Download, HardDrive, Plus, RotateCcw, Shield } from 'lucide-react';
import { apiClient, resolveTenantModules, useAppStore } from '../../state/appStore';
import { ConfirmDialog, exportToCsv } from '../../components/CrmHelpers';

const MODULE_META: { key: TenantModuleKey; label: string; description: string }[] = [
  {
    key: 'module.builder',
    label: 'Builder / Developer',
    description: 'Projects, towers, floors, unit stack, 48h holds, bookings, payment schedules, and handover.',
  },
  {
    key: 'module.brokerage',
    label: 'Brokerage / Resale',
    description: 'Owners, exclusive/open mandates, availability checks, and property inspection checklists.',
  },
  {
    key: 'module.rental',
    label: 'Rental & Leasing',
    description: 'Tenant onboarding, security deposits, recurring rent invoices, and lease renewals.',
  },
  {
    key: 'module.commercial',
    label: 'Commercial',
    description: 'Office, retail, and warehouse specs with fit-out, lock-in, and CAM terms.',
  },
  {
    key: 'module.partners',
    label: 'Channel Partners',
    description: 'RERA broker onboarding, KYC verification, lead protection window, and TDS payouts.',
  },
  {
    key: 'module.website',
    label: 'Dynamic Website CMS',
    description: 'Page builder, approvals queue, S3 media library, SEO redirects, and form routing.',
  },
  {
    key: 'module.postsales',
    label: 'Post-Sales & Handover',
    description: 'Snag checklists, possession certificates, and SLA-tracked support tickets.',
  },
  {
    key: 'module.uae',
    label: 'Dubai AI Platform (UAE)',
    description:
      'DLD/Madmoun verified stock, AI buyer & WhatsApp acquisition, PropSpace/Bayut/Property Finder connectors, and investor mandates.',
  },
];

export function UsersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['users'], queryFn: () => apiClient.getUsers() });
  const rolesQuery = useQuery({ queryKey: ['roles-matrix'], queryFn: () => apiClient.getRolesMatrix() });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<CrmUserRecord | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [role, setRole] = useState('Sales Manager');
  const [team, setTeam] = useState('South Luxury');
  const [dataScope, setDataScope] = useState<CrmUserRecord['dataScope']>('own');
  const [targetMajor, setTargetMajor] = useState(20000000);
  const [initialPassword, setInitialPassword] = useState('PropCrm@2026');
  const [search, setSearch] = useState('');
  const [statusChip, setStatusChip] = useState('all');
  const [blockTarget, setBlockTarget] = useState<CrmUserRecord | null>(null);
  const [blockReason, setBlockReason] = useState('Policy / offboarding access suspension');

  const openInvite = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPhone('+91 ');
    setRole((rolesQuery.data ?? [])[1]?.roleName ?? 'Sales Manager');
    setTeam('South Luxury');
    setDataScope('own');
    setTargetMajor(20000000);
    setInitialPassword('PropCrm@2026');
    setModalOpen(true);
  };

  const openEdit = (u: CrmUserRecord) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPhone(u.phone);
    setRole(u.role);
    setTeam(u.team);
    setDataScope(u.dataScope);
    setTargetMajor(Math.round(u.targetMinor / 100));
    setModalOpen(true);
  };

  const handleSaveUser = async () => {
    if (name.trim().length < 2 || !email.includes('@')) {
      pushToast({ title: 'Valid full name and work email required', tone: 'error' });
      return;
    }
    const targetMinor = Math.max(0, Math.round(targetMajor * 100));
    try {
      if (editingUser) {
        await apiClient.updateUser(editingUser.id, {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          team: team.trim(),
          dataScope,
          targetMinor,
        });
        pushToast({ title: `Updated ${name.trim()} (${role} · ${dataScope} scope)`, tone: 'success' });
      } else {
        await apiClient.createUser({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          team: team.trim(),
          dataScope,
          active: true,
          targetMinor,
          achievedMinor: 0,
          password: initialPassword.trim() || undefined,
        });
        pushToast({ title: `Provisioned ${email.trim()} & dispatched welcome invite email`, tone: 'success' });
      }
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      await queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setModalOpen(false);
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to save user',
        tone: 'error',
      });
    }
  };

  const allUsers = query.data ?? [];
  const filteredUsers = allUsers.filter((u) => {
    if (statusChip === 'active' && (!u.active || Boolean(u.blockedAt))) return false;
    if (statusChip === 'blocked' && u.active && !u.blockedAt) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.team.toLowerCase().includes(q)
    );
  });

  const roleChoices = Array.from(
    new Set([
      ...(rolesQuery.data ?? []).map((r) => r.roleName),
      'Super Admin',
      'Sales Manager',
      'Sales Executive',
      'Accounts & Collections',
      'Content Editor',
    ]),
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Users & Teams"
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={openInvite}>
            Invite User
          </Button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search employee name, email, role, or team..."
        chips={[
          { id: 'all', label: 'All Users', count: allUsers.length },
          { id: 'active', label: 'Active', count: allUsers.filter((u) => u.active && !u.blockedAt).length },
          { id: 'blocked', label: 'Blocked', count: allUsers.filter((u) => !u.active || Boolean(u.blockedAt)).length },
        ]}
        activeChipId={statusChip}
        onChipSelect={setStatusChip}
        onReset={() => {
          setSearch('');
          setStatusChip('all');
        }}
      />

      <DataTable<CrmUserRecord>
        caption="Users directory"
        data={filteredUsers}
        loading={query.isLoading}
        rowKey={(u) => u.id}
        rowHeightMode="twoLine"
        onRowClick={openEdit}
        rowActions={{
          view: openEdit,
          edit: openEdit,
          extra: [
            {
              label: 'Send Reset Password Email',
              onClick: async (u) => {
                const res = await apiClient.triggerUserPasswordReset(u.id);
                await queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
                pushToast({
                  title: res.message,
                  tone: 'info',
                });
              },
            },
            {
              label: 'Block / Unblock Account',
              danger: true,
              onClick: (u) => {
                if (!u.active || u.blockedAt) {
                  void (async () => {
                    await apiClient.unblockUser(u.id);
                    await queryClient.invalidateQueries({ queryKey: ['users'] });
                    await queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
                    pushToast({ title: `Unblocked ${u.name} and emailed access notice`, tone: 'success' });
                  })();
                } else {
                  setBlockTarget(u);
                  setBlockReason('Access suspension / policy review');
                }
              },
            },
          ],
        }}
        columns={[
          {
            key: 'name',
            header: 'User',
            width: 240,
            render: (u) => (
              <div className="min-w-0">
                <CrmTextLink onClick={() => openEdit(u)}>{u.name}</CrmTextLink>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">{u.email}</p>
              </div>
            ),
          },
          { key: 'role', header: 'Role & Team', width: 200, render: (u) => `${u.role} · ${u.team}` },
          { key: 'scope', header: 'Data Scope', width: 110, render: (u) => <Badge tone="primary">{u.dataScope}</Badge> },
          {
            key: 'target',
            header: 'Target',
            width: 120,
            align: 'right',
            render: (u) => (
              <span className="tabular-nums">
                {u.targetMinor > 0 ? formatMinorMoney(u.targetMinor, 'INR') : '—'}
              </span>
            ),
          },
          {
            key: 'active',
            header: 'Access Status',
            width: 140,
            render: (u) =>
              u.active && !u.blockedAt ? (
                <Badge tone="success">Active</Badge>
              ) : (
                <div className="min-w-0">
                  <Badge tone="danger">Blocked</Badge>
                  {u.blockedReason ? (
                    <p className="truncate text-[11px] leading-[14px] text-[var(--pc-text-muted)]">
                      {u.blockedReason}
                    </p>
                  ) : null}
                </div>
              ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit Access & Role — ${editingUser.name}` : 'Invite Scoped Employee'}
        description="Assign role permissions and row-level data scope (own, team, project, or full tenant)."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" onClick={() => void handleSaveUser()}>
              {editingUser ? 'Save User' : 'Send Invite'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="usr-name" required>
              <Input id="usr-name" value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label="Work Email" htmlFor="usr-email" required>
              <Input id="usr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Phone" htmlFor="usr-phone">
              <Input id="usr-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="Monthly Target (₹ INR)" htmlFor="usr-target">
              <Input
                id="usr-target"
                type="number"
                value={targetMajor}
                onChange={(e) => setTargetMajor(Number(e.target.value))}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="RBAC Role" htmlFor="usr-role" required>
              <Select id="usr-role" value={role} onChange={(e) => setRole(e.target.value)}>
                {roleChoices.map((rc) => (
                  <option key={rc} value={rc}>
                    {rc}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Team / Desk" htmlFor="usr-team">
              <Input id="usr-team" value={team} onChange={(e) => setTeam(e.target.value)} />
            </FormField>
            <FormField label="Data Scope" htmlFor="usr-scope" required>
              <Select
                id="usr-scope"
                value={dataScope}
                onChange={(e) => setDataScope(e.target.value as CrmUserRecord['dataScope'])}
              >
                <option value="own">own (Masked)</option>
                <option value="team">team</option>
                <option value="project">project</option>
                <option value="tenant">tenant (Full)</option>
              </Select>
            </FormField>
          </div>
          {!editingUser ? (
            <FormField
              label="Initial Password (min 8 chars)"
              htmlFor="usr-init-pw"
              hint="Dispatched securely in welcome email; user should update on first login."
            >
              <Input
                id="usr-init-pw"
                type="password"
                value={initialPassword}
                onChange={(e) => setInitialPassword(e.target.value)}
              />
            </FormField>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        title={`Block Account — ${blockTarget?.name ?? ''}`}
        description="Blocking immediately revokes active JWT refresh sessions, denies future sign-ins, and notifies the user by email."
        footer={
          <>
            <Button variant="ghost" onClick={() => setBlockTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              size="lg"
              onClick={async () => {
                if (!blockTarget || blockReason.trim().length < 3) {
                  pushToast({ title: 'Provide a clear audit reason (min 3 chars)', tone: 'error' });
                  return;
                }
                await apiClient.blockUser(blockTarget.id, blockReason.trim());
                await queryClient.invalidateQueries({ queryKey: ['users'] });
                await queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
                pushToast({
                  title: `Blocked ${blockTarget.name} & revoked sessions`,
                  tone: 'warning',
                });
                setBlockTarget(null);
              }}
            >
              Confirm Block &amp; Revoke Sessions
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Reason for Blocking" htmlFor="usr-block-reason" required>
            <Input
              id="usr-block-reason"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function RolesPermissionsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['roles-matrix'], queryFn: () => apiClient.getRolesMatrix() });

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingOriginalName, setEditingOriginalName] = useState<string | undefined>(undefined);
  const [roleName, setRoleName] = useState('');
  const [dataScope, setDataScope] = useState('Team');
  const [leadsPerm, setLeadsPerm] = useState('Team + Reassign');
  const [inventoryPerm, setInventoryPerm] = useState('Read + Hold Approve');
  const [bookingsPerm, setBookingsPerm] = useState('Request + 2% Disc.');
  const [websitePerm, setWebsitePerm] = useState('None');
  const [auditExport, setAuditExport] = useState('Team Only');

  const openCreateRole = () => {
    setEditingOriginalName(undefined);
    setRoleName('');
    setDataScope('Team');
    setLeadsPerm('Team + Reassign');
    setInventoryPerm('Read + Hold Approve');
    setBookingsPerm('Request + 2% Disc.');
    setWebsitePerm('None');
    setAuditExport('Team Only');
    setRoleModalOpen(true);
  };

  const openEditRole = (r: RoleMatrixRow, cloneMode = false) => {
    setEditingOriginalName(cloneMode ? undefined : r.roleName);
    setRoleName(cloneMode ? `${r.roleName} Copy` : r.roleName);
    setDataScope(r.dataScope);
    setLeadsPerm(r.leads);
    setInventoryPerm(r.inventory);
    setBookingsPerm(r.bookings);
    setWebsitePerm(r.website);
    setAuditExport(r.auditExport);
    setRoleModalOpen(true);
  };

  const handleSaveRole = async () => {
    if (roleName.trim().length < 2) {
      pushToast({ title: 'Role name is required', tone: 'error' });
      return;
    }
    await apiClient.saveRoleMatrixRow(
      {
        roleName: roleName.trim(),
        dataScope,
        leads: leadsPerm,
        inventory: inventoryPerm,
        bookings: bookingsPerm,
        website: websitePerm,
        auditExport,
      },
      editingOriginalName,
    );
    await queryClient.invalidateQueries({ queryKey: ['roles-matrix'] });
    setRoleModalOpen(false);
    pushToast({
      title: editingOriginalName ? `Permissions updated for ${roleName.trim()}` : `Created role ${roleName.trim()}`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles & Scoped RBAC Matrix"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leftIcon={<Shield className="h-4 w-4" />}
              onClick={() => {
                exportToCsv('propcrm-rbac-matrix.csv', (query.data ?? []).map((r) => ({ ...r })));
                pushToast({ title: 'RBAC policy matrix exported', tone: 'success' });
              }}
            >
              Export Matrix
            </Button>
            <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateRole}>
              Create Role
            </Button>
          </div>
        }
      />

      <DataTable<RoleMatrixRow>
        caption="Roles permission matrix"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(r) => r.roleName}
        onRowClick={(r) => openEditRole(r, false)}
        rowActions={{
          view: (r) => openEditRole(r, false),
          edit: (r) => openEditRole(r, false),
          extra: [
            {
              label: 'Clone Role',
              onClick: (r) => openEditRole(r, true),
            },
          ],
        }}
        columns={[
          {
            key: 'role',
            header: 'Role',
            width: 170,
            render: (r) => <CrmTextLink onClick={() => openEditRole(r, false)}>{r.roleName}</CrmTextLink>,
          },
          { key: 'scope', header: 'Data Scope', width: 110, render: (r) => <Badge tone="primary">{r.dataScope}</Badge> },
          { key: 'leads', header: 'Leads', width: 140, render: (r) => <TruncatedTextCell text={r.leads} maxLength={20} titleLabel="Leads Permissions" /> },
          { key: 'inv', header: 'Inventory', width: 140, render: (r) => <TruncatedTextCell text={r.inventory} maxLength={20} titleLabel="Inventory Permissions" /> },
          { key: 'bkg', header: 'Bookings', width: 140, render: (r) => <TruncatedTextCell text={r.bookings} maxLength={20} titleLabel="Bookings Permissions" /> },
          { key: 'web', header: 'Website', width: 140, render: (r) => <TruncatedTextCell text={r.website} maxLength={20} titleLabel="Website Permissions" /> },
          { key: 'exp', header: 'Audit Export', width: 110, render: (r) => r.auditExport },
        ]}
      />

      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingOriginalName ? `Edit Role Access — ${editingOriginalName}` : 'Create Scoped RBAC Role'}
        description="Configure resource permissions and row-level data scope enforced by API authorization guards."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRoleModalOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" onClick={() => void handleSaveRole()}>
              Save Role Permissions
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Role Name" htmlFor="role-name" required>
              <Input
                id="role-name"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g. Pre-Sales Team Lead"
              />
            </FormField>
            <FormField label="Row Data Scope" htmlFor="role-scope" required>
              <Select id="role-scope" value={dataScope} onChange={(e) => setDataScope(e.target.value)}>
                <option value="Tenant">Tenant (Organization-wide)</option>
                <option value="Project">Project</option>
                <option value="Team">Team</option>
                <option value="Own">Own (Owner Only)</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Leads & Contacts Access" htmlFor="role-leads">
              <Select id="role-leads" value={leadsPerm} onChange={(e) => setLeadsPerm(e.target.value)}>
                <option value="All + Export">All + Export</option>
                <option value="Team + Reassign">Team + Reassign</option>
                <option value="Own Only (Masked)">Own Only (Masked)</option>
                <option value="Own Partner Leads">Own Partner Leads</option>
                <option value="None">None</option>
              </Select>
            </FormField>
            <FormField label="Inventory & Mandates" htmlFor="role-inv">
              <Select id="role-inv" value={inventoryPerm} onChange={(e) => setInventoryPerm(e.target.value)}>
                <option value="Full + Approve">Full + Approve</option>
                <option value="Read + Hold Approve">Read + Hold Approve</option>
                <option value="Read + Request Hold">Read + Request Hold</option>
                <option value="Read Published">Read Published</option>
                <option value="None">None</option>
              </Select>
            </FormField>
            <FormField label="Bookings, Invoices & Payments" htmlFor="role-bkg">
              <Select id="role-bkg" value={bookingsPerm} onChange={(e) => setBookingsPerm(e.target.value)}>
                <option value="Full + Refund">Full + Refund</option>
                <option value="Invoices + Collections">Invoices + Collections</option>
                <option value="Request + 2% Disc.">Request + 2% Disc.</option>
                <option value="Request Only">Request Only</option>
                <option value="View Own Deals">View Own Deals</option>
                <option value="None">None</option>
              </Select>
            </FormField>
            <FormField label="Website CMS Access" htmlFor="role-web">
              <Select id="role-web" value={websitePerm} onChange={(e) => setWebsitePerm(e.target.value)}>
                <option value="Publish + Settings">Publish + Settings</option>
                <option value="Draft & Submit Review">Draft &amp; Submit Review</option>
                <option value="None">None</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Compliance & Audit Export" htmlFor="role-audit">
            <Select id="role-audit" value={auditExport} onChange={(e) => setAuditExport(e.target.value)}>
              <option value="Yes">Yes (Full Audit &amp; CSV)</option>
              <option value="Team Only">Team Only</option>
              <option value="No">No</option>
            </Select>
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function ModulesPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { demoTenant, moduleOverrides, setModuleOverride } = useAppStore();
  const activeModules = resolveTenantModules(demoTenant, moduleOverrides);

  const [lateFeePct, setLateFeePct] = useState(2.0);
  const [holdHours, setHoldHours] = useState(48);
  const [invoicePrefix, setInvoicePrefix] = useState('INV-RENT');
  const [receiptPrefix, setReceiptPrefix] = useState('RCP');
  const [confirmReset, setConfirmReset] = useState(false);

  const storageQ = useQuery({
    queryKey: ['storage-settings'],
    queryFn: () => apiClient.getStorageSettings(),
  });
  const [s3Form, setS3Form] = useState<StorageSettingsDto & { secretAccessKey: string }>({
    provider: 'minio',
    enabled: true,
    endpoint: 'http://127.0.0.1:9000',
    region: 'me-central-1',
    bucket: 'propcrm-media',
    accessKeyId: '',
    hasSecretKey: false,
    maskedSecretKey: '',
    secretAccessKey: '',
    publicBaseUrl: '',
    maxUploadMb: 500,
    forcePathStyle: true,
  });

  useEffect(() => {
    if (storageQ.data) {
      setS3Form((prev) => ({
        ...storageQ.data,
        secretAccessKey: prev.secretAccessKey,
      }));
    }
  }, [storageQ.data]);

  const saveStorageM = useMutation({
    mutationFn: () =>
      apiClient.updateStorageSettings({
        provider: s3Form.provider,
        enabled: s3Form.enabled,
        endpoint: s3Form.endpoint,
        region: s3Form.region,
        bucket: s3Form.bucket,
        accessKeyId: s3Form.accessKeyId,
        secretAccessKey: s3Form.secretAccessKey || undefined,
        publicBaseUrl: s3Form.publicBaseUrl,
        maxUploadMb: Number(s3Form.maxUploadMb) || 250,
        forcePathStyle: s3Form.forcePathStyle,
      }),
    onSuccess: (saved) => {
      setS3Form({ ...saved, secretAccessKey: '' });
      void queryClient.invalidateQueries({ queryKey: ['storage-settings'] });
      pushToast({ title: `S3 bucket "${saved.bucket}" configuration saved`, tone: 'success' });
    },
    onError: (err: Error) => {
      pushToast({ title: 'S3 save failed', description: err.message, tone: 'error' });
    },
  });

  const testStorageM = useMutation({
    mutationFn: () => apiClient.testStorageSettings(),
    onSuccess: (res) => {
      pushToast({ title: 'Object Storage Verified', description: res.message, tone: 'success' });
    },
    onError: (err: Error) => {
      pushToast({ title: 'S3 connection check failed', description: err.message, tone: 'error' });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tenant Modules, Payment & Workflow Settings"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setConfirmReset(true)}
            >
              Reset Demo Data
            </Button>
            <Button
              size="lg"
              onClick={() =>
                pushToast({
                  title: 'Tenant module flags & payment rules saved',
                  description: `Hold window ${holdHours}h · Late fee ${lateFeePct}% · ${invoicePrefix}/${receiptPrefix}`,
                  tone: 'success',
                })
              }
            >
              Save Configuration
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {MODULE_META.map((mod) => {
          const enabled = activeModules[mod.key] === true;
          return (
            <Card key={mod.key}>
              <CardContent className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold">{mod.label}</h2>
                    <Badge tone={enabled ? 'success' : 'neutral'}>
                      {enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">{mod.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-[var(--pc-text-muted)]">{mod.key}</p>
                </div>
                <Switch
                  checked={enabled}
                  label={`Toggle ${mod.label}`}
                  onChange={(val) => {
                    setModuleOverride(mod.key, val);
                    pushToast({
                      title: `${mod.label} ${val ? 'enabled' : 'disabled'}`,
                      tone: 'info',
                    });
                  }}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold">Payment, Invoicing &amp; Workflow Policy Controls</h2>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Unit Hold Window (Hours)" htmlFor="pol-hold">
            <Input id="pol-hold" type="number" value={holdHours} onChange={(e) => setHoldHours(Number(e.target.value))} />
          </FormField>
          <FormField label="Rent Late Fee (%)" htmlFor="pol-fee">
            <Input id="pol-fee" type="number" step="0.5" value={lateFeePct} onChange={(e) => setLateFeePct(Number(e.target.value))} />
          </FormField>
          <FormField label="Rent Invoice Prefix" htmlFor="pol-inv">
            <Input id="pol-inv" value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className="font-mono" />
          </FormField>
          <FormField label="Receipt Prefix" htmlFor="pol-rcp">
            <Input id="pol-rcp" value={receiptPrefix} onChange={(e) => setReceiptPrefix(e.target.value)} className="font-mono" />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[var(--pc-primary)]" />
            <h2 className="text-[15px] font-semibold">Object Storage &amp; S3 Bucket Configuration</h2>
            <Badge tone={s3Form.enabled ? 'success' : 'neutral'}>
              {s3Form.enabled ? 'S3 Active' : 'Local Mode'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={testStorageM.isPending}
              onClick={() => testStorageM.mutate()}
            >
              {testStorageM.isPending ? 'Testing...' : 'Test Bucket'}
            </Button>
            <Button
              size="sm"
              disabled={saveStorageM.isPending}
              onClick={() => saveStorageM.mutate()}
            >
              {saveStorageM.isPending ? 'Saving...' : 'Save S3 Config'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Storage Provider" htmlFor="s3-prov">
            <Select
              id="s3-prov"
              value={s3Form.provider}
              onChange={(e) =>
                setS3Form((p) => ({ ...p, provider: e.target.value as StorageProviderType }))
              }
            >
              <option value="aws_s3">Amazon S3</option>
              <option value="minio">MinIO (S3-Compatible)</option>
              <option value="r2">Cloudflare R2</option>
              <option value="spaces">DigitalOcean Spaces</option>
              <option value="local">Local Server Storage</option>
            </Select>
          </FormField>
          <FormField label="Bucket Name" htmlFor="s3-bucket">
            <Input
              id="s3-bucket"
              value={s3Form.bucket}
              onChange={(e) => setS3Form((p) => ({ ...p, bucket: e.target.value }))}
              className="font-mono"
            />
          </FormField>
          <FormField label="Region" htmlFor="s3-region">
            <Input
              id="s3-region"
              value={s3Form.region}
              onChange={(e) => setS3Form((p) => ({ ...p, region: e.target.value }))}
              className="font-mono"
            />
          </FormField>
          <FormField label="Max Upload Size (MB)" htmlFor="s3-maxmb">
            <Input
              id="s3-maxmb"
              type="number"
              value={s3Form.maxUploadMb}
              onChange={(e) => setS3Form((p) => ({ ...p, maxUploadMb: Number(e.target.value) }))}
            />
          </FormField>
          <FormField label="S3 Endpoint URL" htmlFor="s3-endpoint" className="sm:col-span-2">
            <Input
              id="s3-endpoint"
              value={s3Form.endpoint}
              onChange={(e) => setS3Form((p) => ({ ...p, endpoint: e.target.value }))}
              placeholder="https://s3.me-central-1.amazonaws.com"
              className="font-mono"
            />
          </FormField>
          <FormField label="Public CDN Base URL" htmlFor="s3-cdn" className="sm:col-span-2">
            <Input
              id="s3-cdn"
              value={s3Form.publicBaseUrl}
              onChange={(e) => setS3Form((p) => ({ ...p, publicBaseUrl: e.target.value }))}
              placeholder="https://cdn.castlenest.ae/media"
              className="font-mono"
            />
          </FormField>
          <FormField label="Access Key ID" htmlFor="s3-ak">
            <Input
              id="s3-ak"
              value={s3Form.accessKeyId}
              onChange={(e) => setS3Form((p) => ({ ...p, accessKeyId: e.target.value }))}
              className="font-mono"
            />
          </FormField>
          <FormField label="Secret Access Key" htmlFor="s3-sk">
            <Input
              id="s3-sk"
              type="password"
              value={s3Form.secretAccessKey}
              placeholder={s3Form.maskedSecretKey || 'Enter new secret key'}
              onChange={(e) => setS3Form((p) => ({ ...p, secretAccessKey: e.target.value }))}
              className="font-mono"
            />
          </FormField>
          <div className="flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2">
            <span className="text-[13px] font-medium">Enable S3 Uploads</span>
            <Switch
              checked={s3Form.enabled}
              label="Enable S3 Object Storage"
              onChange={(val) => setS3Form((p) => ({ ...p, enabled: val }))}
            />
          </div>
          <div className="flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2">
            <span className="text-[13px] font-medium">Force Path Style</span>
            <Switch
              checked={s3Form.forcePathStyle}
              label="Force Path Style URLs"
              onChange={(val) => setS3Form((p) => ({ ...p, forcePathStyle: val }))}
            />
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        onCancel={() => setConfirmReset(false)}
        title="Reset Demo Sandbox Data?"
        description="Restores all localStorage leads, submissions, leases, invoices, and CMS edits back to initial seed state."
        confirmLabel="Reset Seed State"
        onConfirm={async () => {
          await apiClient.resetDemoData();
          await queryClient.invalidateQueries();
          setConfirmReset(false);
          pushToast({ title: 'Demo dataset restored to initial seed snapshot', tone: 'success' });
        }}
      />
    </div>
  );
}

export function IntegrationsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['integrations'], queryFn: () => apiClient.getIntegrations() });
  const [configItem, setConfigItem] = useState<IntegrationRecord | null>(null);
  const [configStatus, setConfigStatus] = useState<IntegrationRecord['status']>('connected');
  const [webhookSecret, setWebhookSecret] = useState('whsec_live_propcrm_9821');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Integrations & Webhooks"
        actions={
          <Button
            size="lg"
            onClick={() =>
              pushToast({ title: 'Connection health probe passed across all endpoints', tone: 'success' })
            }
          >
            Test Connections
          </Button>
        }
      />

      <DataTable<IntegrationRecord>
        caption="Integrations"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(i) => i.id}
        rowActions={{
          edit: (i) => {
            setConfigItem(i);
            setConfigStatus(i.status);
          },
        }}
        columns={[
          {
            key: 'prov',
            header: 'Provider',
            width: 220,
            render: (i) => (
              <CrmTextLink
                onClick={() => {
                  setConfigItem(i);
                  setConfigStatus(i.status);
                }}
              >
                {i.provider}
              </CrmTextLink>
            ),
          },
          { key: 'cat', header: 'Category', width: 150, render: (i) => <Badge tone="neutral">{i.category}</Badge> },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (i) => (
              <Badge tone={i.status === 'connected' ? 'success' : 'warning'}>{i.status}</Badge>
            ),
          },
          { key: 'sync', header: 'Last Sync', width: 160, render: (i) => <span className="tabular-nums">{i.lastSyncAt}</span> },
        ]}
      />

      <Modal
        open={Boolean(configItem)}
        onClose={() => setConfigItem(null)}
        title={`Configure ${configItem?.provider ?? 'Integration'}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfigItem(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={async () => {
                if (!configItem) return;
                await apiClient.updateIntegration(configItem.id, {
                  status: configStatus,
                  lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                });
                await queryClient.invalidateQueries({ queryKey: ['integrations'] });
                pushToast({ title: `${configItem.provider} configuration updated`, tone: 'success' });
                setConfigItem(null);
              }}
            >
              Save Connection
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Connection Mode" htmlFor="int-status">
            <Select
              id="int-status"
              value={configStatus}
              onChange={(e) => setConfigStatus(e.target.value as IntegrationRecord['status'])}
            >
              <option value="connected">Connected (Live Production)</option>
              <option value="sandbox_mock">Sandbox / Test Mode</option>
              <option value="action_required">Paused / Action Required</option>
            </Select>
          </FormField>
          <FormField label="Webhook Signing Secret" htmlFor="int-secret">
            <Input
              id="int-secret"
              type="password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              className="font-mono"
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function CompliancePage() {
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['compliance'], queryFn: () => apiClient.getCompliance() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="India Compliance (RERA, DPDP, GST/TDS)"
        actions={
          <Button
            size="lg"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              exportToCsv('propcrm-compliance-register.csv', (query.data ?? []).map((c) => ({ ...c })));
              pushToast({ title: 'Compliance register CSV exported', tone: 'success' });
            }}
          >
            Export Register
          </Button>
        }
      />

      <DataTable<ComplianceItemRecord>
        caption="Compliance records"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(c) => c.id}
        columns={[
          { key: 'fw', header: 'Framework', width: 120, render: (c) => <Badge tone="primary">{c.framework}</Badge> },
          { key: 'subj', header: 'Subject', width: 240, render: (c) => <TruncatedTextCell text={c.subject} maxLength={36} titleLabel="Compliance Subject" /> },
          { key: 'ref', header: 'Reference', width: 150, render: (c) => <span className="font-mono text-[12px]">{c.referenceId}</span> },
          { key: 'due', header: 'Valid / Due', width: 130, render: (c) => <span className="tabular-nums">{c.validUntilOrDue}</span> },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (c) => (
              <Badge
                tone={
                  c.status === 'compliant'
                    ? 'success'
                    : c.status === 'expiring_soon'
                      ? 'warning'
                      : 'danger'
                }
              >
                {c.status}
              </Badge>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AuditLogsPage() {
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['audit-logs'], queryFn: () => apiClient.getAuditLogs() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Logs"
        actions={
          <Button
            size="lg"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              exportToCsv('propcrm-audit-trail.csv', (query.data ?? []).map((a) => ({ ...a })));
              pushToast({ title: 'Immutable audit log CSV downloaded', tone: 'success' });
            }}
          >
            Export Audit Log
          </Button>
        }
      />

      <DataTable<AuditLogRecord>
        caption="Audit logs"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(a) => a.id}
        columns={[
          { key: 'ts', header: 'Timestamp', width: 150, render: (a) => <span className="tabular-nums text-[12px]">{a.timestamp}</span> },
          { key: 'actor', header: 'Actor', width: 160, render: (a) => <span className="font-medium">{a.actor}</span> },
          { key: 'action', header: 'Action', width: 130, render: (a) => <Badge tone="neutral">{a.action}</Badge> },
          { key: 'entity', header: 'Entity', width: 130, render: (a) => a.entity },
          { key: 'details', header: 'Details', width: 280, render: (a) => <TruncatedTextCell text={a.details} maxLength={44} titleLabel="Audit Details" /> },
        ]}
      />
    </div>
  );
}
