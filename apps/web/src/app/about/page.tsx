import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { JsonLdScript } from '@/components/JsonLdScript';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'About Apex Horizon | Dual Builder & Brokerage Craft',
  description: 'Our architectural lineage, RERA accountability standards, and regional advisory leadership.',
};

export default async function AboutPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell bundle={bundle} breadcrumbs={[{ label: 'About Us' }]}>
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: bundle.about.headline,
          description: bundle.about.lead,
        }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="max-w-3xl border-b border-[var(--pc-border)] pb-8">
          <p className="text-xs font-medium text-[var(--pc-primary)]">Corporate Dossier</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            {bundle.about.headline}
          </h1>
          <p className="mt-4 text-base font-medium leading-relaxed text-[var(--pc-text)]">
            {bundle.about.lead}
          </p>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
            {bundle.about.storyParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </header>

        <section className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bundle.about.stats.map((st) => (
            <div
              key={st.label}
              className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6"
            >
              <p className="tabular-nums font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
                {st.value}
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--pc-text-secondary)]">{st.label}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
            <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">Leadership &amp; Advisors</h2>
            <div className="mt-4 space-y-3">
              {bundle.about.leadership.map((leader) => (
                <div key={leader.name} className="rounded-[4px] border border-[var(--pc-border)] p-3 text-xs">
                  <p className="font-semibold text-[var(--pc-text)]">{leader.name}</p>
                  <p className="text-[var(--pc-primary)]">{leader.role}</p>
                  <p className="mt-1 text-[var(--pc-text-secondary)]">{leader.bio}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {bundle.agents.map((ag) => (
                <Link
                  key={ag.id}
                  href={`/agents/${ag.slug}`}
                  className="rounded-[4px] border border-[var(--pc-border)] px-2.5 py-1 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]"
                >
                  {ag.name} ({ag.city})
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
            <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
              Institutional Recognitions
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--pc-text)]">
              {bundle.about.recognitions.map((award) => (
                <li key={award} className="border-b border-[var(--pc-border)] pb-2 last:border-b-0">
                  {award}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
