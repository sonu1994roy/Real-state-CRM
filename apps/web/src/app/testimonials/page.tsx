import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { Star } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Client Testimonials & Handover Stories | Apex Horizon Residences',
  description: 'Verified buyer, landlord, and NRI investor experiences across Mumbai, Bengaluru, and Delhi NCR.',
};

export default async function TestimonialsPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Client Stories' }]}>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Verified Homeowner &amp; Investor Stories
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Authentic handover and mandate feedback linked to completed bookings and leases.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-3">
          {bundle.testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
            >
              <div>
                <div className="flex items-center gap-1 text-[var(--pc-primary)]">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                  <span className="ml-2 font-mono text-xs text-[var(--pc-text-muted)]">
                    {t.rating}.0 / 5
                  </span>
                </div>
                <p className="mt-4 font-semibold tracking-tight text-xl leading-snug text-[var(--pc-text)]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <footer className="mt-6 border-t border-[var(--pc-border)] pt-4 text-xs">
                <p className="font-semibold text-[var(--pc-text)]">{t.clientName}</p>
                <p className="text-[var(--pc-text-secondary)]">
                  {t.clientRole} • {t.city}
                </p>
                <Link
                  href={`/projects/${t.projectSlug}`}
                  className="mt-1 inline-block text-[var(--pc-primary)] hover:underline"
                >
                  {t.projectTitle}
                </Link>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
