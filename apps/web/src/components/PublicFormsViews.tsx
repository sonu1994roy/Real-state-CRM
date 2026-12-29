'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  publicBrokerApplicationSchema,
  publicEnquiryFormSchema,
  publicPostPropertySchema,
  type PublicBrokerApplicationValues,
  type PublicEnquiryFormValues,
  type PublicPostPropertyValues,
} from '@propcrm/api-client';
import type {
  PublicEnquiryReceiptDto,
  PublicPortalBundleDto,
  PublicProjectDto,
} from '@propcrm/types';
import { Button } from '@propcrm/ui';
import { publicApiClient } from '@/lib/publicApi';
import { CheckCircle2, FileDown, ShieldCheck } from 'lucide-react';

export function PostPropertyFormView({ bundle }: { bundle: PublicPortalBundleDto }) {
  const [result, setResult] = useState<{
    submissionId?: string;
    trackingCode?: string;
    listingId: string;
    referenceId: string;
    message: string;
  } | null>(null);
  const [otpSentInfo, setOtpSentInfo] = useState<{ maskedPhone: string; demoOtpHint: string } | null>(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<string[]>(['/images/prop-facade-tower.png']);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PublicPostPropertyValues>({
    resolver: zodResolver(publicPostPropertySchema),
    defaultValues: {
      submitterRole: 'Owner',
      variant: 'resale',
      transaction: 'Buy',
      purpose: 'sell',
      propertyCategory: 'residential',
      title: '',
      address: '',
      city: bundle.cities[0]?.name ?? 'Mumbai',
      locality: '',
      pincode: '',
      areaSqFt: 1850,
      priceMajor: 25000000,
      securityDepositMajor: 0,
      bedrooms: 3,
      bathrooms: 3,
      furnishing: 'Semi-Furnished',
      powerBackupKva: 50,
      lockInMonths: 24,
      plotFsi: '2.0 Residential',
      facing: 'East',
      description: '',
      ownerName: '',
      phone: '',
      ownerEmail: '',
      otpCode: '',
      reraOrMandateRef: '',
      consentAccepted: true,
    },
  });

  const currentPurpose = watch('purpose') ?? 'sell';
  const currentCategory = watch('propertyCategory') ?? 'residential';
  const currentPhone = watch('phone');
  const currentOtp = watch('otpCode');

  const onSubmit = async (values: PublicPostPropertyValues) => {
    setOtpError(null);
    try {
      const res = await publicApiClient.submitPostProperty({
        ...values,
        images: selectedImages,
      });
      setResult(res);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Submission verification failed');
    }
  };

  if (result) {
    return (
      <div
        role="status"
        className="space-y-4 rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-sm text-[var(--pc-success-soft-fg)]"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-semibold tracking-tight text-2xl">Listing Submitted for Verification</h2>
            <p className="mt-1">{result.message}</p>
            <p className="mt-2 font-mono text-xs font-semibold">
              Tracking Code: {result.trackingCode ?? result.referenceId} • Queue ID: {result.submissionId ?? result.listingId}
            </p>
            <p className="mt-1 text-xs opacity-90">
              Note: Owner submissions remain non-public until Admin verifies ownership and approves publication.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/track-submission?code=${encodeURIComponent(result.trackingCode ?? result.referenceId)}`}
                className="inline-flex h-8 items-center rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-3.5 text-xs font-medium text-[var(--pc-primary-fg)]"
              >
                Track Review Status
              </Link>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setResult(null);
                  setOtpSentInfo(null);
                  setOtpVerified(false);
                  reset();
                }}
              >
                Submit Another Property
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-6 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      {/* Journey A Intent Switcher: Sell Property vs Rent/Lease Property */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            What would you like to do?
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-1">
            {(
              [
                { p: 'sell', label: 'Sell Property', tx: 'Buy' },
                { p: 'rent', label: 'Rent Out', tx: 'Rent' },
                { p: 'lease', label: 'Commercial Lease', tx: 'Rent' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.p}
                type="button"
                aria-pressed={currentPurpose === opt.p}
                onClick={() => {
                  setValue('purpose', opt.p);
                  setValue('transaction', opt.tx);
                  if (opt.p === 'lease') {
                    setValue('propertyCategory', 'commercial');
                    setValue('variant', 'commercial');
                  } else if (opt.p === 'rent') {
                    setValue('variant', 'rental');
                  } else if (currentCategory === 'residential') {
                    setValue('variant', 'resale');
                  }
                }}
                className={`h-8 rounded-[3px] text-xs font-medium transition-colors ${
                  currentPurpose === opt.p
                    ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                    : 'text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Property Category (Conditional Fields)
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-1">
            {(
              [
                { cat: 'residential', label: 'Residential', v: currentPurpose === 'sell' ? 'resale' : 'rental' },
                { cat: 'commercial', label: 'Commercial', v: 'commercial' },
                { cat: 'land', label: 'Plot / Land', v: 'land' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.cat}
                type="button"
                aria-pressed={currentCategory === opt.cat}
                onClick={() => {
                  setValue('propertyCategory', opt.cat);
                  setValue('variant', opt.v);
                }}
                className={`h-8 rounded-[3px] text-xs font-medium transition-colors ${
                  currentCategory === opt.cat
                    ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                    : 'text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="pp-role" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Submitting As
          </label>
          <select
            id="pp-role"
            {...register('submitterRole')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            <option value="Owner">Direct Property Owner</option>
            <option value="Broker">Authorized Mandate Broker</option>
          </select>
        </div>

        <div>
          <label htmlFor="pp-variant" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Listing Sub-Type
          </label>
          <select
            id="pp-variant"
            {...register('variant')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            <option value="resale">Resale Residence</option>
            <option value="rental">Residential Lease</option>
            <option value="commercial">Commercial Space</option>
            <option value="land">Land / NA Plot</option>
            <option value="builder_unit">Developer Unit</option>
          </select>
        </div>

        <div>
          <label htmlFor="pp-tx" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Transaction
          </label>
          <select
            id="pp-tx"
            {...register('transaction')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            <option value="Buy">Sale / Buy</option>
            <option value="Rent">Rent / Lease</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="pp-title" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Property Title
          </label>
          <input
            id="pp-title"
            type="text"
            placeholder="e.g. Pali Hill Sea-View 3 BHK Residence"
            {...register('title')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
          />
          {errors.title ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.title.message}</p> : null}
        </div>

        <div>
          <label htmlFor="pp-city" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            City
          </label>
          <select
            id="pp-city"
            {...register('city')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            {bundle.cities.map((c) => (
              <option key={c.slug} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pp-loc" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Micro-Market / Locality
          </label>
          <input
            id="pp-loc"
            type="text"
            placeholder="e.g. Bandra West"
            {...register('locality')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
          />
          {errors.locality ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.locality.message}</p> : null}
        </div>

        <div>
          <label htmlFor="pp-address" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Street Address / Building (Kept Private Until Approved)
          </label>
          <input
            id="pp-address"
            type="text"
            placeholder="Tower / House no., street, landmark"
            {...register('address')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
          />
        </div>

        <div>
          <label htmlFor="pp-pin" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Postal / PIN Code
          </label>
          <input
            id="pp-pin"
            type="text"
            placeholder="e.g. 400050"
            {...register('pincode')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 font-mono text-sm"
          />
        </div>
      </div>

      {/* Pricing & Conditional Category Specs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="pp-area" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            {currentCategory === 'land' ? 'Plot Area (sq.ft.)' : 'Carpet Area (sq.ft.)'}
          </label>
          <input
            id="pp-area"
            type="number"
            {...register('areaSqFt')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
          />
          {errors.areaSqFt ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.areaSqFt.message}</p> : null}
        </div>

        <div>
          <label htmlFor="pp-price" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            {currentPurpose === 'sell' ? 'Expected Price (₹)' : 'Monthly Rent (₹)'}
          </label>
          <input
            id="pp-price"
            type="number"
            {...register('priceMajor')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
          />
          {errors.priceMajor ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.priceMajor.message}</p> : null}
        </div>

        {currentPurpose !== 'sell' ? (
          <div>
            <label htmlFor="pp-dep" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Security Deposit (₹)
            </label>
            <input
              id="pp-dep"
              type="number"
              {...register('securityDepositMajor')}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
            />
          </div>
        ) : null}

        {currentCategory === 'residential' ? (
          <>
            <div>
              <label htmlFor="pp-beds" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Bedrooms
              </label>
              <input
                id="pp-beds"
                type="number"
                {...register('bedrooms')}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pp-baths" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Bathrooms
              </label>
              <input
                id="pp-baths"
                type="number"
                {...register('bathrooms')}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pp-furn" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Furnishing
              </label>
              <select
                id="pp-furn"
                {...register('furnishing')}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
              >
                <option value="Fully Furnished">Fully Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished / Bare Shell</option>
              </select>
            </div>
          </>
        ) : currentCategory === 'commercial' ? (
          <>
            <div>
              <label htmlFor="pp-power" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Power Backup (kVA)
              </label>
              <input
                id="pp-power"
                type="number"
                {...register('powerBackupKva')}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pp-lockin" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Lock-in (Months)
              </label>
              <input
                id="pp-lockin"
                type="number"
                {...register('lockInMonths')}
                className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm tabular-nums"
              />
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="pp-fsi" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Permissible FSI / Zoning
            </label>
            <input
              id="pp-fsi"
              type="text"
              placeholder="e.g. 2.0 NA Residential"
              {...register('plotFsi')}
              className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
            />
          </div>
        )}
      </div>

      {/* Photos & Description */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Select Architectural Sample Photos / Media Attachment
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[
              { label: 'Tower Facade', url: '/images/prop-facade-tower.png' },
              { label: 'Living Gallery', url: '/images/prop-worli-villa.png' },
              { label: 'Interior Stone', url: '/images/prop-interior-stone.png' },
            ].map((img) => {
              const active = selectedImages.includes(img.url);
              return (
                <button
                  key={img.url}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setSelectedImages((prev) =>
                      prev.includes(img.url) ? prev.filter((x) => x !== img.url) : [...prev, img.url],
                    )
                  }
                  className={`rounded-[var(--pc-radius-input)] border px-3 py-1.5 text-xs font-medium ${
                    active
                      ? 'border-[var(--pc-primary)] bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]'
                      : 'border-[var(--pc-border)] bg-[var(--pc-bg)] text-[var(--pc-text-secondary)]'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {img.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label htmlFor="pp-desc" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Property Notes &amp; Highlights
          </label>
          <input
            id="pp-desc"
            type="text"
            placeholder="Corner plot, clear title, society NOC ready..."
            {...register('description')}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
          />
        </div>
      </div>

      {/* Owner Contact & OTP Verification */}
      <div className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="min-w-0">
            <label htmlFor="pp-owner" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Owner / Contact Name
            </label>
            <input
              id="pp-owner"
              type="text"
              {...register('ownerName')}
              className="mt-1.5 h-9 w-full min-w-0 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
            />
            {errors.ownerName ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.ownerName.message}</p> : null}
          </div>

          <div className="min-w-0">
            <label htmlFor="pp-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Phone / WhatsApp
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
              <input
                id="pp-phone"
                type="tel"
                placeholder="+91 98201 00000"
                {...register('phone')}
                className="h-9 min-w-0 flex-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (!currentPhone || currentPhone.trim().length < 8) {
                    setOtpError('Enter a valid phone number before requesting OTP.');
                    return;
                  }
                  setOtpError(null);
                  const res = await publicApiClient.sendOwnerSubmissionOtp(currentPhone);
                  setOtpSentInfo({ maskedPhone: res.maskedPhone, demoOtpHint: res.demoOtpHint });
                }}
              >
                {otpSentInfo ? 'Resend OTP' : 'Send OTP'}
              </Button>
            </div>
            {errors.phone ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p> : null}
          </div>

          <div className="min-w-0">
            <label htmlFor="pp-rera" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              RERA / Mandate Ref (Optional)
            </label>
            <input
              id="pp-rera"
              type="text"
              {...register('reraOrMandateRef')}
              className="mt-1.5 h-9 w-full min-w-0 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
            />
          </div>
        </div>

        {otpSentInfo ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--pc-border)] pt-3 text-xs">
            <label htmlFor="pp-otp" className="font-medium text-[var(--pc-text)]">
              Enter 6-Digit OTP sent to {otpSentInfo.maskedPhone} (Demo: {otpSentInfo.demoOtpHint}):
            </label>
            <input
              id="pp-otp"
              type="text"
              maxLength={6}
              placeholder="123456"
              {...register('otpCode')}
              className="h-8 w-28 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 font-mono text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                if ((currentOtp ?? '').trim() === '123456') {
                  setOtpVerified(true);
                  setOtpError(null);
                } else {
                  setOtpVerified(false);
                  setOtpError('OTP code did not match demo passcode 123456.');
                }
              }}
            >
              Verify OTP
            </Button>
            {otpVerified ? (
              <span className="font-semibold text-[var(--pc-success)]">✓ Mobile Verified</span>
            ) : null}
          </div>
        ) : null}

        {otpError ? (
          <p role="alert" className="text-xs font-medium text-[var(--pc-danger)]">
            {otpError}
          </p>
        ) : null}
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-xs text-[var(--pc-text-secondary)]">
          <input type="checkbox" {...register('consentAccepted')} className="mt-0.5 h-4 w-4 accent-[var(--pc-primary)]" />
          <span>I confirm legal authority to list this property and authorize field inspection before publication.</span>
        </label>
        {errors.consentAccepted ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.consentAccepted.message}</p> : null}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting for Review...' : 'Submit Property for Verification'}
      </Button>
    </form>
  );
}

