import { useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Input,
  PageHeader,
  Select,
  StatCard,
  Textarea,
  formatMinorMoney,
  hasPermission,
  useToast,
} from '@propcrm/ui';
import type {
  UaeBuyer,
  UaeBuyerMatchResult,
  UaeBuyerStage,
  UaeExternalCrmProvider,
  UaeFeedProvider,
  UaeInvestor,
  UaeInvestorInput,
  UaeInvestorMatchResult,
  UaeInvestorStage,
  UaeSourceKind,
  UaeViewingUpdate,
} from '@propcrm/types';
import { apiClient } from '../../state/appStore';

const uae = apiClient.uae;
const panels = [
  { key: 'buyers', label: 'Buyer enquiries', permission: 'leads:read' },
  { key: 'conversations', label: 'AI Conversations', permission: 'leads:read' },
  { key: 'inventory', label: 'Inventory', permission: 'listings:read' },
  { key: 'connectors', label: 'Connectors & CRM Sync', permission: 'listings:read' },
  { key: 'investors', label: 'Investor opportunities', permission: 'investors:read' },
] as const;
type Panel = (typeof panels)[number]['key'];
type WorkspaceProps = { permissions: string[]; actorKey: string };
const box = 'min-w-0 space-y-3 overflow-hidden rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4';
const grid = 'grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3';
const quiet = 'text-[var(--pc-text-secondary)]';
const dubaiDateTime = new Intl.DateTimeFormat('en-AE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Dubai',
});

function dubaiTime(value: string) {
  return dubaiDateTime.format(new Date(value));
}

function money(aed: number) {
  return formatMinorMoney(aed * 100, 'AED', 'en-AE');
}

function read(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim();
}

function numberField(form: FormData, name: string) {
  const value = read(form, name);
  return value === '' ? undefined : Number(value);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid w-full min-w-0 gap-1 text-sm font-medium sm:w-auto">
      {label}
      {children}
    </label>
  );
}

function Pager({
  page,
  total,
  pageSize,
  go,
}: {
  page: number;
  total: number;
  pageSize: number;
  go: (page: number) => void;
}) {
  if (total <= pageSize && page === 1) return null;
  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" disabled={page === 1} onClick={() => go(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
      </span>
      <Button variant="outline" disabled={page * pageSize >= total} onClick={() => go(page + 1)}>
        Next
      </Button>
    </div>
  );
}

function useWorkspaceAction(key: Panel, actorKey: string) {
  const client = useQueryClient();
  const { pushToast } = useToast();
  const [working, setWorking] = useState(false);

  async function run<T>(action: () => Promise<T>, title: string | ((result: T) => string)) {
    if (working) return;
    setWorking(true);
    try {
      const result = await action();
      pushToast({ title: typeof title === 'string' ? title : title(result), tone: 'success' });
    } catch (error) {
      pushToast({
        title: 'Action could not be completed',
        description: error instanceof Error ? error.message : undefined,
        tone: 'error',
      });
    } finally {
      try {
        await client.invalidateQueries({ queryKey: ['uae', actorKey, key] });
      } finally {
        setWorking(false);
      }
    }
  }
  return { run, working };
}

