import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  PIPELINE_STAGE_META,
  PageHeader,
  SkeletonCard,
  StatCard,
  formatMoney,
} from '@propcrm/ui';
import type { DashboardTaskItem, PipelineStageKey } from '@propcrm/types';
import { AlertTriangle, Plus } from 'lucide-react';
import { apiClient, useAppStore } from '../../state/appStore';

export function RoleDashboardPage() {
  const navigate = useNavigate();
  const { demoPersona, demoTenant } = useAppStore();

  const sessionQuery = useQuery({
    queryKey: ['session', demoTenant, demoPersona],
    queryFn: () => apiClient.getSessionContext({ tenantKey: demoTenant, persona: demoPersona }),
  });

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', demoPersona],
    queryFn: () => apiClient.getDashboardSummary(demoPersona),
  });

  const summary = dashboardQuery.data;
  const session = sessionQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title={summary?.headline ?? 'Loading workspace...'}
        subtitle={
          session
            ? `${session.tenant.name} · ${session.tenant.businessModel.toUpperCase()} Workspace`
            : 'Fetching tenant configuration...'
        }
        badges={
          session ? (
            <Badge tone="neutral">
              {session.user.roleLabel} · Scope: {session.user.dataScope}
            </Badge>
          ) : null
        }
        actions={
          summary ? (
            <Button
              size="lg"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => navigate(summary.primaryActionRoute)}
            >
              {summary.primaryActionLabel}
            </Button>
          ) : null
        }
      />

      {dashboardQuery.isError ? (
        <div
          role="alert"
          className="flex items-center justify-between rounded-[8px] border border-[var(--pc-danger)]/40 bg-[var(--pc-surface)] p-4"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-[var(--pc-danger)]" aria-hidden="true" />
            <p className="text-[14px] leading-5 text-[var(--pc-text)]">Failed to load dashboard summary.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void dashboardQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      <section aria-label="Executive KPI strip" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardQuery.isLoading || !summary
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={`sk-${i}`} />)
          : summary.kpis.map((kpi) => (
              <StatCard
                key={kpi.id}
                label={kpi.label}
                value={kpi.value}
                delta={kpi.delta}
                trend={kpi.trend}
              />
            ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <h2 className="text-[15px] leading-5 font-semibold text-[var(--pc-text)]">Pipeline Snapshot</h2>
            <Badge tone="neutral">{session?.tenant.currency ?? 'AED'}</Badge>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-[var(--pc-border)]">
            {(summary?.pipeline ?? []).map((stage) => {
              const meta =
                PIPELINE_STAGE_META[stage.stageKey as PipelineStageKey] ??
                PIPELINE_STAGE_META.new;
              return (
                <div
                  key={stage.stageKey}
                  className="flex h-10 items-center justify-between px-4"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.dotColor }}
                      aria-hidden="true"
                    />
                    <span className={`inline-flex h-[22px] items-center rounded-full px-2 text-[12px] font-medium leading-none ${meta.className}`}>
                      {stage.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <span className="tabular-nums text-[13px] leading-[18px] font-semibold text-[var(--pc-text)]">
                      {stage.count} deals
                    </span>
                    {stage.valueMinor > 0 ? (
                      <span className="w-20 tabular-nums text-[12px] leading-4 text-[var(--pc-text-muted)]">
                        {formatMoney(stage.valueMinor, session?.tenant.currency ?? 'AED', { style: 'compact' })}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="min-w-0 lg:col-span-7">
          <DataTable<DashboardTaskItem>
            caption="Priority action queue"
            data={summary?.tasks ?? []}
            loading={dashboardQuery.isLoading}
            rowKey={(t) => t.id}
            showDensityToggle={false}
            emptyTitle="All caught up"
            emptyDescription="No pending actions assigned for your role."
            columns={[
              {
                key: 'title',
                header: 'Priority Action',
                width: '55%',
                sortable: true,
                sortValue: (t) => t.title,
                render: (t) => <span className="font-medium">{t.title}</span>,
              },
              {
                key: 'status',
                header: 'Due Window',
                width: '25%',
                sortable: true,
                sortValue: (t) => t.status,
                render: (t) => (
                  <Badge
                    tone={
                      t.status === 'overdue'
                        ? 'danger'
                        : t.status === 'today'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {t.status}
                  </Badge>
                ),
              },
              {
                key: 'priority',
                header: 'Priority',
                width: '20%',
                render: (t) => (
                  <Badge tone={t.priority === 'High' ? 'danger' : 'neutral'}>{t.priority}</Badge>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