export function BookSiteVisitView({ bundle }: { bundle: PublicPortalBundleDto }) {
  const [receipt, setReceipt] = useState<PublicEnquiryReceiptDto | null>(null);
  const [selectedProperty, setSelectedProperty] = useState(bundle.listings[0]?.title ?? '');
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
      city: 'Mumbai',
      message: '',
      consentAccepted: true,
    },
  });

  const onSubmit = async (values: PublicEnquiryFormValues) => {
    const res = await publicApiClient.submitPublicEnquiry({
      formKind: 'site_visit',
      propertyTitle: selectedProperty,
      ...values,
    });
    setReceipt(res);
  };

  if (receipt) {
    return (
      <div role="status" className="rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-sm text-[var(--pc-success-soft-fg)]">
        <p className="font-semibold">Site Visit Slot Reserved • {receipt.referenceId}</p>
        <p className="mt-1">{receipt.message}</p>
        <Link href={`/enquiry/thank-you?ref=${encodeURIComponent(receipt.referenceId)}&advisor=${encodeURIComponent(receipt.assignedAdvisorName)}`} className="mt-3 inline-block font-medium underline">
          View Confirmation Summary
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="sv-prop" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Project or Residence
          </label>
          <select
            id="sv-prop"
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
            className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm"
          >
            {bundle.projects.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name} ({p.city})
              </option>
            ))}
            {bundle.listings.map((l) => (
              <option key={l.id} value={l.title}>
                {l.title} ({l.city})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sv-name" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Visitor Full Name
          </label>
          <input id="sv-name" type="text" {...register('name')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.name ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.name.message}</p> : null}
        </div>

        <div>
          <label htmlFor="sv-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Mobile Number
          </label>
          <input id="sv-phone" type="tel" {...register('phone')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.phone ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p> : null}
        </div>

        <div>
          <label htmlFor="sv-date" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Visit Date
          </label>
          <input id="sv-date" type="date" {...register('preferredDate')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
        </div>

        <div>
          <label htmlFor="sv-slot" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Time Slot
          </label>
          <select id="sv-slot" {...register('preferredSlot')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm">
            <option value="10:30 AM IST">10:30 AM IST (Morning Daylight)</option>
            <option value="02:00 PM IST">02:00 PM IST</option>
            <option value="04:30 PM IST">04:30 PM IST (Sunset Lighting)</option>
            <option value="Virtual Video Tour">Virtual Video Tour (NRI / Overseas)</option>
          </select>
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-xs text-[var(--pc-text-secondary)]">
        <input type="checkbox" {...register('consentAccepted')} className="mt-0.5 h-4 w-4 accent-[var(--pc-primary)]" />
        <span>I consent to SMS / WhatsApp tour confirmations under the DPDP Privacy Notice.</span>
      </label>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Booking Visit...' : 'Confirm Private Tour Slot'}
      </Button>
    </form>
  );
}

export function PartnerWithUsFormView({ bundle }: { bundle: PublicPortalBundleDto }) {
  const [res, setRes] = useState<{ partnerId: string; referenceId: string; message: string } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PublicBrokerApplicationValues>({
    resolver: zodResolver(publicBrokerApplicationSchema),
    defaultValues: {
      companyName: '',
      contactName: '',
      phone: '',
      email: '',
      city: bundle.cities[0]?.name ?? 'Mumbai',
      reraAgentNumber: '',
      panOrGstin: '',
      consentAccepted: true,
    },
  });

  if (res) {
    return (
      <div role="status" className="rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-sm text-[var(--pc-success-soft-fg)]">
        <p className="font-semibold">Channel Partner Application Received • {res.referenceId}</p>
        <p className="mt-1">{res.message}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        const created = await publicApiClient.submitBrokerApplication(values);
        setRes(created);
      })}
      noValidate
      className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-firm" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Brokerage Firm Name
          </label>
          <input id="pw-firm" type="text" {...register('companyName')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.companyName ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.companyName.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pw-contact" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Authorized Signatory
          </label>
          <input id="pw-contact" type="text" {...register('contactName')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.contactName ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.contactName.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pw-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Phone Number
          </label>
          <input id="pw-phone" type="tel" {...register('phone')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.phone ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pw-email" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Official Email
          </label>
          <input id="pw-email" type="email" {...register('email')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.email ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.email.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pw-rera" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            RERA Agent Number
          </label>
          <input id="pw-rera" type="text" placeholder="e.g. A51900012345" {...register('reraAgentNumber')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm font-mono" />
          {errors.reraAgentNumber ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.reraAgentNumber.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pw-tax" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            PAN or GSTIN (for TDS &amp; Payouts)
          </label>
          <input id="pw-tax" type="text" {...register('panOrGstin')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm font-mono" />
          {errors.panOrGstin ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.panOrGstin.message}</p> : null}
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-xs text-[var(--pc-text-secondary)]">
        <input type="checkbox" {...register('consentAccepted')} className="mt-0.5 h-4 w-4 accent-[var(--pc-primary)]" />
        <span>I certify active RERA agent registration and agree to 90-day lead protection terms.</span>
      </label>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting KYC Application...' : 'Apply as Registered Channel Partner'}
      </Button>
    </form>
  );
}

export function GenericPublicFormView({
  formKind,
  submitLabel,
  cities,
  requestOptions,
}: {
  formKind: 'contact' | 'grievance' | 'nri';
  submitLabel: string;
  cities: string[];
  requestOptions?: string[];
}) {
  const [receipt, setReceipt] = useState<PublicEnquiryReceiptDto | null>(null);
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
      city: cities[0] ?? 'Mumbai',
      requestType: requestOptions?.[0],
      message: '',
      consentAccepted: true,
    },
  });

  if (receipt) {
    return (
      <div role="status" className="rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-sm text-[var(--pc-success-soft-fg)]">
        <p className="font-semibold">Submitted • {receipt.referenceId}</p>
        <p className="mt-1">{receipt.message}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(async (v) => {
        const res = await publicApiClient.submitPublicEnquiry({
          formKind,
          ...v,
        });
        setReceipt(res);
      })}
      noValidate
      className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`gf-name-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Full Name
          </label>
          <input id={`gf-name-${formKind}`} type="text" {...register('name')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.name ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.name.message}</p> : null}
        </div>
        <div>
          <label htmlFor={`gf-phone-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Phone / WhatsApp
          </label>
          <input id={`gf-phone-${formKind}`} type="tel" {...register('phone')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
          {errors.phone ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p> : null}
        </div>
        <div>
          <label htmlFor={`gf-email-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
            Email Address
          </label>
          <input id={`gf-email-${formKind}`} type="email" {...register('email')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
        </div>
        {requestOptions ? (
          <div>
            <label htmlFor={`gf-req-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Request Type
            </label>
            <select id={`gf-req-${formKind}`} {...register('requestType')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm">
              {requestOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label htmlFor={`gf-city-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Preferred Market
            </label>
            <select id={`gf-city-${formKind}`} {...register('city')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 text-sm">
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div>
        <label htmlFor={`gf-msg-${formKind}`} className="block text-xs font-medium text-[var(--pc-text-secondary)]">
          Details
        </label>
        <textarea id={`gf-msg-${formKind}`} rows={3} {...register('message')} className="mt-1.5 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2 text-sm" />
      </div>
      <label className="flex items-start gap-2.5 text-xs text-[var(--pc-text-secondary)]">
        <input type="checkbox" {...register('consentAccepted')} className="mt-0.5 h-4 w-4 accent-[var(--pc-primary)]" />
        <span>I confirm DPDP privacy consent to process this submission.</span>
      </label>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : submitLabel}
      </Button>
    </form>
  );
}

export function BrochureGateView({ project }: { project: PublicProjectDto }) {
  const [unlocked, setUnlocked] = useState<PublicEnquiryReceiptDto | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PublicEnquiryFormValues>({
    resolver: zodResolver(publicEnquiryFormSchema),
    defaultValues: { name: '', phone: '', email: '', consentAccepted: true },
  });

  return (
    <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
      {unlocked ? (
        <div role="status" className="space-y-4">
          <div className="flex items-start gap-3 rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-4 text-sm text-[var(--pc-success-soft-fg)]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Brochure Pack Unlocked • {unlocked.referenceId}</p>
              <p className="mt-1 text-xs">{unlocked.message}</p>
            </div>
          </div>

          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4">
            <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
              {project.name} — RERA &amp; Floor Plan Summary ({project.brochureCode})
            </h2>
            <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
              RERA {project.reraNumber} • {project.towersCount} Towers • {project.possessionDate}
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-[var(--pc-text)]">
              {project.floorPlans.map((fp) => (
                <li key={fp.title}>
                  {fp.title} ({fp.config})
                </li>
              ))}
            </ul>
            <a
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(
                `${project.name}\nRERA: ${project.reraNumber}\nPossession: ${project.possessionDate}\nFloor Plans:\n${project.floorPlans.map((f) => `- ${f.title}: ${f.config}`).join('\n')}`,
              )}`}
              download={`${project.slug}-brochure-summary.txt`}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 text-xs font-medium text-[var(--pc-primary-fg)]"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              <span>Save Brochure Summary</span>
            </a>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(async (v) => {
            const r = await publicApiClient.submitPublicEnquiry({
              formKind: 'brochure',
              projectSlug: project.slug,
              propertyTitle: project.name,
              ...v,
            });
            setUnlocked(r);
          })}
          noValidate
          className="space-y-4"
        >
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
            Access {project.name} Brochure &amp; Floor Plans
          </h2>
          <p className="text-xs text-[var(--pc-text-secondary)]">
            Verify contact details to receive stamped floor plans and official RERA cost sheets.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="br-name" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Full Name
              </label>
              <input id="br-name" type="text" {...register('name')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
              {errors.name ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.name.message}</p> : null}
            </div>
            <div>
              <label htmlFor="br-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Mobile Number
              </label>
              <input id="br-phone" type="tel" {...register('phone')} className="mt-1.5 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm" />
              {errors.phone ? <p className="mt-1 text-xs text-[var(--pc-danger)]">{errors.phone.message}</p> : null}
            </div>
          </div>
          <label className="flex items-start gap-2.5 text-xs text-[var(--pc-text-secondary)]">
            <input type="checkbox" {...register('consentAccepted')} className="mt-0.5 h-4 w-4 accent-[var(--pc-primary)]" />
            <span>I consent to receive the digital brochure pack under the DPDP Privacy Notice.</span>
          </label>
          <Button type="submit" disabled={isSubmitting} leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>
            {isSubmitting ? 'Preparing Pack...' : 'Unlock Brochure Download'}
          </Button>
        </form>
      )}
    </div>
  );
}
