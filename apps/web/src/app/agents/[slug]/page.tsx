import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { PropertyCard } from '@/components/PropertyCard';
import { PropertyInquiryCard } from '@/components/PropertyInquiryCard';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicAgentBySlug, getPublicPortalBundle } from '@/lib/publicApi';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agent = await getPublicAgentBySlug(slug);
  return {
    title: agent ? `${agent.name} — ${agent.role}` : 'Advisor Profile',
    description: agent?.bio,
  };
}

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [bundle, agent] = await Promise.all([
    getPublicPortalBundle(),
    getPublicAgentBySlug(slug),
  ]);

  if (!agent) {
    notFound();
  }

  const activeListings = bundle.listings.filter(
    (l) => l.advisor.name === agent.name || l.city === agent.city,
  );

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Advisors', href: '/agents' }, { label: agent.name }]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'RealEstateAgent',
          name: agent.name,
          description: agent.bio,
          areaServed: agent.city,
        }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="flex flex-col gap-6 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 sm:flex-row">
              <div
                aria-hidden="true"
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] font-semibold tracking-tight text-4xl text-[var(--pc-text)]"
              >
                {agent.avatarInitials}
              </div>
              <div>
                <span className="inline-block rounded-full bg-[var(--pc-surface-muted)] px-2.5 py-0.5 font-mono text-xs text-[var(--pc-text)]">
                  RERA: {agent.reraId}
                </span>
                <h1 className="mt-3 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">{agent.name}</h1>
                <p className="text-sm font-medium text-[var(--pc-primary)]">
                  {agent.role} • {agent.city}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                  {agent.bio}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {agent.specialties.map((spec) => (
                    <span
                      key={spec}
                      className="rounded-full border border-[var(--pc-border)] px-2.5 py-0.5 text-xs text-[var(--pc-text-secondary)]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-6 border-t border-[var(--pc-border)] pt-3 text-xs">
                  <div>
                    <span className="text-[var(--pc-text-muted)]">Experience: </span>
                    <span className="font-semibold text-[var(--pc-text)]">{agent.experienceYears} years</span>
                  </div>
                  <div>
                    <span className="text-[var(--pc-text-muted)]">Languages: </span>
                    <span className="font-semibold text-[var(--pc-text)]">{agent.languages.join(', ')}</span>
                  </div>
                </div>
              </div>
            </div>

            <section>
              <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
                Active Mandates &amp; Portfolio
              </h2>
              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                {activeListings.map((listing) => (
                  <PropertyCard key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          </div>

          <div className="lg:col-span-4">
            <PropertyInquiryCard
              advisorName={agent.name}
              advisorRole={agent.role}
              advisorReraId={agent.reraId}
              projectTitle={`${agent.city} Advisory Session`}
              headingOverride={`Request Consultation with ${agent.name}`}
            />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