export function UaeWorkspacePage({
  enabled,
  loading,
  permissions,
  actorKey,
}: WorkspaceProps & { enabled: boolean; loading: boolean }) {
  const [panel, setPanel] = useState<Panel>('buyers');
  const allowed = panels.filter(({ permission }) => hasPermission(permissions, permission));
  const selected = allowed.find(({ key }) => key === panel) ?? allowed[0];

  return (
    <main className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Dubai Workspace"
      />
      {loading && <p role="status">Loading Dubai workspace…</p>}
      {!loading && (!enabled || !uae || !selected) && (
        <p>This workspace is available to authorised users in the configured Dubai tenancy.</p>
      )}
      {enabled && uae && selected && (
        <>
          <UaeAnalyticsStrip actorKey={actorKey} />
          <nav aria-label="Dubai workspace sections" className="flex flex-wrap gap-2">
            {allowed.map(({ key, label }) => (
              <Button
                type="button"
                key={key}
                variant={selected.key === key ? 'primary' : 'outline'}
                aria-pressed={selected.key === key}
                onClick={() => setPanel(key)}
              >
                {label}
              </Button>
            ))}
          </nav>
          {selected.key === 'buyers' && (
            <BuyersPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
          {selected.key === 'conversations' && (
            <ConversationsPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
          {selected.key === 'inventory' && (
            <InventoryPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
          {selected.key === 'connectors' && (
            <ConnectorsPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
          {selected.key === 'investors' && (
            <InvestorsPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
        </>
      )}
    </main>
  );
}

function UaeAnalyticsStrip({ actorKey }: { actorKey: string }) {
  const analytics = useQuery({
    queryKey: ['uae', actorKey, 'analytics'],
    queryFn: () => uae!.analytics(),
  });
  if (analytics.isError) return null;
  const d = analytics.data;
  return (
    <section
      aria-label="Dubai executive metrics"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      <StatCard
        loading={analytics.isPending}
        label="Published Dubai Stock"
        value={d ? String(d.publishedStockCount) : '0'}
        delta={
          d ? `${d.totalStockCount} total · ${d.expiringPermitsSoonCount} permits expiring` : undefined
        }
        trend={d && d.expiringPermitsSoonCount > 0 ? 'negative' : 'positive'}
      />
      <StatCard
        loading={analytics.isPending}
        label="Qualified Buyer Pipeline"
        value={d ? String(d.buyersTotal) : '0'}
        delta={d ? `${d.buyersHotCount} hot · avg ${d.avgBuyerScore}/100` : undefined}
        trend="positive"
      />
      <StatCard
        loading={analytics.isPending}
        label="AI & WhatsApp Desk"
        value={d ? String(d.aiActiveConversationsCount) : '0'}
        delta={
          d
            ? `${d.humanHandoffConversationsCount} handoff · ${d.openWhatsappWindowCount} open 24h`
            : undefined
        }
        trend="neutral"
      />
      <StatCard
        loading={analytics.isPending}
        label="Viewings & CRM Syncs"
        value={d ? String(d.scheduledViewingsCount) : '0'}
        delta={
          d ? `${d.requestedViewingsCount} requested · ${d.recentSyncRunsCount} sync runs` : undefined
        }
        trend="positive"
      />
    </section>
  );
}

function BuyersPanel({ actorKey, permissions }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['uae', actorKey, 'buyers', page],
    queryFn: () => uae!.buyers(page),
  });
  const actions = useWorkspaceAction('buyers', actorKey);
  if (query.isPending) return <p role="status">Loading buyer enquiries…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  const { data } = query;

  return (
    <section className="space-y-3" aria-label="Buyer enquiries">
      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">{data.total} enquiries</Badge>
        <Badge tone="info">{data.open} open</Badge>
        <Badge tone="warning">{data.viewingRequests} viewing requests</Badge>
      </div>
      {!data.rows.length && <p className={quiet}>No buyer enquiries on this page.</p>}
      {data.rows.map((buyer) => (
        <BuyerDetail
          key={buyer.id}
          buyer={buyer}
          canEdit={hasPermission(permissions, 'leads:write')}
          actions={actions}
        />
      ))}
      <Pager page={page} total={data.total} pageSize={data.pageSize} go={setPage} />
    </section>
  );
}

function BuyerDetail({
  buyer,
  canEdit,
  actions,
}: {
  buyer: UaeBuyer;
  canEdit: boolean;
  actions: ReturnType<typeof useWorkspaceAction>;
}) {
  const { lead, requirements } = buyer;
  const visit = lead.siteVisits[0];
  const notice = visit?.uaeNotices?.find((entry) => entry.scheduledAt === visit.scheduledAt);
  const [stage, setStage] = useState<UaeBuyerStage>(lead.stage);
  const [matchResult, setMatchResult] = useState<UaeBuyerMatchResult | null>(null);
  const [crmProvider, setCrmProvider] = useState<UaeExternalCrmProvider>('propspace');
  const [syncRef, setSyncRef] = useState('');
  const openViewing = visit && ['scheduled', 'requested'].includes(visit.status);

  function updateStage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = read(new FormData(event.currentTarget), 'reason');
    void actions.run(
      () => uae!.setBuyerStage(buyer.id, stage, reason || undefined),
      'Enquiry updated',
    );
  }

  function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!visit) return;
    const value = read(new FormData(event.currentTarget), 'time');
    const input: UaeViewingUpdate = {
      status: 'scheduled',
      ...(value && {
        scheduledAt: new Date(value + ':00+04:00').toISOString(),
      }),
    };
    void actions.run(() => uae!.updateViewing(visit.id, input), 'Viewing confirmed');
  }

  const contactHref =
    buyer.contactChannel === 'email'
      ? 'mailto:' + lead.email
      : buyer.contactChannel === 'whatsapp'
        ? 'https://wa.me/' + lead.phone.slice(1)
        : 'tel:' + lead.phone;

  return (
    <details className={box}>
      <summary className="cursor-pointer font-semibold">
        {lead.name} · {lead.projectName} · {lead.scorePoints}/100
        <span className={'ms-2 text-sm font-normal ' + quiet}>{lead.stage}</span>
      </summary>
      <div className={grid}>
        <div>
          <p>Adviser {lead.ownerName}</p>
          <p>Follow-up due {dubaiTime(lead.nextFollowUpAt)} GST</p>
          <p>Contact requested through {buyer.contactChannel}</p>
          {lead.stage !== 'lost' && (
            <a
              href={contactHref}
              className="font-semibold underline"
              target={buyer.contactChannel === 'whatsapp' ? '_blank' : undefined}
              rel="noreferrer"
            >
              {buyer.contactChannel === 'email' ? lead.email : lead.phone}
            </a>
          )}
        </div>
        <div>
          <p className="font-semibold">Qualification</p>
          <ul className="list-inside list-disc">
            {buyer.scoreReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {requirements.maxPriceAed ? <p>Budget {money(requirements.maxPriceAed)}</p> : null}
          {requirements.community && <p>{requirements.community}</p>}
        </div>
        <div>
          <p className="font-semibold">Contact consent</p>
          <p>{dubaiTime(buyer.consentAt)} GST</p>
          <p>{buyer.noticeVersion}</p>
          {lead.lostReason && <p>{lead.lostReason}</p>}
        </div>
      </div>
      {canEdit && (
        <form onSubmit={updateStage} className="flex flex-wrap items-end gap-2">
          <Field label="Enquiry stage">
            <Select
              value={stage}
              onChange={(event) => setStage(event.target.value as UaeBuyerStage)}
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="lost">Closed</option>
            </Select>
          </Field>
          {stage === 'lost' && (
            <Field label="Closure reason">
              <Input name="reason" defaultValue={lead.lostReason ?? ''} required maxLength={300} />
            </Field>
          )}
          <Button type="submit" disabled={actions.working}>
            Save enquiry
          </Button>
        </form>
      )}
      {canEdit && (
        <div className="space-y-3 border-t border-[var(--pc-border)] pt-3">
          <div className="flex flex-wrap items-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={actions.working}
              onClick={() =>
                void actions.run(async () => {
                  const res = await uae!.aiMatchBuyer(buyer.id);
                  setMatchResult(res);
                  return res;
                }, (res) => `AI matched ${res.matches.length} Dubai listings`)
              }
            >
              Run AI Match
            </Button>
            <Field label="External UAE CRM">
              <Select
                aria-label="External UAE CRM"
                value={crmProvider}
                onChange={(event) =>
                  setCrmProvider(event.target.value as UaeExternalCrmProvider)
                }
              >
                <option value="propspace">PropSpace UAE</option>
                <option value="hubspot">HubSpot CRM</option>
                <option value="webhook">Custom CRM Webhook</option>
              </Select>
            </Field>
            <Button
              type="button"
              variant="outline"
              disabled={actions.working}
              onClick={() =>
                void actions.run(async () => {
                  const res = await uae!.syncBuyerCrm(buyer.id, crmProvider);
                  setSyncRef(`${res.provider} (${res.mode}) · ${res.reference}`);
                  return res;
                }, (res) => `Synced to ${res.provider}`)
              }
            >
              Sync to CRM
            </Button>
          </div>
          {syncRef && <p className={quiet}>CRM sync reference: {syncRef}</p>}
          {matchResult && (
            <div className="space-y-2 rounded border border-[var(--pc-border)] p-3" role="status">
              <p className="font-semibold">
                AI Buyer Acquisition Match · Fit Score {matchResult.aiScore}/100
              </p>
              <p className={quiet}>{matchResult.intentSummary}</p>
              {matchResult.matches.length > 0 ? (
                <ul className="space-y-1 text-sm">
                  {matchResult.matches.map((item) => (
                    <li key={item.id}>
                      <strong>{item.title}</strong> ({item.community}) · {money(item.priceAed)} ·{' '}
                      <Badge tone="success">{item.fitScore}% fit</Badge>{' '}
                      <span className={quiet}>{item.matchReasons.join(' · ')}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={quiet}>No active matching listings found for current budget/community.</p>
              )}
              <p className="text-xs text-[var(--pc-text-secondary)]">
                Suggested reply: {matchResult.suggestedReply}
              </p>
            </div>
          )}
        </div>
      )}
      {visit && (
        <div className="space-y-2 border-t border-[var(--pc-border)] pt-3">
          <p>
            <strong>Viewing {visit.status}</strong> · {dubaiTime(visit.scheduledAt)} GST ·{' '}
            {visit.agentName}
          </p>
          {notice && (
            <p>
              Confirmation{' '}
              {notice.status === 'accepted' ? 'accepted by the provider' : notice.status}
            </p>
          )}
          {canEdit && openViewing && (
            <div className="flex flex-wrap items-end gap-2">
              <form onSubmit={schedule} className="flex flex-wrap items-end gap-2">
                <Field label="New time in Dubai, if changing">
                  <Input name="time" type="datetime-local" />
                </Field>
                <Button type="submit" disabled={actions.working}>
                  {visit.status === 'requested' ? 'Confirm viewing' : 'Update viewing'}
                </Button>
              </form>
              {visit.status === 'scheduled' && (
                <>
                  {buyer.contactChannel !== 'phone' && !notice && (
                    <Button
                      variant="outline"
                      disabled={actions.working}
                      onClick={() =>
                        void actions.run(
                          () => uae!.sendViewingConfirmation(visit.id),
                          (result) =>
                            result.status === 'accepted'
                              ? 'Confirmation accepted by the provider'
                              : 'Confirmation ' + result.status,
                        )
                      }
                    >
                      Send confirmation
                    </Button>
                  )}
                  {new Date(visit.scheduledAt).getTime() <= Date.now() && (
                    <Button
                      variant="outline"
                      disabled={actions.working}
                      onClick={() =>
                        void actions.run(
                          () => uae!.updateViewing(visit.id, { status: 'completed' }),
                          'Viewing completed',
                        )
                      }
                    >
                      Complete
                    </Button>
                  )}
                </>
              )}
              <Button
                variant="outline"
                disabled={actions.working}
                onClick={() =>
                  void actions.run(
                    () => uae!.updateViewing(visit.id, { status: 'cancelled' }),
                    'Viewing cancelled',
                  )
                }
              >
                Cancel viewing
              </Button>
            </div>
          )}
        </div>
      )}
    </details>
  );
}

function InventoryPanel({ actorKey, permissions }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const [stockError, setStockError] = useState('');
  const query = useQuery({
    queryKey: ['uae', actorKey, 'inventory', page],
    queryFn: () => uae!.inventory(page),
  });
  const actions = useWorkspaceAction('inventory', actorKey);
  const canPublish = hasPermission(permissions, 'listings:publish');
  const canImport = hasPermission(permissions, 'listings:write');
  if (query.isPending) return <p role="status">Loading inventory…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  const { data } = query;

  function addSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void actions.run(
      () =>
        uae!.registerSource({
          code: read(form, 'code'),
          name: read(form, 'name'),
          termsRef: read(form, 'terms'),
          kind: read(form, 'kind') as UaeSourceKind,
        }),
      'Inventory source registered',
    );
  }

  function importStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const rows: unknown = JSON.parse(read(form, 'stock'));
      if (!Array.isArray(rows)) throw new Error('Provide a JSON array');
      setStockError('');
      void actions.run(
        () => uae!.syncStock(read(form, 'source'), rows),
        (result) =>
          result.created +
          ' added · ' +
          result.updated +
          ' updated · ' +
          result.ignored +
          ' unchanged',
      );
    } catch {
      setStockError('Enter a JSON array of normalized inventory records.');
    }
  }

  return (
    <section className="space-y-3" aria-label="Dubai inventory">
      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">{data.total} inventory records</Badge>
        <Badge tone="success">{data.publicTotal} visible in search</Badge>
        <Badge tone="info">{data.sources.length} sources</Badge>
      </div>
      <details className={box} open={!data.sources.length || undefined}>
        <summary className="cursor-pointer font-semibold">Inventory sources</summary>
        <ul className="grid gap-2">
          {data.sources.map((source) => (
            <li key={source.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {source.name} · {source.kind} · {source.code} ·{' '}
                {source.disabledAt ? 'Disabled' : 'Active'}
                {source.lastSyncAt && ' · Synced ' + dubaiTime(source.lastSyncAt) + ' GST'}
              </span>
              {canPublish && (
                <Button
                  variant="outline"
                  disabled={actions.working}
                  onClick={() => {
                    if (
                      !source.disabledAt &&
                      !window.confirm('Disable this source and unpublish its listings?')
                    )
                      return;
                    void actions.run(
                      () => uae!.setSourceActive(source.code, Boolean(source.disabledAt)),
                      'Source updated',
                    );
                  }}
                >
                  {source.disabledAt ? 'Enable' : 'Disable'}
                </Button>
              )}
            </li>
          ))}
        </ul>
        {canPublish && (
          <form onSubmit={addSource} className={grid}>
            <Field label="Source name">
              <Input name="name" required maxLength={100} />
            </Field>
            <Field label="Source code">
              <Input name="code" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={40} />
            </Field>
            <Field label="Source type">
              <Select name="kind">
                <option value="developer">Developer</option>
                <option value="secondary">Secondary market</option>
                <option value="provider">Inventory provider</option>
              </Select>
            </Field>
            <Field label="Mandate or licence reference">
              <Input name="terms" required maxLength={200} />
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={actions.working}>
                Register source
              </Button>
            </div>
          </form>
        )}
      </details>
      {canImport && data.sources.some((source) => !source.disabledAt) && (
        <details className={box}>
          <summary className="cursor-pointer font-semibold">Import stock update</summary>
          <form onSubmit={importStock} className="space-y-2">
            <Field label="Source">
              <Select name="source" required>
                {data.sources
                  .filter((source) => !source.disabledAt)
                  .map((source) => (
                    <option key={source.id} value={source.code}>
                      {source.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Normalized listing updates">
              <Textarea name="stock" required spellCheck={false} placeholder="[]" />
            </Field>
            {stockError && <p role="alert">{stockError}</p>}
            <Button type="submit" disabled={actions.working}>
              Import stock
            </Button>
          </form>
        </details>
      )}
      {!data.rows.length && <p className={quiet}>No stock on this page.</p>}
      {data.rows.map((listing) => (
        <article key={listing.id} className={box}>
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="font-semibold">{listing.title}</h2>
            <Badge tone={listing.publishStatus === 'published' ? 'success' : 'neutral'}>
              {listing.publishStatus} · {listing.status}
            </Badge>
          </div>
          <p>
            {listing.community} · {money(listing.priceAed)}
            {listing.transaction === 'rent' && ' per year'}
          </p>
          <p className={quiet}>
            Listing ID {listing.id} · Source ID {listing.externalId} · Observed{' '}
            {dubaiTime(listing.sourceUpdatedAt)} GST
          </p>
          <p>
            {listing.permitNumber ? 'Permit ' + listing.permitNumber : 'Permit details needed'}
            {listing.permitExpiresAt && ' · Expires ' + dubaiTime(listing.permitExpiresAt) + ' GST'}
          </p>
          {listing.madmounUrl && (
            <a
              className="block break-all underline"
              href={listing.madmounUrl}
              target="_blank"
              rel="noreferrer"
            >
              Check Madmoun permit
            </a>
          )}
          {listing.madmounQrUrl && (
            <a
              className="block break-all underline"
              href={listing.madmounQrUrl}
              target="_blank"
              rel="noreferrer"
            >
              Review supplied QR image
            </a>
          )}
          {canPublish && (
            <Button
              variant="outline"
              disabled={actions.working}
              onClick={() =>
                void actions.run(
                  () => uae!.setPublication(listing.id, listing.publishStatus !== 'published'),
                  'Publication updated',
                )
              }
            >
              {listing.publishStatus === 'published' ? 'Unpublish' : 'Approve and publish'}
            </Button>
          )}
        </article>
      ))}
      <Pager page={page} total={data.total} pageSize={data.pageSize} go={setPage} />
    </section>
  );
}

const investorStages: Record<UaeInvestorStage, string> = {
  research: 'Research',
  qualified: 'Qualified',
  presented: 'Presented',
  won: 'Won',
  closed: 'Closed',
};

function InvestorsPanel({ actorKey, permissions }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['uae', actorKey, 'investors', page],
    queryFn: () => uae!.investors(page),
  });
  const actions = useWorkspaceAction('investors', actorKey);
  const canEdit = hasPermission(permissions, 'investors:write');
  if (query.isPending) return <p role="status">Loading investor opportunities…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  const { data } = query;

  return (
    <section className="space-y-3" aria-label="Investor opportunities">
      <div className="flex flex-wrap gap-2">
        {Object.entries(investorStages).map(([key, label]) => (
          <Badge key={key} tone="neutral">
            {label} · {data.stages[key as UaeInvestorStage] ?? 0}
          </Badge>
        ))}
      </div>
      {canEdit && (
        <details className={box}>
          <summary className="cursor-pointer font-semibold">Record investor opportunity</summary>
          <InvestorForm actions={actions} />
        </details>
      )}
      {canEdit && <InvestorResearch />}
      {!data.rows.length && <p className={quiet}>No investor opportunities on this page.</p>}
      {data.rows.map((row) => (
        <InvestorRow
          key={row.id}
          row={row}
          canEdit={canEdit}
          actions={actions}
        />
      ))}
      <Pager page={page} total={data.total} pageSize={data.pageSize} go={setPage} />
    </section>
  );
}

function InvestorRow({
  row,
  canEdit,
  actions,
}: {
  row: UaeInvestor;
  canEdit: boolean;
  actions: ReturnType<typeof useWorkspaceAction>;
}) {
  const [matchResult, setMatchResult] = useState<UaeInvestorMatchResult | null>(null);
  return (
    <details className={box}>
      <summary className="cursor-pointer font-semibold">
        {row.investorName} · {investorStages[row.stage]} · {row.score}/100
      </summary>
      <p className="whitespace-pre-wrap break-words">{row.mandate}</p>
      <a className="block break-all underline" href={row.evidenceUrl} target="_blank" rel="noreferrer">
        Review source evidence
      </a>
      {canEdit && (
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            disabled={actions.working}
            onClick={() =>
              void actions.run(async () => {
                const res = await uae!.enrichInvestor(row.id);
                setMatchResult(res);
                return res;
              }, (res) => `Matched ${res.matches.length} investment opportunities`)
            }
          >
            AI Opportunity Match
          </Button>
          {matchResult && (
            <div className="space-y-2 rounded border border-[var(--pc-border)] p-3" role="status">
              <p className="font-semibold">
                Investment Fit & Diligence Checklist · Score {matchResult.score}/100
              </p>
              <ul className="list-inside list-disc text-xs text-[var(--pc-text-secondary)]">
                {matchResult.diligenceChecklist.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {matchResult.matches.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {matchResult.matches.map((listing) => (
                    <li key={listing.id}>
                      <strong>{listing.title}</strong> ({listing.community}) · {money(listing.priceAed)}{' '}
                      · <Badge tone="success">{listing.fitScore}% fit</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
      {canEdit && <InvestorForm key={row.updatedAt} row={row} actions={actions} />}
    </details>
  );
}

function ConversationsPanel({ actorKey, permissions }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['uae', actorKey, 'conversations', page],
    queryFn: () => uae!.conversations(page),
  });
  const actions = useWorkspaceAction('conversations', actorKey);
  const canEdit = hasPermission(permissions, 'leads:write');
  if (query.isPending) return <p role="status">Loading AI conversations…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  const { data } = query;

  return (
    <section className="space-y-3" aria-label="AI WhatsApp & Buyer Conversations">
      <div className="flex flex-wrap gap-2">
        <Badge tone="success">{data.aiActiveCount} AI active</Badge>
        <Badge tone="warning">{data.handoffCount} human handoff</Badge>
        <Badge tone="info">{data.windowOpenCount} open 24h Meta window</Badge>
      </div>
      {!data.rows.length && <p className={quiet}>No AI or WhatsApp conversations yet.</p>}
      {data.rows.map((conv) => (
        <article key={conv.id} className={box}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">
                {conv.customerName} · {conv.phone}
              </h2>
              <p className={quiet}>
                {conv.locale.toUpperCase()} · {conv.channel} · AI Score {conv.aiScore}/100
                {conv.assignedTo ? ` · Assigned ${conv.assignedTo}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge
                tone={
                  conv.status === 'opted_out'
                    ? 'danger'
                    : conv.status === 'human_handoff'
                      ? 'warning'
                      : 'success'
                }
              >
                {conv.status}
              </Badge>
              <Badge tone={conv.windowOpen24h ? 'info' : 'neutral'}>
                {conv.windowOpen24h ? '24h window open' : 'Template required (>24h)'}
              </Badge>
            </div>
          </div>
          {conv.intentSummary && <p>{conv.intentSummary}</p>}
          <ul className="space-y-1 border-t border-[var(--pc-border)] pt-2 text-sm">
            {conv.messages.slice(-5).map((msg) => (
              <li key={msg.id}>
                <strong>[{msg.sender}]</strong> ({msg.channel}): {msg.body}
              </li>
            ))}
          </ul>
          {canEdit && conv.status !== 'opted_out' && (
            <div className="space-y-2 border-t border-[var(--pc-border)] pt-3">
              <div className="flex flex-wrap gap-2">
                {conv.status === 'ai_active' ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actions.working}
                    onClick={() =>
                      void actions.run(
                        () =>
                          uae!.setConversationHandoff(conv.id, { status: 'human_handoff' }),
                        'Transferred conversation to human adviser',
                      )
                    }
                  >
                    Take over (Human handoff)
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actions.working}
                    onClick={() =>
                      void actions.run(
                        () => uae!.setConversationHandoff(conv.id, { status: 'ai_active' }),
                        'Resumed AI buyer agent',
                      )
                    }
                  >
                    Resume AI Agent
                  </Button>
                )}
              </div>
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const body = read(form, 'body');
                  const channel = read(form, 'channel') as 'whatsapp' | 'email' | 'internal';
                  const useTemplate = form.get('useTemplate') === 'on';
                  if (!body) return;
                  const formEl = event.currentTarget;
                  void actions.run(async () => {
                    const res = await uae!.sendConversationMessage(conv.id, {
                      body,
                      channel,
                      useTemplate,
                    });
                    formEl.reset();
                    return res;
                  }, 'Message sent');
                }}
              >
                <Field label="Reply message">
                  <Input name="body" required minLength={1} maxLength={1000} />
                </Field>
                <Field label="Channel">
                  <Select name="channel" defaultValue="whatsapp">
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                    <option value="internal">Internal Note</option>
                  </Select>
                </Field>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" name="useTemplate" />
                  Use approved template
                </label>
                <Button type="submit" disabled={actions.working}>
                  Send reply
                </Button>
              </form>
            </div>
          )}
        </article>
      ))}
      <Pager page={page} total={data.total} pageSize={data.pageSize} go={setPage} />
    </section>
  );
}

const SAMPLE_FEED_ITEMS = JSON.stringify(
  [
    {
      reference_number: 'PF-DXB-9021',
      title: 'Sobha Hartland II Sky Residence 2BR',
      offering_type: 'RS',
      completion_status: 'off_plan',
      community: 'Mohammed Bin Rashid City',
      price: 2650000,
      bedrooms: 2,
      bathrooms: 3,
      size: 1380,
      permit_number: '7199201144',
      status: 'available',
    },
  ],
  null,
  2,
);

function ConnectorsPanel({ actorKey, permissions }: WorkspaceProps) {
  const connectorsQuery = useQuery({
    queryKey: ['uae', actorKey, 'connectors'],
    queryFn: () => uae!.connectors(),
  });
  const inventoryQuery = useQuery({
    queryKey: ['uae', actorKey, 'inventory', 1],
    queryFn: () => uae!.inventory(1),
  });
  const actions = useWorkspaceAction('connectors', actorKey);
  const canImport = hasPermission(permissions, 'listings:write');

  if (connectorsQuery.isPending) return <p role="status">Loading Dubai connectors…</p>;
  if (connectorsQuery.isError) return <p role="alert">{connectorsQuery.error.message}</p>;

  const { connectors, runs } = connectorsQuery.data;
  const activeSources = (inventoryQuery.data?.sources ?? []).filter((s) => !s.disabledAt);

  function pullFeed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const sourceCode = read(form, 'sourceCode');
    const provider = read(form, 'provider') as UaeFeedProvider;
    const feedUrl = read(form, 'feedUrl');
    const rawItems = read(form, 'items');
    let parsedItems: Record<string, unknown>[] | undefined;
    if (!feedUrl && rawItems) {
      try {
        const parsed: unknown = JSON.parse(rawItems);
        if (Array.isArray(parsed)) parsedItems = parsed as Record<string, unknown>[];
      } catch {
        // validation handled by backend if empty
      }
    }
    void actions.run(
      () =>
        uae!.pullSourceFeed(sourceCode, {
          provider,
          ...(feedUrl ? { feedUrl } : {}),
          ...(parsedItems ? { items: parsedItems } : {}),
        }),
      (res) => `${res.provider}: ${res.created} added · ${res.updated} updated`,
    );
  }

  return (
    <section className="space-y-4" aria-label="Dubai Feed Connectors & CRM Sync">
      <div className="grid gap-3 md:grid-cols-2">
        {connectors.map((c) => (
          <article key={c.code} className={box}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{c.name}</h2>
              <Badge tone={c.configured ? 'success' : 'warning'}>
                {c.configured ? 'Live' : 'Sandbox'} · {c.category}
              </Badge>
            </div>
            <p className={quiet}>{c.details}</p>
          </article>
        ))}
      </div>

      {canImport && activeSources.length > 0 && (
        <form onSubmit={pullFeed} className={box}>
          <h2 className="font-semibold">Pull Inventory Provider Feed (Property Finder / Bayut / Developer)</h2>
          <div className={grid}>
            <Field label="Target Inventory Source">
              <Select name="sourceCode" defaultValue={activeSources[0]?.code} required>
                {activeSources.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="External Provider Adapter">
              <Select name="provider" defaultValue="property_finder">
                <option value="property_finder">Property Finder XML/JSON</option>
                <option value="bayut">Bayut / Dubizzle Feed</option>
                <option value="developer_feed">Direct Developer JSON Feed</option>
              </Select>
            </Field>
            <Field label="HTTPS Feed URL (optional — leave blank to ingest payload below)">
              <Input name="feedUrl" type="url" placeholder="https://feeds.example.ae/stock.json" />
            </Field>
          </div>
          <Field label="Sample / Batch Feed Payload">
            <Textarea name="items" defaultValue={SAMPLE_FEED_ITEMS} rows={6} spellCheck={false} />
          </Field>
          <Button type="submit" disabled={actions.working}>
            Run Feed Sync
          </Button>
        </form>
      )}

      <div className={box}>
        <h2 className="font-semibold">Recent Connector Sync Runs</h2>
        {!runs.length && <p className={quiet}>No connector sync runs recorded yet.</p>}
        <ul className="space-y-2 text-sm">
          {runs.map((run) => (
            <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pc-border)] pb-2">
              <div>
                <strong>{run.connectorCode}</strong> · {run.direction} · {run.recordsCount} records
                <p className={quiet}>{run.summary}</p>
              </div>
              <div className="text-right">
                <Badge tone={run.status === 'success' ? 'success' : 'warning'}>{run.status}</Badge>
                <p className={quiet}>{dubaiTime(run.createdAt)} GST</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InvestorResearch() {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [brief, setBrief] =
    useState<Awaited<ReturnType<NonNullable<typeof uae>['investorBrief']>>>();

  async function summarize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const excerpt = read(new FormData(event.currentTarget), 'excerpt');
    setBrief(undefined);
    setError('');
    setWorking(true);
    try {
      setBrief(await uae!.investorBrief(excerpt));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Research assistance is unavailable.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <details className={box}>
      <summary className="cursor-pointer font-semibold">
        Summarize approved investor research
      </summary>
      <form className="space-y-2" onSubmit={summarize}>
        <Field label="Approved organisation excerpt">
          <Textarea name="excerpt" required minLength={20} maxLength={2000} />
        </Field>
        <p className={quiet}>
          Use public or licensed organisational information that you can share with the AI provider.
        </p>
        <Button type="submit" disabled={working}>
          {working ? 'Summarizing…' : 'Draft research brief'}
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {brief && (
        <div role="status">
          <p className="font-semibold">Analyst review</p>
          <p>{brief.brief}</p>
          <p>{brief.evidenceToVerify}</p>
        </div>
      )}
    </details>
  );
}

function InvestorForm({
  row,
  actions,
}: {
  row?: UaeInvestor;
  actions: ReturnType<typeof useWorkspaceAction>;
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: UaeInvestorInput = {
      investorName: read(form, 'investor'),
      evidenceUrl: read(form, 'evidence'),
      mandate: read(form, 'mandate'),
      budgetAed: numberField(form, 'budget'),
      horizonMonths: numberField(form, 'horizon'),
      listingId: read(form, 'listing') || undefined,
    };
    void actions.run(
      () =>
        row
          ? uae!.updateInvestor(row.id, {
              ...input,
              stage: read(form, 'stage') as UaeInvestorStage,
            })
          : uae!.createInvestor(input),
      'Opportunity saved',
    );
  }

  return (
    <form className={grid} onSubmit={save}>
      <Field label="Investor or organisation">
        <Input name="investor" defaultValue={row?.investorName} required maxLength={160} />
      </Field>
      <Field label="Approved source URL">
        <Input name="evidence" type="url" defaultValue={row?.evidenceUrl} required />
      </Field>
      <Field label="Investment mandate">
        <Textarea
          name="mandate"
          defaultValue={row?.mandate}
          required
          minLength={8}
          maxLength={2000}
        />
      </Field>
      <Field label="Budget in AED">
        <Input
          name="budget"
          defaultValue={row?.budgetAed ?? ''}
          type="number"
          min={1}
          max={10000000000}
        />
      </Field>
      <Field label="Horizon in months">
        <Input
          name="horizon"
          defaultValue={row?.horizonMonths ?? ''}
          type="number"
          min={1}
          max={120}
        />
      </Field>
      <Field label="Dubai sale listing ID">
        <Input name="listing" defaultValue={row?.listingId ?? ''} />
      </Field>
      {row && (
        <Field label="Stage">
          <Select name="stage" defaultValue={row.stage}>
            {Object.entries(investorStages).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="flex items-end">
        <Button type="submit" disabled={actions.working}>
          Save opportunity
        </Button>
      </div>
    </form>
  );
}
