import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { PropertyCard } from '@/components/PropertyCard';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Enquiry Confirmed | Apex Horizon Residences',
  description: 'Thank you for reaching out. Your advisor has received your RERA dossier request.',
};

export default async function EnquiryThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; advisor?: string }>;
}) {
  const sp = await searchParams;
  const bundle = await getPublicPortalBundle();
  const related = bundle.listings.slice(0, 3);

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Enquiry Confirmed' }]}>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-surface)] p-8">
          <div className="flex items-start gap-3 text-[var(--pc-success)]">
            <CheckCircle2 className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
                Private Advisory Request Logged
              </h1>
              <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
                Reference <span className="font-mono font-semibold text-[var(--pc-text)]">{sp.ref ?? 'INQ-ACTIVE'}</span> has been routed to{' '}
                <strong className="text-[var(--pc-text)]">{sp.advisor ?? 'Priya Nair'}</strong> with a 15-minute SLA timer.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--pc-border)] pt-5 text-sm">
            <Link
              href="/buy"
              className="rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 font-medium text-[var(--pc-primary-fg)]"
            >
              Continue Exploring Residences
            </Link>
            <Link
              href="/account/enquiries"
              className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-4 py-2 font-medium text-[var(--pc-text)]"
            >
              View in My Enquiries
            </Link>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">Related Mandates</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
