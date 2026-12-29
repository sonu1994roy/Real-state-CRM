import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Input,
  INVENTORY_STATUS_META,
  LEAD_TEMPERATURE_META,
  PIPELINE_STAGE_META,
  PageHeader,
  SLA_STATUS_META,
  StatusPill,
  Timeline,
  formatArea,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import { ArrowLeft, Calendar, Pencil, Send, UserCheck } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [note, setNote] = useState('');

  const leadsQuery = useQuery({ queryKey: ['leads'], queryFn: () => apiClient.getLeads() });
  const activitiesQuery = useQuery({
    queryKey: ['activities'],
    queryFn: () => apiClient.getActivities(),
  });
  const portalQuery = useQuery({
    queryKey: ['public-portal'],
    queryFn: () => apiClient.getPublicPortalContent(),
  });
  const aiScoringQuery = useQuery({
    queryKey: ['ai-scoring'],
    queryFn: () => apiClient.getAiLeadScoring(),
  });

  const lead = (leadsQuery.data ?? []).find((l) => l.id === id);
  const aiInsight = (aiScoringQuery.data ?? []).find((s) => s.leadId === lead?.id);
  const leadActivities = (activitiesQuery.data ?? []).filter((a) => a.leadId === lead?.id);

  if (leadsQuery.isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-[14px] text-[var(--pc-text-muted)]">
          Loading lead dossier...
        </CardContent>
      </Card>
    );
  }

  if (!lead) {
    return (
      <EmptyState
        title="Lead record not found"
        description="The requested lead may have been merged or archived."
        actionLabel="Return to Leads"
        onAction={() => navigate('/crm/leads')}
      />
    );
  }

  const matchedListings = (portalQuery.data?.listings ?? []).filter(
    (p) => Math.abs(p.priceMinor - lead.budgetMinor) <= lead.budgetMinor * 0.45,
  );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/crm/leads')}
              className="text-[var(--pc-primary)] hover:underline cursor-pointer"
            >
              Leads
            </button>
            <span>/</span>
            <span>{lead.id}</span>
          </div>
        }
        title={lead.name}
        subtitle={`${lead.phone} · ${lead.email} · Source: ${lead.source} · Owner: ${lead.ownerName}`}
        badges={
          <>
            <span className={`inline-flex h-[22px] items-center rounded-full px-2 text-[12px] font-medium leading-none ${PIPELINE_STAGE_META[lead.stage].className}`}>
              {PIPELINE_STAGE_META[lead.stage].label}
            </span>
            <span className={`inline-flex h-[22px] items-center rounded-full px-2 text-[12px] font-medium leading-none ${LEAD_TEMPERATURE_META[lead.score].className}`}>
              {LEAD_TEMPERATURE_META[lead.score].label}
            </span>
            <StatusPill meta={SLA_STATUS_META[lead.slaStatus]} />
          </>
        }
        actions={
          <>
            <Button
              variant="ghost"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/crm/leads')}
            >
              Back
            </Button>
            <Button
              variant="outline"
              leftIcon={<UserCheck className="h-4 w-4" />}
              onClick={() => navigate('/crm/customers')}
            >
              Customer 360
            </Button>
            <Button
              variant="primary"
              leftIcon={<Pencil className="h-4 w-4" />}
              onClick={() => navigate(`/crm/leads/${lead.id}/edit`)}
            >
              Edit Lead (Stepper)
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="text-[15px] leading-5 font-semibold">Requirement Summary</h2>
              <Badge tone="neutral">{lead.pipeline}</Badge>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[var(--pc-border)] text-[13px] leading-[18px]">
              <div className="flex h-10 items-center justify-between px-4">
                <span className="text-[var(--pc-text-muted)]">Project / Locality</span>
                <span className="font-medium text-[var(--pc-text)]">{lead.projectName}</span>
              </div>
              <div className="flex h-10 items-center justify-between px-4">
                <span className="text-[var(--pc-text-muted)]">Configuration</span>
                <span className="font-medium text-[var(--pc-text)]">{lead.unitType}</span>
              </div>
              <div className="flex h-10 items-center justify-between px-4">
                <span className="text-[var(--pc-text-muted)]">Target Budget</span>
                <span className="tabular-nums font-semibold text-[var(--pc-text)]">
                  {formatMoney(lead.budgetMinor, lead.currency ?? 'AED', { style: 'compact' })}
                </span>
              </div>
              <div className="flex h-10 items-center justify-between px-4">
                <span className="text-[var(--pc-text-muted)]">Buying Timeline</span>
                <span className="font-medium text-[var(--pc-text)]">{lead.buyingTimeline}</span>
              </div>
              <div className="flex h-10 items-center justify-between px-4">
                <span className="text-[var(--pc-text-muted)]">Country</span>
                <span className="font-medium text-[var(--pc-text)]">{lead.country}</span>
              </div>
            </CardContent>
          </Card>

          {aiInsight && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] leading-5 font-semibold">AI Intent &amp; Scoring</h2>
                </div>
                <Badge tone={aiInsight.conversionProbabilityPct >= 70 ? 'success' : 'primary'}>
                  {aiInsight.conversionProbabilityPct}% Conv.
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-[13px]">
                <p>
                  <strong>Intent:</strong> {aiInsight.intentClassification}
                </p>
                <p className="text-[var(--pc-text-secondary)]">
                  <strong>Recommended Next Step:</strong> {aiInsight.recommendedAction}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <h2 className="text-[15px] leading-5 font-semibold">
                Matched Public Inventory ({matchedListings.length})
              </h2>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[var(--pc-border)]">
              {matchedListings.slice(0, 4).map((p) => (
                <div key={p.id} className="flex min-h-[48px] items-center justify-between gap-2 px-4 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] leading-[18px] font-medium text-[var(--pc-text)]">
                      {p.title}
                    </p>
                    <p className="truncate text-[12px] leading-4 text-[var(--pc-text-muted)]">
                      {p.locality}, {p.city} · {formatArea(p.areaSqFt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums text-[13px] leading-[18px] font-semibold">
                      {formatMoney(p.priceMinor, p.currency ?? 'AED', { style: 'compact' })}
                    </span>
                    <StatusPill meta={INVENTORY_STATUS_META[p.status]} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="text-[15px] leading-5 font-semibold">Follow-Up Activity Timeline</h2>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Calendar className="h-4 w-4" />}
                onClick={async () => {
                  await apiClient.createSiteVisit({
                    leadId: lead.id,
                    leadName: lead.name,
                    projectName: lead.projectName,
                    scheduledAt: 'Tomorrow 11:00 AM IST',
                    agentName: lead.ownerName,
                    pickupLocation: 'Project Lounge',
                    status: 'scheduled',
                  });
                  await apiClient.updateLead(lead.id, { stage: 'site_visit' });
                  await queryClient.invalidateQueries({ queryKey: ['leads'] });
                  pushToast({ title: 'Site visit booked & timeline updated', tone: 'success' });
                }}
              >
                Book Site Visit
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="flex items-center gap-2">
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Log follow-up call summary or next step..."
                />
                <Button
                  size="lg"
                  variant="outline"
                  leftIcon={<Send className="h-4 w-4" />}
                  onClick={async () => {
                    if (!note.trim()) return;
                    await apiClient.addLeadNote(lead.id, 'Advisor Note', note.trim(), lead.ownerName);
                    await Promise.all([
                      queryClient.invalidateQueries({ queryKey: ['leads'] }),
                      queryClient.invalidateQueries({ queryKey: ['activities'] }),
                    ]);
                    setNote('');
                    pushToast({ title: 'Note logged to timeline', tone: 'success' });
                  }}
                >
                  Log Note
                </Button>
              </div>
              <Timeline
                items={leadActivities.map((a) => ({
                  id: a.id,
                  category: a.type,
                  title: a.title,
                  description: a.description,
                  actor: a.actor,
                  timestamp: a.timestamp,
                }))}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
