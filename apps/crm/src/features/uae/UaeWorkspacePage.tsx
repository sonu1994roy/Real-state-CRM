import { useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Input,
  PageHeader,
  Select,
  Textarea,
  formatMinorMoney,
  hasPermission,
  useToast,
} from '@propcrm/ui';
import type {
  UaeBuyer,
  UaeBuyerStage,
  UaeInvestor,
  UaeInvestorInput,
  UaeInvestorStage,
  UaeSourceKind,
  UaeViewingUpdate,
} from '@propcrm/types';
import { apiClient } from '../../state/appStore';

const uae = apiClient.uae;
const panels = [
  { key: 'buyers', label: 'Buyer enquiries', permission: 'leads:read' },
  { key: 'inventory', label: 'Inventory', permission: 'listings:read' },
  { key: 'investors', label: 'Investor opportunities', permission: 'investors:read' },
] as const;
type Panel = (typeof panels)[number]['key'];
type WorkspaceProps = { permissions: string[]; actorKey: string };
const box = 'space-y-3 rounded-lg border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4';
const grid = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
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
    <label className="grid gap-1 text-sm font-medium">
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
        subtitle="Manage enquiries, approved stock and investor opportunities."
      />
      {loading && <p role="status">Loading Dubai workspace…</p>}
      {!loading && (!enabled || !uae || !selected) && (
        <p>This workspace is available to authorised users in the configured Dubai tenancy.</p>
      )}
      {enabled && uae && selected && (
        <>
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
          {selected.key === 'inventory' && (
            <InventoryPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
          {selected.key === 'investors' && (
            <InvestorsPanel key={actorKey} actorKey={actorKey} permissions={permissions} />
          )}
        </>
      )}
    </main>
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
              className="block underline"
              href={listing.madmounUrl}
              target="_blank"
              rel="noreferrer"
            >
              Check Madmoun permit
            </a>
          )}
          {listing.madmounQrUrl && (
            <a
              className="block underline"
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
        <details key={row.id} className={box}>
          <summary className="cursor-pointer font-semibold">
            {row.investorName} · {investorStages[row.stage]} · {row.score}/100
          </summary>
          <p className="whitespace-pre-wrap break-words">{row.mandate}</p>
          <a className="block underline" href={row.evidenceUrl} target="_blank" rel="noreferrer">
            Review source evidence
          </a>
          {canEdit && <InvestorForm key={row.updatedAt} row={row} actions={actions} />}
        </details>
      ))}
      <Pager page={page} total={data.total} pageSize={data.pageSize} go={setPage} />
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
