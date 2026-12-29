import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { Award, MapPin } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Licensed Advisors & Directors | The Castle & Nest Properties',
  description: 'Connect with RERA & DLD licensed property advisors across Dubai and international markets.',
};

export default async function AgentsPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'Advisors' }]}>
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Apex Horizon Advisory Team',
          numberOfItems: bundle.agents.length,
        }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            Private Client Advisors &amp; Mandated Brokers
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--pc-text-secondary)]">
            Every advisor operates under transparent RERA registration and documented transaction mandates.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {bundle.agents.map((agent) => (
            <Link
              key={agent.id}
              href={`/agents/${agent.slug}`}
              className="group flex flex-col justify-between rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5 transition-colors hover:border-[var(--pc-primary)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] font-semibold tracking-tight text-xl text-[var(--pc-text)]"
                  >
                    {agent.avatarInitials}
                  </span>
                  {agent.verified ? (
                    <span className="rounded-full bg-[var(--pc-success-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--pc-success-soft-fg)]">
                      Verified Advisor
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-4 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">{agent.name}</h2>
                <p className="text-xs font-medium text-[var(--pc-primary)]">{agent.role}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--pc-text-secondary)]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{agent.city}</span>
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-[var(--pc-text-muted)]">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{agent.reraId}</span>
                </p>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[var(--pc-text-secondary)]">
                  {agent.bio}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-xs text-[var(--pc-text)]">
                <span>{agent.experienceYears} yrs exp.</span>
                <span>{agent.languages.join(' / ')}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
