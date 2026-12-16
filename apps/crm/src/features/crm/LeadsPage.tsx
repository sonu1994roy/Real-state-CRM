import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  FilterBar,
  FormField,
  INVENTORY_STATUS_META,
  Input,
  KanbanBoard,
  LEAD_TEMPERATURE_META,
  Modal,
  PIPELINE_STAGE_META,
  PageHeader,
  SLA_STATUS_META,
  Select,
  StatusPill,
  Tabs,
  Timeline,
  TruncatedTextCell,
  formatArea,
  formatINR,
  useToast,
} from '@propcrm/ui';
import type { CrmLeadRecord } from '@propcrm/api-client';
import type { PipelineStageKey } from '@propcrm/types';
import {
  Calendar,
  Columns3,
  Download,
  GitMerge,
  List,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { ConfirmDialog, Customer360Drawer, exportToCsv } from '../../components/CrmHelpers';

const KANBAN_STAGES: PipelineStageKey[] = [
  'new',
  'contacted',
  'qualified',
  'site_visit',
  'negotiation',
  'booked',
];

const leadFormSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(8, 'Enter valid phone number with country code'),
  email: z.string().trim().email('Invalid email').or(z.literal('')).optional(),
  source: z.string().min(1, 'Source is required'),
  pipeline: z.enum(['builder_sale', 'resale_buyer', 'seller_owner', 'rental', 'commercial']),
  projectName: z.string().trim().min(2, 'Project / Property is required'),
  unitType: z.string().min(1),
  budgetMajor: z.coerce.number().min(1000, 'Enter budget in INR'),
  buyingTimeline: z.string().min(1),
  country: z.string().min(1),
  ownerName: z.string().min(1),
  consentAccepted: z.boolean().refine((v) => v, 'DPDP consent must be confirmed'),
});

type LeadFormValues = z.infer<typeof leadFormSchema>;

const SAMPLE_CSV = `name,phone,email,source,projectName,unitType,budgetMajor
Arjun Bhattacharya,+91 98301 77421,arjun.b@example.com,Website,Apex Horizon Towers,3 BHK,21500000
Niharika Joshi,+971 55 881 2901,niharika@example.ae,Meta Ads,Horizon Reserve Worli,4 BHK,72000000
Duplicate Lead,+971 50 123 4821,dup@example.com,99acres,Apex Horizon Towers,3 BHK,18500000`;

