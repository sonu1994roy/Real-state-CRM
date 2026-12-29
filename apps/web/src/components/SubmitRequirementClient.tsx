'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PropertyRequirementDto } from '@propcrm/types';
import { Button } from '@propcrm/ui';
import { CheckCircle2, Send } from 'lucide-react';
import { submitPropertyRequirement } from '@/lib/publicApi';

export function SubmitRequirementClient({
  defaultCategory = 'Office',
}: {
  defaultCategory?: string;
}) {
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+971 ');
  const [customerType, setCustomerType] =
    useState<PropertyRequirementDto['customerType']>('corporate');
  const [requirementType, setRequirementType] = useState('Corporate Office Leasing RFP');
  const [propertyType, setPropertyType] = useState(
    defaultCategory.includes('warehouse') ? 'Warehouse' : 'Office',
  );
  const [transactionType, setTransactionType] = useState('Lease');
  const [preferredLocation, setPreferredLocation] = useState('DIFC / Business Bay, Dubai');
  const [areaSqFt, setAreaSqFt] = useState('8500');
  const [budgetMajor, setBudgetMajor] = useState('1600000');
  const [currency, setCurrency] = useState('AED');
  const [details, setDetails] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PropertyRequirementDto | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentAccepted) {
      setError('Please accept consent so our commercial advisory desk can process your request.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitPropertyRequirement({
        customerName,
        companyName: companyName || undefined,
        email,
        phone,
        customerType,
        requirementType,
        propertyType,
        transactionType,
        preferredLocation,
        areaSqFt: Number(areaSqFt) || undefined,
        budgetMinor: budgetMajor ? Math.round(Number(budgetMajor) * 100) : undefined,
        currency,
        details,
        consentAccepted,
      });
      setReceipt(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit requirement.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="rounded-[6px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-[var(--pc-success-soft-fg)]">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Property Requirement Registered</h2>
            <p className="font-mono text-sm font-semibold">
              Reference Number: {receipt.referenceCode}
            </p>
            <p className="text-sm">
              Your brief has been assigned in PropCRM ({receipt.preferredLocation} · {receipt.propertyType}) and queued for advisor qualification or formal RFP publication.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/rfp"
                className="inline-flex h-9 items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-sm font-medium text-[var(--pc-primary-fg)]"
              >
                Browse Open RFPs
              </Link>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="inline-flex h-9 items-center rounded-[var(--pc-radius-input)] border border-current px-4 text-sm font-medium"
              >
                Submit Another Requirement
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Full Name *
          </label>
          <input
            required
            aria-label="Full Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Company / Family Office
          </label>
          <input
            aria-label="Company Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Work Email *
          </label>
          <input
            required
            type="email"
            aria-label="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Phone / WhatsApp *
          </label>
          <input
            required
            aria-label="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Client Profile
          </label>
          <select
            aria-label="Client Profile"
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value as PropertyRequirementDto['customerType'])}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          >
            <option value="corporate">Corporate Tenant</option>
            <option value="investor">Institutional / Private Investor</option>
            <option value="developer">Developer</option>
            <option value="owner">Landlord / Owner</option>
            <option value="individual">Private Buyer / Family</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Property Category
          </label>
          <select
            aria-label="Property Category"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          >
            <option value="Office">Commercial Office</option>
            <option value="Warehouse">Warehouse / Industrial</option>
            <option value="Retail">Retail / Showroom</option>
            <option value="Residential">Residential Portfolio</option>
            <option value="Land">Development Land / Plot</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Transaction Intent
          </label>
          <select
            aria-label="Transaction Intent"
            value={transactionType}
            onChange={(e) => setTransactionType(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          >
            <option value="Lease">Commercial Lease / Rent</option>
            <option value="Sale">Direct Purchase</option>
            <option value="Investment">Yield / JV Investment</option>
            <option value="Property Management">Portfolio Management Tender</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Requirement Title / Brief Type *
          </label>
          <input
            required
            aria-label="Requirement Title"
            value={requirementType}
            onChange={(e) => setRequirementType(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Target Area (sq.ft)
          </label>
          <input
            type="number"
            aria-label="Target Area"
            value={areaSqFt}
            onChange={(e) => setAreaSqFt(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
            Currency &amp; Budget Cap
          </label>
          <div className="mt-1 flex gap-1.5">
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-9 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-2 text-xs"
            >
              <option value="AED">AED</option>
              <option value="INR">INR</option>
              <option value="USD">USD</option>
            </select>
            <input
              type="number"
              aria-label="Budget Cap"
              value={budgetMajor}
              onChange={(e) => setBudgetMajor(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
          Preferred Communities / Free Zones *
        </label>
        <input
          required
          aria-label="Preferred Locations"
          value={preferredLocation}
          onChange={(e) => setPreferredLocation(e.target.value)}
          className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 text-sm"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[var(--pc-text-secondary)]">
          Specifications, Fit-Out &amp; Handover Requirements *
        </label>
        <textarea
          required
          rows={4}
          aria-label="Specifications"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Outline headcount, parking bays, power/eaves specs, payment schedule, or expected move-in date..."
          className="mt-1 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] px-3 py-2 text-sm"
        />
      </div>

      <label className="flex items-start gap-2 text-xs text-[var(--pc-text-secondary)]">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5"
        />
        I authorise The Castle &amp; Nest Properties LLC to register this requirement in PropCRM and match qualified inventory or broker proposals.
      </label>

      {error && <p className="text-xs font-medium text-[var(--pc-danger)]">{error}</p>}

      <Button type="submit" size="lg" disabled={submitting} leftIcon={<Send className="h-4 w-4" />}>
        {submitting ? 'Submitting Requirement...' : 'Submit Property Requirement'}
      </Button>
    </form>
  );
}
