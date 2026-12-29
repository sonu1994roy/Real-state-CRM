'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { RfpDto, RfpProposalDto, RfpProposalOptionDto, RfpQuestionDto } from '@propcrm/types';
import { Button, formatMoney } from '@propcrm/ui';
import {
  Calendar,
  CheckCircle2,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  askPublicRfpQuestion,
  submitPublicRfpProposal,
  trackPublicRfpProposal,
} from '@/lib/publicApi';

const CATEGORY_LABELS: Record<string, string> = {
  office_space: 'Office Leasing',
  commercial_leasing: 'Commercial Leasing',
  warehouse: 'Warehouse & Logistics',
  retail: 'Retail & F&B',
  portfolio_marketing: 'Portfolio Brokerage',
  property_management: 'Property Management',
  developer_investment: 'Developer & Investment',
  construction_interior: 'Fit-Out & Construction',
  platform_technology: 'PropTech & CRM Platform',
};

export function RfpDirectoryClient({ rfps }: { rfps: RfpDto[] }) {
  const [trackCode, setTrackCode] = useState('');
  const [tracked, setTracked] = useState<RfpProposalDto | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [rfpTypeFilter, setRfpTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [txFilter, setTxFilter] = useState('');
  const [queryFilter, setQueryFilter] = useState('');

  const filteredRfps = useMemo(() => {
    return rfps.filter((r) => {
      if (rfpTypeFilter && (r.rfpType ?? 'RFP') !== rfpTypeFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (txFilter) {
        const tx = (r.propertyRequirements?.transactionType ?? '').toLowerCase();
        if (!tx.includes(txFilter.toLowerCase())) return false;
      }
      if (queryFilter.trim()) {
        const q = queryFilter.trim().toLowerCase();
        const locs = (r.propertyRequirements?.preferredCommunities ?? []).join(' ');
        if (!`${r.title} ${r.summary} ${r.code} ${locs}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [rfps, rfpTypeFilter, categoryFilter, txFilter, queryFilter]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    if (!trackCode.trim()) return;
    try {
      const res = await trackPublicRfpProposal(trackCode.trim());
      if (!res) {
        setTracked(null);
        setTrackError('Proposal reference code not found. Try e.g. RFP-2026-4812.');
      } else {
        setTracked(res);
      }
    } catch {
      setTrackError('Unable to look up tracking code.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5 lg:col-span-7">
          <h2 className="text-base font-semibold text-[var(--pc-text)]">Filter Open RFPs &amp; Tenders</h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <input
              aria-label="Search RFPs by title or location"
              value={queryFilter}
              onChange={(e) => setQueryFilter(e.target.value)}
              placeholder="Location or keyword..."
              className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-xs sm:col-span-2"
            />
            <select
              aria-label="Filter by RFP Type"
              value={rfpTypeFilter}
              onChange={(e) => setRfpTypeFilter(e.target.value)}
              className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-2.5 text-xs"
            >
              <option value="">All Types (RFI/RFP/RFQ)</option>
              <option value="RFP">RFP Only</option>
              <option value="RFQ">RFQ Only</option>
              <option value="RFI">RFI Only</option>
            </select>
            <select
              aria-label="Filter by Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-2.5 text-xs"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--pc-text-secondary)]">
            <div className="flex flex-wrap gap-2">
              {['', 'Lease', 'Sale', 'Services'].map((tx) => (
                <button
                  key={tx || 'all'}
                  type="button"
                  onClick={() => setTxFilter(tx)}
                  className={`rounded-full border px-3 py-1 font-medium ${
                    txFilter === tx
                      ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)] text-[var(--pc-primary)]'
                      : 'border-[var(--pc-border)] bg-[var(--pc-bg)] text-[var(--pc-text-secondary)]'
                  }`}
                >
                  {tx || 'All Transactions'}
                </button>
              ))}
            </div>
            <span>Showing {filteredRfps.length} of {rfps.length} open notices</span>
          </div>
        </div>

        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-[var(--pc-text)]">
            Proposal Status Lookup
          </h2>
          <form onSubmit={handleTrack} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              aria-label="Vendor tracking code"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Enter tracking code (e.g. RFP-2026-4812)"
              className="h-9 min-w-0 flex-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
            />
            <Button type="submit" variant="outline" leftIcon={<Search className="h-4 w-4" />}>
              Check Status
            </Button>
          </form>
          {trackError && <p className="mt-2 text-xs text-[var(--pc-danger)]">{trackError}</p>}
          {tracked && (
            <div className="mt-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{tracked.companyName}</strong>
                <span className="rounded-full bg-[var(--pc-primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--pc-primary)]">
                  Status: {tracked.status} · Rev {tracked.revisionNumber}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                {tracked.rfpTitle} · Submitted {tracked.submittedAt.slice(0, 10)}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6">
        {filteredRfps.map((rfp) => (
          <article
            key={rfp.id}
            className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-[var(--pc-primary)]">{rfp.code}</span>
                <span className="rounded bg-[var(--pc-surface-muted)] px-2 py-0.5 font-medium text-[var(--pc-text)]">
                  {rfp.rfpType ?? 'RFP'} · {CATEGORY_LABELS[rfp.category] ?? rfp.category}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[var(--pc-text-secondary)]">
                <Calendar className="h-3.5 w-3.5" /> Deadline: {rfp.submissionDeadline.slice(0, 10)}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--pc-text)]">{rfp.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
              {rfp.summary}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--pc-text-secondary)]">
              {rfp.budgetCapMinor ? (
                <span>
                  Target Cap:{' '}
                  <strong className="text-[var(--pc-text)]">
                    {formatMoney(rfp.budgetCapMinor, rfp.currency, { style: 'compact' })}
                  </strong>
                </span>
              ) : null}
              {rfp.propertyRequirements?.preferredCommunities?.length ? (
                <span>
                  Locations:{' '}
                  <strong className="text-[var(--pc-text)]">
                    {rfp.propertyRequirements.preferredCommunities.join(', ')}
                  </strong>
                </span>
              ) : null}
              <span>{rfp.scopeItems.length} Project Scope Streams</span>
              <span>{rfp.evaluationCriteria.length} Weighted Scoring Criteria</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pc-border)] pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--pc-success)]">
                <ShieldCheck className="h-4 w-4" /> Standardized Governance &amp; Audit Tracking
              </span>
              <Link
                href={`/rfp/${rfp.slug}`}
                className="inline-flex h-9 items-center justify-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-[14px] font-medium text-[var(--pc-primary-fg)] transition-colors hover:bg-[var(--pc-primary-hover)]"
              >
                Inspect Scope &amp; Submit Proposal
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function RfpDetailSubmitClient({ rfp }: { rfp: RfpDto }) {
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+971 ');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [companyProfile, setCompanyProfile] = useState('');
  const [executiveSummary, setExecutiveSummary] = useState('');
  const [implBudgetMajor, setImplBudgetMajor] = useState('650000');
  const [recurringMajor, setRecurringMajor] = useState('85000');
  const [weeks, setWeeks] = useState('14');
  const [docUrl, setDocUrl] = useState('https://');
  const [options, setOptions] = useState<RfpProposalOptionDto[]>([]);
  const [receipt, setReceipt] = useState<RfpProposalDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Public Q&A state
  const [questions, setQuestions] = useState<RfpQuestionDto[]>(rfp.publicQuestions ?? []);
  const [qName, setQName] = useState('');
  const [qEmail, setQEmail] = useState('');
  const [qCompany, setQCompany] = useState('');
  const [qText, setQText] = useState('');
  const [qSent, setQSent] = useState(false);
  const [qErr, setQErr] = useState<string | null>(null);

  const deadlinePassed = new Date(rfp.submissionDeadline).getTime() < Date.now();
  const isRealEstateSupply = rfp.category !== 'platform_technology';

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQErr(null);
    try {
      const created = await askPublicRfpQuestion(rfp.slug, {
        askedByName: qName,
        askedByEmail: qEmail,
        askedByCompany: qCompany || undefined,
        question: qText,
      });
      setQSent(true);
      setQText('');
      if (created.answer) {
        setQuestions((prev) => [created, ...prev]);
      }
    } catch (err) {
      setQErr(err instanceof Error ? err.message : 'Unable to submit clarification question.');
    }
  };

  const handleSubmit = async (asDraft: boolean) => {
    setError(null);
    if (!companyName.trim() || !contactName.trim() || !email.trim() || !executiveSummary.trim()) {
      setError('Please complete all required organization, contact, and executive summary fields.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitPublicRfpProposal(rfp.slug, {
        companyName,
        contactName,
        email,
        phone,
        websiteUrl: websiteUrl || undefined,
        licenseNumber: licenseNumber || undefined,
        experienceYears: Number(experienceYears) || 0,
        companyProfile,
        executiveSummary,
        implementationBudgetMinor: Math.round((Number(implBudgetMajor) || 500000) * 100),
        recurringCostMinor: Math.round((Number(recurringMajor) || 60000) * 100),
        deliveryTimelineWeeks: Number(weeks) || 12,
        capabilities: [isRealEstateSupply ? 'RERA Licensed Brokerage' : 'PropTech Delivery', 'Direct SLA'],
        documentUrls: docUrl.startsWith('http') && docUrl.length > 10 ? [docUrl] : [],
        proposedOptions: options,
        asDraft,
      });
      setReceipt(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-8 lg:col-span-7">
        <div
          className="prose prose-sm max-w-none rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 text-[var(--pc-text)]"
          dangerouslySetInnerHTML={{ __html: rfp.descriptionHtml }}
        />

        {Object.keys(rfp.propertyRequirements || {}).length > 0 && (
          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--pc-text)]">
              Property &amp; Commercial Specification Summary
            </h2>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              {rfp.propertyRequirements.transactionType && (
                <div>
                  <span className="text-[var(--pc-text-secondary)]">Transaction Type: </span>
                  <strong>{rfp.propertyRequirements.transactionType}</strong>
                </div>
              )}
              {rfp.propertyRequirements.preferredCommunities?.length ? (
                <div>
                  <span className="text-[var(--pc-text-secondary)]">Target Locations: </span>
                  <strong>{rfp.propertyRequirements.preferredCommunities.join(', ')}</strong>
                </div>
              ) : null}
              {(rfp.propertyRequirements.minAreaSqFt || rfp.propertyRequirements.maxAreaSqFt) && (
                <div>
                  <span className="text-[var(--pc-text-secondary)]">Area Band: </span>
                  <strong>
                    {rfp.propertyRequirements.minAreaSqFt ?? '—'}–{rfp.propertyRequirements.maxAreaSqFt ?? '—'} sq.ft
                  </strong>
                </div>
              )}
              {rfp.commercialRequirements?.pricingFormat && (
                <div>
                  <span className="text-[var(--pc-text-secondary)]">Pricing Format: </span>
                  <strong>{rfp.commercialRequirements.pricingFormat}</strong>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)]">
            Project Scope &amp; Deliverables
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-[var(--pc-text-secondary)]">
            {rfp.scopeItems.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pc-primary)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h3 className="text-xl font-semibold tracking-tight text-[var(--pc-text)]">Eligibility Criteria</h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--pc-text-secondary)]">
              {rfp.eligibilityCriteria.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h3 className="text-xl font-semibold tracking-tight text-[var(--pc-text)]">Evaluation Rubric</h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--pc-text-secondary)]">
              {rfp.evaluationCriteria.map((c) => (
                <li key={c.key} className="flex justify-between gap-2">
                  <span>{c.label}</span>
                  <strong className="tabular-nums text-[var(--pc-text)]">{c.weight}%</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[var(--pc-primary)]" />
            <h2 className="text-xl font-semibold tracking-tight text-[var(--pc-text)]">
              Clarification Q&amp;A ({questions.length})
            </h2>
          </div>

          {questions.length > 0 && (
            <div className="mt-4 space-y-3">
              {questions.map((q) => (
                <div key={q.id} className="rounded border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3 text-xs">
                  <p className="font-semibold text-[var(--pc-text)]">Q: {q.question}</p>
                  {q.answer && (
                    <p className="mt-1.5 text-[var(--pc-text-secondary)]">
                      <strong>Official Response:</strong> {q.answer}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAskQuestion} className="mt-5 space-y-3 border-t border-[var(--pc-border)] pt-4">
            <p className="text-xs font-semibold text-[var(--pc-text)]">Ask a Clarification Question</p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <input
                required
                aria-label="Your Name"
                placeholder="Your Name *"
                value={qName}
                onChange={(e) => setQName(e.target.value)}
                className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-xs"
              />
              <input
                required
                type="email"
                aria-label="Your Email"
                placeholder="Work Email *"
                value={qEmail}
                onChange={(e) => setQEmail(e.target.value)}
                className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-xs"
              />
              <input
                aria-label="Organization"
                placeholder="Company / Brokerage"
                value={qCompany}
                onChange={(e) => setQCompany(e.target.value)}
                className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-xs"
              />
            </div>
            <textarea
              required
              rows={2}
              aria-label="Clarification Question"
              placeholder="Ask about lease deposit, fit-out period, or technical compliance..."
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 py-2 text-xs"
            />
            {qErr && <p className="text-xs text-[var(--pc-danger)]">{qErr}</p>}
            {qSent && (
              <p className="text-xs text-[var(--pc-success)]">
                Question submitted to the RFP Procurement Desk for official clarification.
              </p>
            )}
            <Button type="submit" size="sm" variant="outline">
              Submit Question
            </Button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-5">
        <aside className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--pc-text)]">
            Submit Vendor Proposal / EOI
          </h2>
          <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
            Proposals enter the Admin evaluation queue directly with a verifiable tracking reference.
          </p>

          {deadlinePassed ? (
            <div className="mt-5 rounded border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-4 text-xs text-[var(--pc-text-secondary)]">
              The submission deadline ({rfp.submissionDeadline.slice(0, 10)}) has passed. Submissions are now locked.
            </div>
          ) : receipt ? (
            <div className="mt-5 rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-4 text-sm text-[var(--pc-success-soft-fg)]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {receipt.status === 'draft' ? 'Proposal Draft Saved' : 'Proposal Recorded in Evaluation Queue'}
                  </p>
                  <p className="mt-1 font-mono text-xs">Tracking Code: {receipt.trackingCode}</p>
                  <p className="mt-1 text-xs">
                    Save this reference code to track vendor evaluation updates on /rfp.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmit(false);
              }}
              className="mt-5 space-y-3"
            >
              <div>
                <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                  Company Name *
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Lead Contact *
                  </label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Phone *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    RERA ORN / Trade License
                  </label>
                  <input
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="ORN-29411"
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Company Website
                  </label>
                  <input
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Years Experience
                  </label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                  Company Profile &amp; UAE Credentials *
                </label>
                <textarea
                  required
                  rows={2}
                  value={companyProfile}
                  onChange={(e) => setCompanyProfile(e.target.value)}
                  className="mt-1 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                  Proposal Summary &amp; Approach *
                </label>
                <textarea
                  required
                  rows={3}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  className="mt-1 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Proposed Property Options ({options.length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => [
                        ...prev,
                        {
                          id: `pub_opt_${Date.now()}`,
                          title: '',
                          location: '',
                          areaSqFt: 5000,
                          availabilityDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                          proposedPriceMinor: 0,
                          proposedRentMinor: 120000000,
                          depositTerms: '5% deposit',
                          commissionPct: 5,
                          leaseOrHandoverTerms: '3-year lease',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--pc-primary)] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Property Option
                  </button>
                </div>
                {options.map((opt, idx) => (
                  <div key={opt.id} className="mt-2 grid grid-cols-12 gap-1.5 text-xs">
                    <input
                      placeholder="Building / Property"
                      value={opt.title}
                      onChange={(e) =>
                        setOptions((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                      }
                      className="col-span-5 h-8 rounded border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-2"
                    />
                    <input
                      placeholder="Location"
                      value={opt.location}
                      onChange={(e) =>
                        setOptions((prev) => prev.map((x, i) => (i === idx ? { ...x, location: e.target.value } : x)))
                      }
                      className="col-span-4 h-8 rounded border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-2"
                    />
                    <input
                      type="number"
                      placeholder="sq.ft"
                      value={opt.areaSqFt}
                      onChange={(e) =>
                        setOptions((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, areaSqFt: Number(e.target.value) || 0 } : x)),
                        )
                      }
                      className="col-span-2 h-8 rounded border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-2"
                    />
                    <button
                      type="button"
                      aria-label="Remove property option"
                      onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 flex items-center justify-center text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Total Bid ({rfp.currency})
                  </label>
                  <input
                    type="number"
                    value={implBudgetMajor}
                    onChange={(e) => setImplBudgetMajor(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Recurring ({rfp.currency})
                  </label>
                  <input
                    type="number"
                    value={recurringMajor}
                    onChange={(e) => setRecurringMajor(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                    Timeline (Weeks)
                  </label>
                  <input
                    type="number"
                    value={weeks}
                    onChange={(e) => setWeeks(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
                  Proposal Deck / PDF Document URL
                </label>
                <input
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
                />
              </div>
              {error && <p className="text-xs text-[var(--pc-danger)]">{error}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={submitting}
                  onClick={() => void handleSubmit(true)}
                >
                  Save Draft
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  {submitting ? 'Submitting...' : 'Submit Official Proposal'}
                </Button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