export function LeadsPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState('all');
  const [savedView, setSavedView] = useState<'all' | 'my_hot' | 'followup_due' | 'lost'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState('overview');
  const [quickNote, setQuickNote] = useState('');

  // Modals & Drawers
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLeadRecord | null>(null);
  const [lostTarget, setLostTarget] = useState<CrmLeadRecord | null>(null);
  const [lostReason, setLostReason] = useState('Budget Mismatch');
  const [lostDetail, setLostDetail] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergePrimaryId, setMergePrimaryId] = useState('');
  const [mergeDupId, setMergeDupId] = useState('');
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);
  const [customer360Open, setCustomer360Open] = useState(false);
  const [callModalLead, setCallModalLead] = useState<CrmLeadRecord | null>(null);
  const [callOutcome, setCallOutcome] = useState<
    'Connected' | 'Site Visit Fixed' | 'Callback Requested' | 'No Answer'
  >('Connected');
  const [callNotes, setCallNotes] = useState('');

  const leadsQuery = useQuery({ queryKey: ['leads'], queryFn: () => apiClient.getLeads() });
  const activitiesQuery = useQuery({
    queryKey: ['activities'],
    queryFn: () => apiClient.getActivities(),
  });
  const usersQuery = useQuery({ queryKey: ['users'], queryFn: () => apiClient.getUsers() });
  const publicListingsQuery = useQuery({
    queryKey: ['public-listings-for-crm'],
    queryFn: () => apiClient.getPublicListings(),
  });

  const leads = useMemo(() => leadsQuery.data ?? [], [leadsQuery.data]);
  const activeLead = useMemo(
    () => leads.find((l) => l.id === activeLeadId) ?? null,
    [activeLeadId, leads],
  );
  const advisors = useMemo(
    () => (usersQuery.data ?? []).filter((u) => u.active),
    [usersQuery.data],
  );

  // Detect duplicate phone/email pairs automatically
  const duplicatePairs = useMemo(() => {
    const byPhone = new Map<string, CrmLeadRecord[]>();
    for (const l of leads) {
      const k = l.phone.replace(/\D/g, '');
      byPhone.set(k, [...(byPhone.get(k) ?? []), l]);
    }
    return Array.from(byPhone.values()).filter((grp) => grp.length > 1);
  }, [leads]);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['leads'] }),
      queryClient.invalidateQueries({ queryKey: ['activities'] }),
      queryClient.invalidateQueries({ queryKey: ['contacts'] }),
      queryClient.invalidateQueries({ queryKey: ['tasks'] }),
      queryClient.invalidateQueries({ queryKey: ['visits'] }),
      queryClient.invalidateQueries({ queryKey: ['calls'] }),
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] }),
    ]);
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      source: 'Website',
      pipeline: 'builder_sale',
      projectName: 'Horizon Reserve Worli',
      unitType: '3 BHK',
      budgetMajor: 18500000,
      buyingTimeline: '1-3 months',
      country: 'India',
      ownerName: 'Priya Nair',
      consentAccepted: true,
    },
  });

  const openAddModal = () => {
    setEditingLead(null);
    reset({
      name: '',
      phone: '',
      email: '',
      source: 'Website',
      pipeline: 'builder_sale',
      projectName: 'Horizon Reserve Worli',
      unitType: '3 BHK',
      budgetMajor: 18500000,
      buyingTimeline: '1-3 months',
      country: 'India',
      ownerName: 'Priya Nair',
      consentAccepted: true,
    });
    setFormModalOpen(true);
  };

  const openEditModal = (lead: CrmLeadRecord) => {
    setEditingLead(lead);
    reset({
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      source: lead.source,
      pipeline: lead.pipeline,
      projectName: lead.projectName,
      unitType: lead.unitType,
      budgetMajor: Math.round(lead.budgetMinor / 100),
      buyingTimeline: lead.buyingTimeline,
      country: lead.country,
      ownerName: lead.ownerName,
      consentAccepted: true,
    });
    setFormModalOpen(true);
  };

  const upsertLeadMutation = useMutation({
    mutationFn: async (values: LeadFormValues) => {
      const budgetMinor = Math.round(values.budgetMajor * 100);
      const isNri = values.country !== 'India' || !values.phone.startsWith('+91');
      if (editingLead) {
        return apiClient.updateLead(editingLead.id, {
          name: values.name,
          phone: values.phone,
          email: values.email || editingLead.email,
          source: values.source,
          pipeline: values.pipeline,
          projectName: values.projectName,
          unitType: values.unitType,
          budgetMinor,
          buyingTimeline: values.buyingTimeline,
          country: values.country,
          isNri,
          ownerName: values.ownerName,
        });
      }
      return apiClient.createLead({
        name: values.name,
        phone: values.phone,
        email: values.email || 'buyer@propcrm.demo',
        source: values.source,
        pipeline: values.pipeline,
        projectName: values.projectName,
        unitType: values.unitType,
        budgetMinor,
        buyingTimeline: values.buyingTimeline,
        country: values.country,
        isNri,
        ownerName: values.ownerName,
      });
    },
    onSuccess: async (saved) => {
      await invalidateAll();
      setFormModalOpen(false);
      pushToast({
        title: editingLead ? 'Lead updated' : 'Lead captured & assigned',
        description: `${saved?.name ?? ''} persisted to CRM store.`,
        tone: 'success',
      });
    },
  });

  const handleStageMove = async (leadId: string, targetStage: string) => {
    const nextStage = targetStage as PipelineStageKey;
    if (nextStage === 'lost') {
      const target = leads.find((l) => l.id === leadId);
      if (target) {
        setLostTarget(target);
        return;
      }
    }
    await apiClient.updateLead(leadId, { stage: nextStage });
    await invalidateAll();
    pushToast({
      title: 'Pipeline stage updated',
      description: `Lead ${leadId} moved to ${PIPELINE_STAGE_META[nextStage]?.label ?? targetStage}.`,
      tone: 'success',
    });
  };

  const handleConfirmMarkLost = async () => {
    if (!lostTarget || !lostReason.trim()) return;
    await apiClient.updateLead(lostTarget.id, {
      stage: 'lost',
      tags: Array.from(new Set([...lostTarget.tags, `Lost: ${lostReason}`])),
    });
    await apiClient.addLeadNote(
      lostTarget.id,
      `Marked Lost (${lostReason})`,
      lostDetail.trim() || `Closure reason: ${lostReason}`,
    );
    await invalidateAll();
    setLostTarget(null);
    setLostDetail('');
    pushToast({ title: 'Lead marked lost', description: `Reason recorded: ${lostReason}`, tone: 'warning' });
  };

  const handleBulkStage = async (stage: PipelineStageKey) => {
    if (selectedIds.length === 0) return;
    await apiClient.bulkUpdateLeads(selectedIds, { stage });
    await invalidateAll();
    pushToast({
      title: `Updated ${selectedIds.length} leads`,
      description: `Moved to ${PIPELINE_STAGE_META[stage].label}.`,
      tone: 'success',
    });
    setSelectedIds([]);
  };

  const handleBulkAssign = async (ownerName: string) => {
    if (selectedIds.length === 0 || !ownerName) return;
    await apiClient.bulkUpdateLeads(selectedIds, { ownerName });
    await invalidateAll();
    pushToast({
      title: `Reassigned ${selectedIds.length} leads`,
      description: `New owner: ${ownerName}.`,
      tone: 'success',
    });
    setSelectedIds([]);
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDeleteIds || confirmDeleteIds.length === 0) return;
    const count = confirmDeleteIds.length;
    for (const id of confirmDeleteIds) {
      await apiClient.deleteLead(id);
    }
    if (activeLeadId && confirmDeleteIds.includes(activeLeadId)) {
      setActiveLeadId(null);
    }
    await invalidateAll();
    setConfirmDeleteIds(null);
    setSelectedIds([]);
    pushToast({
      title: `${count} lead(s) archived`,
      description: 'Removed from active pipeline.',
      tone: 'info',
    });
  };

  // CSV Import Wizard parsing + dedupe preview
  const csvParsed = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const headerLine = lines[0];
    if (!headerLine || lines.length < 2) return [];
    const headers = headerLine.split(',').map((h) => h.trim());
    const existingPhones = new Set(leads.map((l) => l.phone.replace(/\D/g, '')));
    return lines.slice(1).map((line, idx) => {
      const cells = line.split(',').map((c) => c.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = cells[i] ?? '';
      });
      const digits = (row.phone ?? '').replace(/\D/g, '');
      const isDuplicate = digits.length >= 8 && existingPhones.has(digits);
      const valid = Boolean(row.name && digits.length >= 8);
      const errorMsg = !row.name
        ? 'Missing name'
        : digits.length < 8
          ? 'Invalid phone'
          : isDuplicate
            ? 'Duplicate phone detected'
            : null;
      return { idx: idx + 1, row, isDuplicate, valid: valid && !isDuplicate, errorMsg };
    });
  }, [csvText, leads]);

  const handleImportCsv = async () => {
    const toImport = csvParsed.filter((r) => r.valid);
    for (const item of toImport) {
      await apiClient.createLead({
        name: item.row.name ?? 'Imported Lead',
        phone: item.row.phone ?? '',
        email: item.row.email || 'import@propcrm.demo',
        source: item.row.source || 'CSV Import',
        projectName: item.row.projectName || 'Apex Horizon Towers',
        unitType: item.row.unitType || '3 BHK',
        budgetMinor: Math.round((Number(item.row.budgetMajor) || 15000000) * 100),
      });
    }
    await invalidateAll();
    setImportOpen(false);
    pushToast({
      title: `Imported ${toImport.length} new leads`,
      description: `Skipped ${csvParsed.length - toImport.length} invalid/duplicate rows.`,
      tone: 'success',
    });
  };

  const handleMerge = async () => {
    if (!mergePrimaryId || !mergeDupId || mergePrimaryId === mergeDupId) return;
    await apiClient.mergeDuplicateLeads(mergePrimaryId, mergeDupId);
    await invalidateAll();
    setMergeOpen(false);
    pushToast({
      title: 'Leads merged cleanly',
      description: `${mergeDupId} consolidated into ${mergePrimaryId}.`,
      tone: 'success',
    });
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (savedView === 'my_hot' && lead.score !== 'hot') return false;
      if (savedView === 'followup_due' && lead.slaStatus === 'on_track') return false;
      if (savedView === 'lost' && lead.stage !== 'lost') return false;
      if (savedView !== 'lost' && lead.stage === 'lost' && chip !== 'all') return false;
      if (chip === 'hot' && lead.score !== 'hot') return false;
      if (chip === 'nri' && !lead.isNri) return false;
      if (chip === 'sla' && lead.slaStatus !== 'breached' && lead.slaStatus !== 'at_risk') {
        return false;
      }
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.projectName.toLowerCase().includes(q) ||
        lead.source.toLowerCase().includes(q) ||
        lead.ownerName.toLowerCase().includes(q)
      );
    });
  }, [chip, leads, savedView, search]);

  const leadActivities = useMemo(() => {
    if (!activeLead) return [];
    return (activitiesQuery.data ?? []).filter((a) => a.leadId === activeLead.id);
  }, [activeLead, activitiesQuery.data]);

  const matchedListings = useMemo(() => {
    const all = publicListingsQuery.data ?? [];
    if (!activeLead) return [];
    const wantsRental =
      activeLead.pipeline === 'rental' ||
      activeLead.unitType.toLowerCase().includes('furnished') ||
      activeLead.budgetMinor < 100_000_000;
    const pool = all.filter(
      (prop) =>
        prop.status !== 'sold' &&
        prop.status !== 'rented' &&
        prop.isPerMonth === wantsRental,
    );
    const candidates = pool.length > 0 ? pool : all;
    return [...candidates]
      .sort(
        (a, b) =>
          Math.abs(a.priceMinor - activeLead.budgetMinor) -
          Math.abs(b.priceMinor - activeLead.budgetMinor),
      )
      .slice(0, 3);
  }, [activeLead, publicListingsQuery.data]);

  const handleAddQuickNote = async () => {
    if (!activeLead || !quickNote.trim()) return;
    await apiClient.addLeadNote(
      activeLead.id,
      'Advisor Follow-Up Note',
      quickNote.trim(),
      activeLead.ownerName,
    );
    setQuickNote('');
    await invalidateAll();
    pushToast({ title: 'Note logged to timeline', tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Pipeline"
        subtitle="Multi-source capture, CSV import, duplicate merge, SLA escalation, and Builder/Brokerage stages."
        badges={<Badge tone="primary">{leads.length} total</Badge>}
        actions={
          <>
            <Button
              variant="outline"
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => setImportOpen(true)}
            >
              Import CSV
            </Button>
            <Button
              variant="outline"
              leftIcon={<GitMerge className="h-4 w-4" />}
              onClick={() => {
                const pair = duplicatePairs[0];
                setMergePrimaryId(pair?.[0]?.id ?? leads[0]?.id ?? '');
                setMergeDupId(pair?.[1]?.id ?? leads[1]?.id ?? '');
                setMergeOpen(true);
              }}
            >
              Merge Duplicates {duplicatePairs.length > 0 ? `(${duplicatePairs.length})` : ''}
            </Button>
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportToCsv(
                  'propcrm-leads.csv',
                  filteredLeads.map((l) => ({
                    id: l.id,
                    name: l.name,
                    phone: l.phone,
                    email: l.email,
                    source: l.source,
                    project: l.projectName,
                    budgetINR: Math.round(l.budgetMinor / 100),
                    stage: l.stage,
                    owner: l.ownerName,
                    sla: l.slaStatus,
                  })),
                );
                pushToast({ title: `Exported ${filteredLeads.length} leads CSV`, tone: 'success' });
              }}
            >
              Export
            </Button>

            <div
              role="group"
              aria-label="Lead view mode"
              className="inline-flex h-8 items-center rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={view === 'table'}
                onClick={() => setView('table')}
                className={
                  view === 'table'
                    ? 'inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[var(--pc-primary)] px-2.5 text-[12px] font-medium text-[var(--pc-primary-fg)] cursor-pointer'
                    : 'inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 text-[12px] font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)] cursor-pointer'
                }
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
              <button
                type="button"
                aria-pressed={view === 'kanban'}
                onClick={() => setView('kanban')}
                className={
                  view === 'kanban'
                    ? 'inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[var(--pc-primary)] px-2.5 text-[12px] font-medium text-[var(--pc-primary-fg)] cursor-pointer'
                    : 'inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 text-[12px] font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)] cursor-pointer'
                }
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kanban</span>
              </button>
            </div>

            <Button variant="outline" onClick={() => navigate('/crm/leads/new')}>
              Stepper Intake
            </Button>
            <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={openAddModal}>
              Add Lead
            </Button>
          </>
        }
      />

      {/* Saved Smart Views strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-[var(--pc-text-muted)]">Saved Views:</span>
          {(
            [
              { id: 'all', label: 'Active Pipeline' },
              { id: 'my_hot', label: 'Hot Priority' },
              { id: 'followup_due', label: 'SLA Warning / Breached' },
              { id: 'lost', label: 'Closed Lost Archive' },
            ] as const
          ).map((sv) => (
            <button
              key={sv.id}
              type="button"
              aria-pressed={savedView === sv.id}
              onClick={() => setSavedView(sv.id)}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                savedView === sv.id
                  ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                  : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
              }`}
            >
              {sv.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-[var(--pc-primary)] bg-[var(--pc-primary-soft)] px-3 py-1.5 text-xs">
            <span className="font-semibold text-[var(--pc-primary-soft-fg)]">
              {selectedIds.length} selected
            </span>
            <Select
              aria-label="Bulk move stage"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  void handleBulkStage(e.target.value as PipelineStageKey);
                  e.target.value = '';
                }
              }}
              className="h-7 text-xs"
            >
              <option value="">Move Stage...</option>
              {KANBAN_STAGES.map((st) => (
                <option key={st} value={st}>
                  {PIPELINE_STAGE_META[st].label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Bulk assign owner"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  void handleBulkAssign(e.target.value);
                  e.target.value = '';
                }
              }}
              className="h-7 text-xs"
            >
              <option value="">Assign Owner...</option>
              {advisors.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              variant="danger"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setConfirmDeleteIds(selectedIds)}
            >
              Archive
            </Button>
          </div>
        ) : null}
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search lead name, phone, project, owner, or source..."
        chips={[
          { id: 'all', label: 'All Leads', count: leads.length },
          { id: 'hot', label: 'Hot Leads', count: leads.filter((l) => l.score === 'hot').length },
          { id: 'nri', label: 'NRI Buyers', count: leads.filter((l) => l.isNri).length },
          {
            id: 'sla',
            label: 'SLA Alerts',
            count: leads.filter((l) => l.slaStatus !== 'on_track').length,
          },
        ]}
        activeChipId={chip}
        onChipSelect={setChip}
        onReset={() => {
          setSearch('');
          setChip('all');
          setSavedView('all');
        }}
      />

      {view === 'table' ? (
        <DataTable<CrmLeadRecord>
          caption="CRM Leads"
          data={filteredLeads}
          loading={leadsQuery.isLoading}
          error={leadsQuery.isError ? 'Unable to load leads.' : null}
          onRetry={() => void leadsQuery.refetch()}
          rowKey={(l) => l.id}
          rowHeightMode="twoLine"
          selectable
          selectedKeys={selectedIds}
          onSelectionChange={setSelectedIds}
          onRowClick={(lead) => {
            setActiveLeadId(lead.id);
            setDetailTab('overview');
          }}
          rowActions={{
            view: (l) => navigate(`/crm/leads/${l.id}`),
            edit: (l) => openEditModal(l),
            extra: [
              { label: 'Full Edit (Stepper)', onClick: (l) => navigate(`/crm/leads/${l.id}/edit`) },
              {
                label: 'Quick Drawer',
                onClick: (l) => {
                  setActiveLeadId(l.id);
                  setDetailTab('overview');
                },
              },
            ],
            delete: (l) => setConfirmDeleteIds([l.id]),
          }}
          columns={[
            {
              key: 'name',
              header: 'Lead',
              width: 220,
              sortable: true,
              sortValue: (l) => l.name,
              render: (l) => (
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveLeadId(l.id);
                      setDetailTab('overview');
                    }}
                    className="block max-w-full truncate text-left text-[13px] leading-[18px] font-medium text-[var(--pc-primary)] hover:underline cursor-pointer"
                  >
                    {l.name}
                  </button>
                  <p className="truncate text-[12px] leading-4 text-[var(--pc-text-muted)]">
                    {l.phone} {l.isNri ? `· NRI (${l.country})` : ''}
                  </p>
                </div>
              ),
            },
            {
              key: 'project',
              header: 'Requirement',
              width: 200,
              sortable: true,
              sortValue: (l) => l.projectName,
              render: (l) => (
                <div className="min-w-0">
                  <TruncatedTextCell text={l.projectName} maxLength={26} titleLabel={l.name} />
                  <p className="truncate text-[12px] leading-4 text-[var(--pc-text-muted)]">{l.unitType}</p>
                </div>
              ),
            },
            {
              key: 'budget',
              header: 'Budget',
              width: 110,
              align: 'right',
              sortable: true,
              sortValue: (l) => l.budgetMinor,
              render: (l) => (
                <span className="font-semibold tabular-nums">
                  {formatINR(l.budgetMinor, { style: 'compact' })}
                </span>
              ),
            },
            {
              key: 'stage',
              header: 'Stage',
              width: 120,
              sortable: true,
              sortValue: (l) => l.stage,
              render: (l) => {
                const meta = PIPELINE_STAGE_META[l.stage];
                return (
                  <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${meta.className}`}>
                    {meta.label}
                  </span>
                );
              },
            },
            {
              key: 'score',
              header: 'SLA',
              width: 150,
              render: (l) => <StatusPill meta={SLA_STATUS_META[l.slaStatus]} />,
            },
            {
              key: 'owner',
              header: 'Owner',
              width: 130,
              render: (l) => (
                <span title={l.ownerName} className="block truncate text-[13px] leading-[18px]">
                  {l.ownerName}
                </span>
              ),
            },
          ]}
        />
      ) : (
        <KanbanBoard<CrmLeadRecord>
          columns={KANBAN_STAGES.map((stage) => ({
            id: stage,
            title: PIPELINE_STAGE_META[stage].label,
            items: filteredLeads.filter((l) => l.stage === stage),
          }))}
          itemKey={(l) => l.id}
          onMoveItem={(id, toStage) => void handleStageMove(id, toStage)}
          renderCard={(lead) => (
            <button
              type="button"
              onClick={() => {
                setActiveLeadId(lead.id);
                setDetailTab('overview');
              }}
              className="w-full cursor-pointer text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--pc-text)]">{lead.name}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${LEAD_TEMPERATURE_META[lead.score].className}`}
                >
                  {LEAD_TEMPERATURE_META[lead.score].label}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-[var(--pc-text-secondary)]">
                {lead.projectName} · {lead.unitType}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="tabular-nums font-semibold text-[var(--pc-text)]">
                  {formatINR(lead.budgetMinor, { style: 'compact' })}
                </span>
                <span className="rounded bg-[var(--pc-surface-muted)] px-1.5 py-0.5 text-[11px] text-[var(--pc-text-secondary)]">
                  {lead.source}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--pc-border)] pt-2 text-[11px]">
                <span className="whitespace-nowrap tabular-nums text-[var(--pc-text-muted)]">
                  {lead.ownerName}
                </span>
                <StatusPill meta={SLA_STATUS_META[lead.slaStatus]} />
              </div>
            </button>
          )}
        />
      )}

      {/* Lead Detail Drawer */}
      <Drawer
        open={Boolean(activeLead)}
        onClose={() => setActiveLeadId(null)}
        title={activeLead?.name ?? 'Lead Details'}
        description={
          activeLead
            ? `${activeLead.id} · ${activeLead.phone} · Owner: ${activeLead.ownerName}`
            : undefined
        }
        footer={
          activeLead ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEditModal(activeLead)}>
                  Edit Lead
                </Button>
                {activeLead.stage !== 'lost' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon={<XCircle className="h-3.5 w-3.5" />}
                    onClick={() => setLostTarget(activeLead)}
                  >
                    Mark Lost
                  </Button>
                ) : null}
              </div>
              <Button size="sm" onClick={() => setActiveLeadId(null)}>
                Close
              </Button>
            </div>
          ) : null
        }
      >
        {activeLead ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Phone className="h-3.5 w-3.5" />}
                onClick={() => {
                  setCallOutcome('Connected');
                  setCallNotes('');
                  setCallModalLead(activeLead);
                }}
              >
                Log Call
              </Button>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                onClick={async () => {
                  await apiClient.addLeadNote(
                    activeLead.id,
                    'WhatsApp Brochure Sent',
                    `Dispatched RERA floor plans & ₹ cost sheet for ${activeLead.projectName}`,
                    activeLead.ownerName,
                  );
                  await invalidateAll();
                  pushToast({ title: 'Brochure sent via WhatsApp', tone: 'success' });
                }}
              >
                Send Brochure
              </Button>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Calendar className="h-3.5 w-3.5" />}
                onClick={async () => {
                  await apiClient.createSiteVisit({
                    leadId: activeLead.id,
                    leadName: activeLead.name,
                    projectName: activeLead.projectName,
                    scheduledAt: 'Tomorrow 11:00 AM IST',
                    agentName: activeLead.ownerName,
                    pickupLocation: 'Project Lounge',
                    status: 'scheduled',
                  });
                  await apiClient.updateLead(activeLead.id, { stage: 'site_visit' });
                  await invalidateAll();
                  pushToast({ title: 'Site visit booked & stage updated', tone: 'success' });
                }}
              >
                Schedule Visit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCustomer360Open(true)}
              >
                Customer 360
              </Button>
            </div>

            <Tabs
              activeId={detailTab}
              onChange={setDetailTab}
              items={[
                { id: 'overview', label: 'Overview' },
                { id: 'timeline', label: 'Timeline', badge: leadActivities.length },
                { id: 'attribution', label: 'Source & UTM' },
              ]}
            />

            {detailTab === 'overview' ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] p-3">
                  <div>
                    <p className="text-xs text-[var(--pc-text-muted)]">Project / Locality</p>
                    <p className="font-semibold">{activeLead.projectName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--pc-text-muted)]">Configuration</p>
                    <p className="font-semibold">{activeLead.unitType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--pc-text-muted)]">Budget</p>
                    <p className="font-semibold tabular-nums">
                      {formatINR(activeLead.budgetMinor, { style: 'compact' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--pc-text-muted)]">Buying Timeline</p>
                    <p className="font-semibold">{activeLead.buyingTimeline}</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drawer-stage-select"
                      className="block text-xs font-medium text-[var(--pc-text-secondary)]"
                    >
                      Pipeline Stage
                    </label>
                    <Select
                      id="drawer-stage-select"
                      value={activeLead.stage}
                      onChange={(e) => void handleStageMove(activeLead.id, e.target.value)}
                      className="mt-1.5"
                    >
                      {KANBAN_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {PIPELINE_STAGE_META[st].label}
                        </option>
                      ))}
                      <option value="lost">Closed Lost</option>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="drawer-owner-select"
                      className="block text-xs font-medium text-[var(--pc-text-secondary)]"
                    >
                      Assigned Owner
                    </label>
                    <Select
                      id="drawer-owner-select"
                      value={activeLead.ownerName}
                      onChange={async (e) => {
                        await apiClient.updateLead(activeLead.id, { ownerName: e.target.value });
                        await invalidateAll();
                        pushToast({ title: `Reassigned to ${e.target.value}`, tone: 'success' });
                      }}
                      className="mt-1.5"
                    >
                      {advisors.map((u) => (
                        <option key={u.id} value={u.name}>
                          {u.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[var(--pc-text)]">
                    Matched Public Inventory
                  </h3>
                  <div className="mt-2 space-y-2">
                    {matchedListings.map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between gap-3 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--pc-text)]">
                            {prop.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--pc-text-secondary)]">
                            {prop.locality} · {formatArea(prop.areaSqFt)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums text-xs font-semibold text-[var(--pc-primary)]">
                            {formatINR(prop.priceMinor, {
                              style: prop.isPerMonth ? 'full' : 'compact',
                              perMonth: prop.isPerMonth,
                            })}
                          </p>
                          <div className="mt-1 flex justify-end">
                            <StatusPill meta={INVENTORY_STATUS_META[prop.status]} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeLead.tags.map((tag) => (
                    <Badge key={tag} tone="primary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {detailTab === 'timeline' ? (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAddQuickNote();
                  }}
                  className="flex gap-2"
                >
                  <Input
                    aria-label="Quick follow-up note"
                    placeholder="Log call or WhatsApp follow-up note..."
                    value={quickNote}
                    onChange={(e) => setQuickNote(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    Log Note
                  </Button>
                </form>

                {leadActivities.length > 0 ? (
                  <Timeline
                    items={leadActivities.map((act) => ({
                      id: act.id,
                      title: act.title,
                      description: act.description,
                      actor: act.actor,
                      timestamp: act.timestamp,
                      category: act.type,
                    }))}
                  />
                ) : (
                  <p className="text-sm text-[var(--pc-text-muted)]">
                    No timeline events recorded yet for this lead.
                  </p>
                )}
              </div>
            ) : null}

            {detailTab === 'attribution' ? (
              <div className="space-y-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] p-3 text-xs">
                <p>
                  <span className="font-semibold">Source:</span> {activeLead.source}
                </p>
                <p>
                  <span className="font-semibold">Campaign:</span> {activeLead.campaign}
                </p>
                <p>
                  <span className="font-semibold">UTM Source:</span> {activeLead.utmSource}
                </p>
                <p>
                  <span className="font-semibold">UTM Campaign:</span> {activeLead.utmCampaign}
                </p>
                <p className="flex items-center gap-1 pt-1 text-[var(--pc-success-soft-fg)]">
                  <UserCheck className="h-3.5 w-3.5" /> Unified Contact ID: {activeLead.contactId}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>

      {/* Add / Edit Lead Modal (React Hook Form + Zod) */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingLead ? `Edit Lead — ${editingLead.name}` : 'Add New Lead'}
        description="Validated with React Hook Form + Zod; persisted to shared CRM store."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleSubmit((v) => upsertLeadMutation.mutate(v))}
            >
              {isSubmitting ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </Button>
          </>
        }
      >
        <form className="space-y-3.5" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="lead-name" required error={errors.name?.message}>
              <Input id="lead-name" placeholder="e.g. Anirban Mukherjee" {...register('name')} />
            </FormField>
            <FormField label="Phone Number" htmlFor="lead-phone" required error={errors.phone?.message}>
              <Input id="lead-phone" placeholder="+91 98300 00000" {...register('phone')} />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Email" htmlFor="lead-email" error={errors.email?.message}>
              <Input id="lead-email" type="email" placeholder="buyer@example.com" {...register('email')} />
            </FormField>
            <FormField label="Pipeline Model" htmlFor="lead-pipeline">
              <Select id="lead-pipeline" {...register('pipeline')}>
                <option value="builder_sale">Builder Project Sale</option>
                <option value="resale_buyer">Brokerage Resale Buy</option>
                <option value="seller_owner">Owner Seller / Landlord</option>
                <option value="rental">Residential / Commercial Lease</option>
                <option value="commercial">Commercial Investment</option>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Source" htmlFor="lead-source" required>
              <Select id="lead-source" {...register('source')}>
                <option value="Website">Website</option>
                <option value="Meta Ads">Meta Ads</option>
                <option value="Google Ads">Google Ads</option>
                <option value="99acres">99acres</option>
                <option value="Channel Partner">Channel Partner</option>
                <option value="Walk-in">Walk-in</option>
              </Select>
            </FormField>
            <FormField label="Configuration" htmlFor="lead-unit">
              <Select id="lead-unit" {...register('unitType')}>
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
                <option value="4 BHK">4 BHK</option>
                <option value="4 BHK Villa">4 BHK Villa</option>
                <option value="Commercial">Commercial</option>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Project / Property" htmlFor="lead-project" error={errors.projectName?.message}>
              <Input id="lead-project" {...register('projectName')} />
            </FormField>
            <FormField label="Budget (INR)" htmlFor="lead-budget" error={errors.budgetMajor?.message}>
              <Input id="lead-budget" type="number" {...register('budgetMajor')} />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Country / Residency" htmlFor="lead-country">
              <Select id="lead-country" {...register('country')}>
                <option value="India">India</option>
                <option value="UAE">UAE (NRI)</option>
                <option value="Singapore">Singapore (NRI)</option>
                <option value="United Kingdom">UK (NRI)</option>
                <option value="USA">USA (NRI)</option>
              </Select>
            </FormField>
            <FormField label="Assign Owner" htmlFor="lead-owner">
              <Select id="lead-owner" {...register('ownerName')}>
                {advisors.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <label className="flex items-start gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] p-3 text-xs">
            <input type="checkbox" {...register('consentAccepted')} className="mt-0.5" />
            <span>DPDP consent captured for sales follow-up &amp; WhatsApp updates (v1.2).</span>
          </label>
          {errors.consentAccepted ? (
            <p className="text-xs font-medium text-[var(--pc-danger)]">
              {errors.consentAccepted.message}
            </p>
          ) : null}
        </form>
      </Modal>

      {/* Mark Lost Modal (requires Lost Reason) */}
      <Modal
        open={Boolean(lostTarget)}
        onClose={() => setLostTarget(null)}
        title={`Mark Lost — ${lostTarget?.name ?? ''}`}
        description="Closing a lead as Lost requires selecting a documented closure reason."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setLostTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleConfirmMarkLost()}>
              Confirm Lost Status
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Lost Reason" htmlFor="lost-reason" required>
            <Select
              id="lost-reason"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
            >
              <option value="Budget Mismatch">Budget Mismatch</option>
              <option value="Bought Competitor Project">Bought Competitor Project</option>
              <option value="Possession Timeline Too Far">Possession Timeline Too Far</option>
              <option value="Unreachable / Not Interested">Unreachable / Not Interested</option>
              <option value="Financing Declined">Financing Declined</option>
            </Select>
          </FormField>
          <FormField label="Additional Closure Notes" htmlFor="lost-detail">
            <Input
              id="lost-detail"
              value={lostDetail}
              onChange={(e) => setLostDetail(e.target.value)}
              placeholder="Optional context for re-engagement campaigns..."
            />
          </FormField>
        </div>
      </Modal>

      {/* CSV Import Wizard Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="CSV Lead Import & Dedupe Preview"
        description="Preview mapped rows and detect duplicates against existing phone numbers before import."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={csvParsed.filter((r) => r.valid).length === 0}
              onClick={() => void handleImportCsv()}
            >
              Import {csvParsed.filter((r) => r.valid).length} Valid Leads
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            CSV Data (Headers: name, phone, email, source, projectName, unitType, budgetMajor)
          </label>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-2 font-mono text-xs"
          />
          <div className="max-h-48 overflow-y-auto rounded-[4px] border border-[var(--pc-border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--pc-surface-muted)]">
                <tr>
                  <th className="p-2">Row</th>
                  <th className="p-2">Name</th>
                  <th className="p-2">Phone</th>
                  <th className="p-2">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pc-border)]">
                {csvParsed.map((item) => (
                  <tr key={item.idx}>
                    <td className="p-2 tabular-nums">{item.idx}</td>
                    <td className="p-2 font-medium">{item.row.name || '—'}</td>
                    <td className="p-2 font-mono">{item.row.phone || '—'}</td>
                    <td className="p-2">
                      {item.valid ? (
                        <Badge tone="success">Ready</Badge>
                      ) : (
                        <Badge tone="danger">{item.errorMsg}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      {/* Merge Duplicate Leads Modal */}
      <Modal
        open={mergeOpen}
        onClose={() => setMergeOpen(false)}
        title="Merge Duplicate Leads"
        description="Retains the primary record, moves activities to its timeline, and closes the duplicate."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setMergeOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!mergePrimaryId || !mergeDupId || mergePrimaryId === mergeDupId}
              onClick={() => void handleMerge()}
            >
              Merge Records
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Primary (Surviving) Lead" htmlFor="merge-primary">
            <Select
              id="merge-primary"
              value={mergePrimaryId}
              onChange={(e) => setMergePrimaryId(e.target.value)}
            >
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} — {l.name} ({l.phone})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Duplicate Lead to Merge & Archive" htmlFor="merge-dup">
            <Select
              id="merge-dup"
              value={mergeDupId}
              onChange={(e) => setMergeDupId(e.target.value)}
            >
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} — {l.name} ({l.phone})
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Modal>

      {/* Quick Call Outcome Modal */}
      <Modal
        open={Boolean(callModalLead)}
        onClose={() => setCallModalLead(null)}
        title={`Log Call — ${callModalLead?.name ?? ''}`}
        description={callModalLead?.phone}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCallModalLead(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                if (!callModalLead) return;
                await apiClient.logCall({
                  leadId: callModalLead.id,
                  leadName: callModalLead.name,
                  direction: 'Outbound',
                  durationLabel: '03m 05s',
                  outcome: callOutcome,
                  notes: callNotes || `Follow-up call (${callOutcome})`,
                  loggedBy: callModalLead.ownerName,
                });
                await invalidateAll();
                setCallModalLead(null);
                pushToast({ title: 'Call outcome logged', tone: 'success' });
              }}
            >
              Save Call Log
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Call Outcome" htmlFor="call-outcome">
            <Select
              id="call-outcome"
              value={callOutcome}
              onChange={(e) =>
                setCallOutcome(e.target.value as typeof callOutcome)
              }
            >
              <option value="Connected">Connected</option>
              <option value="Site Visit Fixed">Site Visit Fixed</option>
              <option value="Callback Requested">Callback Requested</option>
              <option value="No Answer">No Answer</option>
            </Select>
          </FormField>
          <FormField label="Notes" htmlFor="call-notes">
            <Input
              id="call-notes"
              value={callNotes}
              onChange={(e) => setCallNotes(e.target.value)}
              placeholder="Summary & next step..."
            />
          </FormField>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteIds)}
        title={`Archive ${confirmDeleteIds?.length ?? 0} Lead(s)`}
        description="Archived leads are removed from the active pipeline while preserving audit history."
        confirmLabel="Archive"
        onCancel={() => setConfirmDeleteIds(null)}
        onConfirm={() => void handleDeleteConfirmed()}
      />

      {activeLead ? (
        <Customer360Drawer
          open={customer360Open}
          onClose={() => setCustomer360Open(false)}
          contactName={activeLead.name}
          phone={activeLead.phone}
          email={activeLead.email}
        />
      ) : null}
    </div>
  );
}
