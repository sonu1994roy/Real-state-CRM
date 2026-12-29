import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { formatINR } from '@propcrm/ui';

export default async function ProjectsIndexPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Projects' }]}>
      <section className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            {bundle.sections.projectsHeading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            {bundle.sections.projectsLead}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {bundle.projects.map((proj) => (
            <article
              key={proj.id}
              className="flex flex-col overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]"
            >
              <Link href={`/projects/${proj.slug}`} className="aspect-[16/10] overflow-hidden">
                <img
                  src={proj.heroImageUrl}
                  alt={proj.heroImageAlt}
                  width={1200}
                  height={750}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--pc-text-muted)]">
                    <span className="font-medium text-[var(--pc-primary)]">{proj.launchStatus}</span>
                    <span className="font-mono text-[11px]">{proj.reraNumber}</span>
                  </div>
                  <h2 className="mt-2 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                    <Link href={`/projects/${proj.slug}`} className="hover:text-[var(--pc-primary)]">
                      {proj.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                    {proj.locality}, {proj.city} • {proj.towersCount} Towers
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                    {proj.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-xs">
                  <span className="tabular-nums font-semibold text-[var(--pc-text)]">
                    From {formatINR(proj.startingPriceMinor, { style: 'compact' })}
                  </span>
                  <Link href={`/projects/${proj.slug}`} className="font-medium text-[var(--pc-primary)] hover:underline">
                    View Unit Types
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </PortalShell>
  );
}
