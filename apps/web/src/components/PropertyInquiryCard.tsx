'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  publicEnquiryFormSchema,
  type PublicEnquiryFormValues,
} from '@propcrm/api-client';
import type { PublicEnquiryReceiptDto, PublicListingDto } from '@propcrm/types';
import { Button, formatMoney } from '@propcrm/ui';
import { submitPublicPropertyEnquiry } from '@/lib/publicApi';
import { Calendar, CheckCircle2, FileDown, MessageCircle, ShieldCheck } from 'lucide-react';

export interface PropertyInquiryCardProps {
  listing?: PublicListingDto;
  projectSlug?: string;
  projectTitle?: string;
  startingPriceMinor?: number;
  currency?: string;
  advisorName?: string;
  advisorRole?: string;
  advisorReraId?: string;
  formKind?: 'enquiry' | 'site_visit' | 'brochure' | 'nri';
  headingOverride?: string;
}

export function PropertyInquiryCard({
  listing,
  projectSlug,
  projectTitle,
  startingPriceMinor,
  currency,
  advisorName,
  advisorRole,
  advisorReraId,
  formKind = 'enquiry',
  headingOverride,
}: PropertyInquiryCardProps) {
  const router = useRouter();
  const [receipt, setReceipt] = useState<PublicEnquiryReceiptDto | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const displayTitle = listing?.title ?? projectTitle ?? 'Castle & Nest Portfolio';
  const displayPrice = listing?.priceMinor ?? startingPriceMinor;
  const displayCurrency = listing?.currency ?? currency ?? 'AED';
  const isPerMonth = listing?.isPerMonth ?? false;
  const isClosed = listing?.status === 'sold' || listing?.status === 'rented';
  const finalAdvisor = listing?.advisor.name ?? advisorName ?? 'Priya Nair';
  const finalRole = listing?.advisor.role ?? advisorRole ?? 'Private Client Advisor';
  const finalRera = listing?.advisor.reraId ?? advisorReraId;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PublicEnquiryFormValues>({
    resolver: zodResolver(publicEnquiryFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      preferredDate: '2026-12-20',
      preferredSlot: '11:00 AM IST',
      message: '',
      consentAccepted: true,
    },
  });

  const onSubmit = async (values: PublicEnquiryFormValues) => {
    setSubmitError(null);
    try {
      const res = await submitPublicPropertyEnquiry({
        propertyId: listing?.id,
        propertyTitle: displayTitle,
        projectSlug: projectSlug ?? listing?.projectSlug,
        formKind,
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        preferredDate: values.preferredDate || undefined,
        preferredSlot: values.preferredSlot || undefined,
        message: values.message || undefined,
        consentAccepted: values.consentAccepted,
      });
      setReceipt(res);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit enquiry');
    }
  };

  return (
    <aside
      aria-label="Private Viewing & Advisor Inquiry"
      className="sticky top-24 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      <div className="border-b border-[var(--pc-border)] pb-4">
        {displayPrice ? (
          <>
            <p className="text-xs font-medium text-[var(--pc-text-secondary)]">
              {isPerMonth
                ? 'Monthly Lease Rate'
                : listing
                  ? 'Published Guide Price'
                  : 'Starting Configuration Price'}
            </p>
            <p className="mt-1 tabular-nums text-3xl font-semibold tracking-tight text-[var(--pc-text)]">
              {formatMoney(displayPrice, displayCurrency, {
                style: isPerMonth ? 'full' : 'compact',
                perMonth: isPerMonth,
              })}
            </p>
          </>
        ) : null}

        <p className="mt-1 text-xs text-[var(--pc-text-muted)]">
          Advisor: <strong className="text-[var(--pc-text)]">{finalAdvisor}</strong> • {finalRole}
        </p>
        {finalRera ? (
          <p className="mt-0.5 font-mono text-[11px] text-[var(--pc-text-muted)]">
            Agent RERA: {finalRera}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {listing?.advisor.slug ? (
            <Link
              href={`/agents/${listing.advisor.slug}`}
              className="inline-block text-xs font-medium text-[var(--pc-primary)] hover:underline"
            >
              View Advisor Profile
            </Link>
          ) : null}
          <a
            href={`https://wa.me/971504829100?text=${encodeURIComponent(`Hello ${finalAdvisor}, I would like details on ${displayTitle}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)] hover:text-[var(--pc-primary)]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[var(--pc-primary)]" aria-hidden="true" />
            WhatsApp Advisor
          </a>
        </div>
      </div>

      {receipt ? (
        <div
          role="status"
          className="mt-5 rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-4 text-sm text-[var(--pc-success-soft-fg)]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Tour Request Confirmed</p>
              <p className="mt-1 text-xs leading-relaxed">{receipt.message}</p>
              <p className="mt-2 font-mono text-xs font-semibold">
                Ref: {receipt.referenceId} • {receipt.assignedAdvisorName}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Button
              size="sm"
              onClick={() =>
                router.push(
                  `/enquiry/thank-you?ref=${encodeURIComponent(receipt.referenceId)}&advisor=${encodeURIComponent(receipt.assignedAdvisorName)}&property=${encodeURIComponent(displayTitle)}`,
                )
              }
            >
              View Next Steps
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setReceipt(null)}>
              Submit Another Request
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <h2 className="font-semibold tracking-tight text-xl text-[var(--pc-text)]">
            {headingOverride ??
              (isClosed ? 'Register Priority Waitlist' : 'Request Private Viewing')}
          </h2>

          {submitError ? (
            <p role="alert" className="text-xs font-medium text-[var(--pc-danger)]">
              {submitError}
            </p>
          ) : null}

          <div>
            <label
              htmlFor="inq-name"
              className="block text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              Full Name
            </label>
            <input
              id="inq-name"
              type="text"
              placeholder="e.g. Nandini Kulkarni"
              {...register('name')}
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="inq-phone"
              className="block text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              Mobile / WhatsApp Number
            </label>
            <input
              id="inq-phone"
              type="tel"
              placeholder="+91 98201 44510"
              {...register('phone')}
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
            />
            {errors.phone ? (
              <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inq-email"
                className="block text-xs font-medium text-[var(--pc-text-secondary)]"
              >
                Email (Optional)
              </label>
              <input
                id="inq-email"
                type="email"
                placeholder="name@domain.in"
                {...register('email')}
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.email.message}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="inq-date"
                className="block text-xs font-medium text-[var(--pc-text-secondary)]"
              >
                Preferred Visit Date
              </label>
              <input
                id="inq-date"
                type="date"
                {...register('preferredDate')}
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="inq-message"
              className="block text-xs font-medium text-[var(--pc-text-secondary)]"
            >
              Requirements or Questions
            </label>
            <textarea
              id="inq-message"
              rows={2}
              placeholder="Share preferred tour window, floor preference, or cost sheet request"
              {...register('message')}
              className="mt-1 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 py-2 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pc-primary)]/20"
            />
          </div>

          <div>
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
              <input
                type="checkbox"
                {...register('consentAccepted')}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--pc-primary)]"
              />
              <span>
                I consent to receive property brochures and tour coordination updates under the
                DPDP Privacy Charter.
              </span>
            </label>
            {errors.consentAccepted ? (
              <p className="mt-1 text-xs text-[var(--pc-danger)]">
                {errors.consentAccepted.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
          >
            {isSubmitting
              ? 'Routing Enquiry...'
              : isClosed
                ? 'Join Comparable Waitlist'
                : 'Schedule Private Viewing'}
          </Button>

          {(listing?.projectSlug || projectSlug) ? (
            <Link
              href={`/brochure/${listing?.projectSlug ?? projectSlug}`}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Floor Plans &amp; Brochure</span>
            </Link>
          ) : null}

          <p className="flex items-center gap-1.5 text-[11px] text-[var(--pc-text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Direct advisor desk routing • Zero third-party telemarketing</span>
          </p>
        </form>
      )}
    </aside>
  );
}
