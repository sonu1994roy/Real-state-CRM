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
  useToast,
} from '@propcrm/ui';
import type { RfpCategory, RfpCriterionDto, RfpTemplateDto, RfpType } from '@propcrm/types';
import { Plus } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { RFP_CATEGORIES, RFP_CATEGORY_LABEL, RFP_TYPES, useRfpActor } from './rfpUi';

export function RfpTemplatesPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { permissions } = useRfpActor();
  const canConfigure = permissions.includes('*:*') || permissions.includes('rfp:settings');

  const templatesQ = useQuery({ queryKey: ['rfp-templates'], queryFn: () => apiClient.getRfpTemplates() });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [rfpType, setRfpType] = useState<RfpType>('RFP');
  const [category, setCategory] = useState<RfpCategory>('commercial_leasing');
  const [validityDays, setValidityDays] = useState('60');
  const [requiredDocs, setRequiredDocs] = useState('Company Profile, RERA License, Floor Plan, Commercial Sheet');
  const [criteria, setCriteria] = useState<RfpCriterionDto[]>([
    { key: 'suitability', label: 'Property Suitability', weight: 40 },
    { key: 'commercials', label: 'Commercial Terms', weight: 35 },
    { key: 'availability', label: 'Delivery / Availability', weight: 25 },
  ]);

  const upsertM = useMutation({
    mutationFn: () => {
      const total = criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0);
      if (Math.abs(total - 100) > 0.01) {
        throw new Error(`Criteria weights must sum to 100% (currently ${total}%).`);
      }
      return apiClient.upsertRfpTemplate({
        name: name.trim(),
        rfpType,
        category,
        defaultSchema: {
          showLeaseFields: ['office_space', 'commercial_leasing', 'warehouse', 'retail'].includes(category),
          showSaleFields: category === 'developer_investment',
          showManagementFields: category === 'property_management',
        },
        defaultCriteria: criteria,
        requiredDocuments: requiredDocs.split(',').map((d) => d.trim()).filter(Boolean),
        approvalRequired: true,
        defaultValidityDays: Number(validityDays) || 60,
        active: true,
      });
    },
    onSuccess: () => {
      setOpen(false);
      setName('');
      void qc.invalidateQueries({ queryKey: ['rfp-templates'] });
      pushToast({ title: 'RFP template saved', tone: 'success' });
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="RFP Templates & Scoring Defaults"
        actions={
          canConfigure && (
            <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
              New Template
            </Button>
          )
        }
      />

      <DataTable
        caption="Configurable Real Estate RFP Templates"
        data={templatesQ.data ?? []}
        rowKey={(t: RfpTemplateDto) => t.id}
        columns={[
          { key: 'name', header: 'Template Name', width: 280, render: (t) => <span className="font-semibold">{t.name}</span> },
          { key: 'type', header: 'Type', width: 80, render: (t) => <Badge tone="neutral">{t.rfpType}</Badge> },
          { key: 'category', header: 'Category', width: 190, render: (t) => RFP_CATEGORY_LABEL[t.category] ?? t.category },
          {
            key: 'criteria',
            header: 'Default Weights',
            width: 240,
            render: (t) => (
              <span className="text-xs text-[var(--pc-text-muted)]">
                {t.defaultCriteria.map((c) => `${c.label} (${c.weight}%)`).join(' · ')}
              </span>
            ),
          },
          { key: 'validity', header: 'Validity', width: 90, align: 'right', render: (t) => `${t.defaultValidityDays}d` },
          {
            key: 'status',
            header: 'Status',
            width: 95,
            render: (t) => <Badge tone={t.active ? 'success' : 'neutral'}>{t.active ? 'Active' : 'Inactive'}</Badge>,
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create RFP Category Template"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={upsertM.isPending || !name.trim()} onClick={() => upsertM.mutate()}>
              Save Template
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Template Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Luxury Mall Retail Leasing RFP" />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Type">
              <Select value={rfpType} onChange={(e) => setRfpType(e.target.value as RfpType)}>
                {RFP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.value}</option>)}
              </Select>
            </FormField>
            <FormField label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value as RfpCategory)}>
                {RFP_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </FormField>
            <FormField label="Validity (Days)">
              <Input type="number" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Required Documents (comma-separated)">
            <Input value={requiredDocs} onChange={(e) => setRequiredDocs(e.target.value)} />
          </FormField>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold">Default Criteria (must total 100%)</p>
            {criteria.map((c, idx) => (
              <div key={c.key} className="grid grid-cols-12 gap-2">
                <Input
                  className="col-span-8"
                  value={c.label}
                  onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                />
                <Input
                  type="number"
                  className="col-span-4"
                  value={String(c.weight)}
                  onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, weight: Number(e.target.value) || 0 } : x)))}
                />
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
