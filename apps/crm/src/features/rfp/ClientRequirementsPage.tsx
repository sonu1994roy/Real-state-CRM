import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  DataTable,
  PageHeader,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { PropertyRequirementDto } from '@propcrm/types';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { useRfpActor } from './rfpUi';

export function ClientRequirementsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { permissions } = useRfpActor();
  const canConvert = permissions.includes('*:*') || permissions.includes('rfp:create');

  const reqsQ = useQuery({
    queryKey: ['property-requirements'],
    queryFn: () => apiClient.getPropertyRequirements(),
  });

  const convertM = useMutation({
    mutationFn: (id: string) => apiClient.convertRequirementToRfp(id),
    onSuccess: (rfp) => {
      void qc.invalidateQueries({ queryKey: ['property-requirements'] });
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      pushToast({ title: `Converted to RFP ${rfp.code}`, tone: 'success' });
      navigate(`/rfps/${rfp.id}`);
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Client Property Requirements Intake" />

      <DataTable
        caption="Inbound Corporate & Buyer Requirements"
        data={reqsQ.data ?? []}
        rowKey={(r: PropertyRequirementDto) => r.id}
        emptyTitle="No client requirements submitted yet"
        emptyDescription="Submissions from /submit-requirement automatically create a CRM Lead and appear here."
        columns={[
          {
            key: 'ref',
            header: 'Requirement & Client',
            width: 260,
            render: (r) => (
              <div className="min-w-0">
                <p className="truncate font-semibold">{r.companyName || r.customerName}</p>
                <p className="font-mono text-[11px] text-[var(--pc-text-muted)]">
                  {r.referenceCode} · {r.customerType} · {r.customerName}
                </p>
              </div>
            ),
          },
          {
            key: 'scope',
            header: 'Property & Location',
            width: 240,
            render: (r) => (
              <div className="min-w-0">
                <p className="truncate">{r.requirementType} ({r.transactionType})</p>
                <p className="truncate text-xs text-[var(--pc-text-muted)]">
                  {r.preferredLocation} · {r.areaSqFt ? `${r.areaSqFt.toLocaleString()} sq.ft` : 'Flexible area'}
                </p>
              </div>
            ),
          },
          {
            key: 'budget',
            header: 'Budget',
            width: 120,
            align: 'right',
            render: (r) => (r.budgetMinor ? formatMoney(r.budgetMinor, r.currency, { style: 'compact' }) : 'Open'),
          },
          {
            key: 'status',
            header: 'Status',
            width: 130,
            render: (r) => (
              <Badge tone={r.status === 'converted_to_rfp' ? 'success' : 'info'}>
                {r.status.replace(/_/g, ' ')}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            width: 210,
            align: 'right',
            render: (r) => (
              <div className="flex justify-end gap-1.5">
                {r.linkedLeadId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    onClick={() => navigate(`/crm/leads/${r.linkedLeadId}`)}
                  >
                    Lead
                  </Button>
                )}
                {r.linkedRfpId ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/rfps/${r.linkedRfpId}`)}
                  >
                    Open RFP
                  </Button>
                ) : (
                  canConvert && (
                    <Button
                      size="sm"
                      leftIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      disabled={convertM.isPending}
                      onClick={() => convertM.mutate(r.id)}
                    >
                      Convert to RFP
                    </Button>
                  )
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
