import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { BrochureGateView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle, getPublicProjectBySlug } from '@/lib/publicApi';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);
  return {
    title: project ? `${project.name} Official Brochure & Floor Plans` : 'Brochure Request',
  };
}

export default async function BrochurePage({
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
        { label: project.name, href: `/projects/${project.slug}` },
        { label: 'Brochure Download' },
      ]}
    >
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <p className="font-mono text-xs text-[var(--pc-text-muted)]">
            RERA: {project.reraNumber}
          </p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            {project.name} Digital Dossier
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            {project.locality}, {project.city} • Possession {project.possessionDate}
          </p>
        </header>
        <BrochureGateView project={project} />
      </div>
    </PortalShell>
  );
}
