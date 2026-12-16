import { Badge, Button, Drawer, Modal, formatINR } from '@propcrm/ui';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../state/appStore';

export function exportToCsv(filename: string, rows: Record<string, string | number | boolean | undefined>[]) {
  const firstRow = rows[0];
  if (!firstRow) return;
  const headers = Object.keys(firstRow);
  const escape = (val: unknown) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger-solid' : 'primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-xs text-[var(--pc-text-secondary)]">
        This action is recorded in the PropCRM audit log.
      </p>
    </Modal>
  );
}

export function Customer360Drawer({
  open,
  onClose,
  contactName,
  phone,
  email,
}: {
  open: boolean;
  onClose: () => void;
  contactName: string;
  phone: string;
  email?: string;
}) {
  const leadsQ = useQuery({ queryKey: ['leads'], queryFn: () => apiClient.getLeads(), enabled: open });
  const visitsQ = useQuery({ queryKey: ['visits'], queryFn: () => apiClient.getSiteVisits(), enabled: open });
  const bookingsQ = useQuery({ queryKey: ['bookings'], queryFn: () => apiClient.getBookings(), enabled: open });
  const convQ = useQuery({ queryKey: ['conversations'], queryFn: () => apiClient.getConversations(), enabled: open });

  const leads = (leadsQ.data ?? []).filter(
    (l) => l.name.toLowerCase() === contactName.toLowerCase() || l.phone === phone,
  );
  const leadIds = new Set(leads.map((l) => l.id));
  const visits = (visitsQ.data ?? []).filter(
    (v) => leadIds.has(v.leadId) || v.leadName.toLowerCase() === contactName.toLowerCase(),
  );
  const bookings = (bookingsQ.data ?? []).filter(
    (b) => b.customerName.toLowerCase() === contactName.toLowerCase(),
  );
  const chats = (convQ.data ?? []).filter(
    (c) => c.contactName.toLowerCase() === contactName.toLowerCase() || c.phone === phone,
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={`Customer 360 — ${contactName}`}
      description={`${phone}${email ? ` · ${email}` : ''}`}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Close 360 View
        </Button>
      }
    >
      <div className="space-y-4 text-[14px] leading-5">
        <section>
          <h3 className="mb-2 text-[15px] leading-5 font-semibold text-[var(--pc-text)]">
            Linked Enquiries &amp; Pipelines ({leads.length})
          </h3>
          <div className="divide-y divide-[var(--pc-border)] rounded-[8px] border border-[var(--pc-border)]">
            {leads.length === 0 ? (
              <p className="p-3 text-[12px] leading-4 text-[var(--pc-text-muted)]">No active enquiries.</p>
            ) : (
              leads.map((l) => (
                <div key={l.id} className="flex min-h-[40px] items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] leading-[18px] font-medium">{l.projectName}</p>
                    <p className="truncate text-[12px] leading-4 text-[var(--pc-text-muted)]">
                      {l.unitType} · {formatINR(l.budgetMinor, { style: 'compact' })} · {l.ownerName}
                    </p>
                  </div>
                  <Badge tone="primary">{l.stage}</Badge>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[15px] leading-5 font-semibold text-[var(--pc-text)]">
            Bookings &amp; Value ({bookings.length})
          </h3>
          <div className="divide-y divide-[var(--pc-border)] rounded-[8px] border border-[var(--pc-border)]">
            {bookings.length === 0 ? (
              <p className="p-3 text-[12px] leading-4 text-[var(--pc-text-muted)]">No bookings yet.</p>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="flex min-h-[40px] items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13px] leading-[18px] font-medium">
                      {b.unitLabel} · {b.projectName}
                    </p>
                    <p className="truncate tabular-nums text-[12px] leading-4 text-[var(--pc-text-muted)]">
                      Value {formatINR(b.totalValueMinor, { style: 'compact' })} · Token{' '}
                      {formatINR(b.tokenPaidMinor, { style: 'compact' })}
                    </p>
                  </div>
                  <Badge tone="success">{b.stage}</Badge>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[15px] leading-5 font-semibold text-[var(--pc-text)]">
            Site Visits ({visits.length}) &amp; WhatsApp Chats ({chats.length})
          </h3>
          <div className="divide-y divide-[var(--pc-border)] rounded-[8px] border border-[var(--pc-border)]">
            {visits.length === 0 && chats.length === 0 ? (
              <p className="p-3 text-[12px] leading-4 text-[var(--pc-text-muted)]">No recent visits or chats.</p>
            ) : (
              <>
                {visits.map((v) => (
                  <div key={v.id} className="flex h-10 items-center justify-between px-3 text-[13px] leading-[18px]">
                    <span className="truncate font-medium">{v.projectName}</span>
                    <span className="shrink-0 text-[12px] leading-4 text-[var(--pc-text-muted)]">
                      {v.scheduledAt} ({v.status})
                    </span>
                  </div>
                ))}
                {chats.map((c) => (
                  <div key={c.id} className="flex min-h-[40px] items-center justify-between gap-2 px-3 py-2 text-[13px] leading-[18px]">
                    <span className="truncate text-[var(--pc-text)]">
                      WhatsApp ({c.optInStatus}): &ldquo;{c.lastMessagePreview}&rdquo;
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </Drawer>
  );
}
