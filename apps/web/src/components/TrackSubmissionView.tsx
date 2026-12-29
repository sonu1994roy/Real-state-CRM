'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { OwnerPropertySubmissionDto } from '@propcrm/types';
import { Badge, Button, formatArea, formatINR } from '@propcrm/ui';
import { publicApiClient } from '@/lib/publicApi';
import { CheckCircle2, Clock, FileCheck2, Search } from 'lucide-react';

const LIFECYCLE_STEPS = [
  'submitted',
  'pending_review',
  'verification_in_progress',
  'approved',
  'published',
] as const;

export function TrackSubmissionView({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode || 'SUB-2026-1001');
  const [phoneHint, setPhoneHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [submission, setSubmission] = useState<OwnerPropertySubmissionDto | null>(null);
  const [searched, setSearched] = useState(false);

  const handleTrack = async () => {
    if (!code.trim()) return;
    setLoading(true);
    try {
      const res = await publicApiClient.trackOwnerSubmission(code.trim(), phoneHint.trim() || undefined);
      setSubmission(res);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleTrack();
        }}
        className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label htmlFor="trk-code" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Submission Tracking Code
            </label>
            <input
              id="trk-code"
              type="text"
              placeholder="e.g. SUB-2026-1001"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 font-mono text-sm"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="trk-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Mobile Last 4 Digits (Optional Verification)
            </label>
            <input
              id="trk-phone"
              type="text"
              placeholder="e.g. 7112"
              value={phoneHint}
              onChange={(e) => setPhoneHint(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 font-mono text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              disabled={loading}
              className="w-full"
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            >
              {loading ? 'Checking...' : 'Track Status'}
            </Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--pc-text-muted)]">
          <span>Demo tracking IDs:</span>
          {['SUB-2026-1001', 'SUB-2026-1003', 'SUB-2026-1005'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setCode(sample)}
              className="font-mono text-[var(--pc-primary)] underline"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {searched && !submission ? (
        <div role="status" className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 text-sm">
          No matching property submission found for code <span className="font-mono font-semibold">{code}</span>.
        </div>
      ) : null}

      {submission ? (
        <div className="space-y-5 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--pc-border)] pb-4">
            <div>
              <p className="font-mono text-xs text-[var(--pc-primary)]">
                {submission.trackingCode} • {submission.purpose.toUpperCase()} • {submission.propertyCategory.toUpperCase()}
              </p>
              <h2 className="mt-1 font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
                {submission.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                {submission.address}, {submission.locality}, {submission.city} ({submission.pincode})
              </p>
            </div>
            <div className="text-right">
              <Badge tone={submission.status === 'published' || submission.status === 'approved' ? 'success' : submission.status === 'rejected' ? 'danger' : 'warning'}>
                {submission.status.replace(/_/g, ' ')}
              </Badge>
              <p className="mt-2 tabular-nums text-lg font-semibold text-[var(--pc-text)]">
                {formatINR(submission.priceMinor, {
                  style: submission.purpose === 'sell' ? 'compact' : 'full',
                  perMonth: submission.purpose !== 'sell',
                })}
              </p>
              <p className="text-xs text-[var(--pc-text-muted)]">
                {formatArea(submission.areaSqFt)}
              </p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-5">
            {LIFECYCLE_STEPS.map((st, idx) => {
              const currentIdx = LIFECYCLE_STEPS.indexOf(
                submission.status as (typeof LIFECYCLE_STEPS)[number],
              );
              const reached = currentIdx >= idx;
              return (
                <div
                  key={st}
                  className={`rounded-[4px] border p-2.5 text-xs ${
                    reached
                      ? 'border-[var(--pc-success)] bg-[var(--pc-success-soft)] text-[var(--pc-success-soft-fg)]'
                      : 'border-[var(--pc-border)] bg-[var(--pc-bg)] text-[var(--pc-text-muted)]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold capitalize">
                    {reached ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{st.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {submission.correctionRequestReason ? (
            <div className="rounded-[4px] border border-[var(--pc-warning)] bg-[var(--pc-warning-soft)] p-4 text-xs text-[var(--pc-warning-soft-fg)]">
              <strong>Correction Requested:</strong> {submission.correctionRequestReason}
            </div>
          ) : null}

          <div className="grid gap-4 border-t border-[var(--pc-border)] pt-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[var(--pc-text-muted)]">Assigned Verifier</p>
              <p className="font-semibold text-[var(--pc-text)]">{submission.assignedInspector}</p>
            </div>
            <div>
              <p className="text-[var(--pc-text-muted)]">Mobile OTP Verification</p>
              <p className="flex items-center gap-1 font-semibold text-[var(--pc-success)]">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submission.otpVerified ? 'Verified Owner Phone' : 'Pending OTP'}</span>
              </p>
            </div>
            <div>
              <p className="text-[var(--pc-text-muted)]">Reviewer Notes</p>
              <p className="text-[var(--pc-text)]">{submission.reviewNotes}</p>
            </div>
          </div>

          {submission.approvedListingId && submission.status === 'published' ? (
            <Link
              href="/buy"
              className="inline-flex h-9 items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-xs font-medium text-[var(--pc-primary-fg)]"
            >
              View Published Listing on Portal
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
