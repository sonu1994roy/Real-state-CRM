import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { JsonLdScript, ShareButton } from '@/components/JsonLdScript';
import { PropertyInquiryCard } from '@/components/PropertyInquiryCard';
import { getPublicPortalBundle, getPublicProjectBySlug } from '@/lib/publicApi';
import { formatArea, formatINR } from '@propcrm/ui';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [bundle, project] = await Promise.all([
    getPublicPortalBundle(),
    getPublicProjectBySlug(slug),
  ]);

  if (!project) {
    notFound();
  }

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: 'Projects', href: '/projects' },
        { label: project.city, href: `/city/${project.citySlug}` },
        { label: project.name },
      ]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'Residence',
          name: project.name,
          description: project.description,
          address: {
            '@type': 'PostalAddress',
            addressLocality: project.locality,
            addressRegion: project.city,
            addressCountry: 'IN',
          },
        }}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-[var(--pc-primary-soft)] px-2.5 py-0.5 font-medium text-[var(--pc-primary-soft-fg)]">
              {project.launchStatus}
            </span>
            <span className="rounded-full bg-[var(--pc-surface-muted)] px-2.5 py-0.5 font-mono text-[var(--pc-text)]">
              RERA: {project.reraNumber}
            </span>
          </div>
          <ShareButton title={project.name} />
        </div>

        <header className="border-b border-[var(--pc-border)] pb-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[var(--pc-primary)]">
                {project.developer} • {project.towersCount} Towers • Possession {project.possessionDate}
              </p>
              <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
                {project.name}
              </h1>
              <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">
                {project.locality}, {project.city}
              </p>
            </div>
            <div className="md:text-right">
              <p className="tabular-nums text-3xl font-semibold text-[var(--pc-text)]">
                {formatINR(project.startingPriceMinor, { style: 'compact' })} –{' '}
                {formatINR(project.endingPriceMinor, { style: 'compact' })}
              </p>
              <p className="mt-1 tabular-nums text-xs text-[var(--pc-text-muted)]">
                {project.availableUnits} of {project.totalUnits} residences open for allocation
              </p>
            </div>
          </div>
        </header>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {project.galleryImages.map((img) => (
            <div key={img.caption} className="overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]">
              <img src={img.url} alt={img.alt} width={1200} height={800} className="aspect-[16/10] w-full object-cover" />
              <p className="px-3 py-2 text-xs font-medium text-[var(--pc-text-secondary)]">{img.caption}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section>
              <h2 className="font-semibold tracking-tight text-2xl">Architecture &amp; Development Brief</h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--pc-text-secondary)]">
                {project.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {project.offers.map((offer) => (
                  <span key={offer} className="rounded-[4px] border border-[var(--pc-warning)] bg-[var(--pc-warning-soft)] px-3 py-1.5 text-xs font-medium text-[var(--pc-warning-soft-fg)]">
                    {offer}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
              <h2 className="font-semibold tracking-tight text-2xl">Unit Configurations &amp; Price Schedule</h2>
              <div className="mt-4 divide-y divide-[var(--pc-border)]">
                {project.unitTypes.map((u) => (
                  <div key={u.config} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-semibold text-[var(--pc-text)]">{u.config}</p>
                      <p className="tabular-nums text-xs text-[var(--pc-text-secondary)]">
                        Carpet: {formatArea(u.carpetAreaSqFt)} • {u.availableCount} units available
                      </p>
                    </div>
                    <p className="tabular-nums text-lg font-semibold text-[var(--pc-primary)]">
                      {formatINR(u.priceMinor, { style: 'compact' })}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
              <h2 className="font-semibold tracking-tight text-2xl">Floor Plans</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {project.floorPlans.map((fp) => (
                  <div key={fp.title} className="overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)]">
                    <img src={fp.imageUrl} alt={fp.title} width={800} height={500} className="aspect-[16/10] w-full object-cover" />
                    <div className="p-3">
                      <p className="text-sm font-semibold">{fp.title}</p>
                      <p className="text-xs text-[var(--pc-text-secondary)]">{fp.config}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold tracking-tight text-2xl">Construction Milestones &amp; RERA Audit</h2>
                <Link href={`/brochure/${project.slug}`} className="text-xs font-medium text-[var(--pc-primary)] underline">
                  Request Stamped Brochure ({project.brochureCode})
                </Link>
              </div>
              <div className="mt-4 space-y-4">
                {project.constructionMilestones.map((m) => (
                  <div key={m.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--pc-text)]">{m.stage}</span>
                      <span className="tabular-nums text-[var(--pc-text-muted)]">
                        {m.date} • {m.percentComplete}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--pc-surface-muted)]">
                      <div className="h-full bg-[var(--pc-primary)]" style={{ width: `${m.percentComplete}%` }} />
                    </div>
                    <p className="text-xs text-[var(--pc-text-secondary)]">{m.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="lg:col-span-4">
            <PropertyInquiryCard
              projectSlug={project.slug}
              projectTitle={project.name}
              startingPriceMinor={project.startingPriceMinor}
              advisorName={project.advisor.name}
              advisorRole={project.advisor.role}
              advisorReraId={project.advisor.reraId}
            />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
