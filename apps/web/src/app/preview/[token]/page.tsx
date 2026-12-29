import type { Metadata } from 'next';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { getPublicPortalBundle, getPublicPreviewByToken } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Signed CMS Draft Preview | Apex Horizon Residences',
  robots: { index: false, follow: false },
};

export default async function CmsPreviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [bundle, preview] = await Promise.all([
    getPublicPortalBundle(),
    getPublicPreviewByToken(token),
  ]);

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'CMS Preview' }, { label: preview?.slug ?? token }]}
    >
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div
          role="status"
          className="mb-6 rounded-[4px] border border-[var(--pc-warning)] bg-[var(--pc-warning-soft)] p-4 text-xs text-[var(--pc-warning-soft-fg)]"
        >
          <strong>Signed CMS Draft Preview</strong> — Token:{' '}
          <span className="font-mono">{token}</span>. Unapproved edits are visible only via this signed link and excluded from public search indexing.
        </div>

        {preview ? (
          <article className="space-y-6 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 sm:p-8">
            <header className="border-b border-[var(--pc-border)] pb-5">
              <p className="font-mono text-xs text-[var(--pc-text-muted)]">
                Status: {preview.status} • Slug: {preview.slug}
              </p>
              <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
                {preview.pageTitle}
              </h1>
            </header>

            <div className="space-y-4">
              {preview.sections.map((sec) => (
                <section
                  key={sec.id}
                  className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-4"
                >
                  <p className="font-mono text-[11px] uppercase text-[var(--pc-primary)]">
                    Section: {sec.type}
                  </p>
                  <h2 className="mt-1 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
                    {sec.heading}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--pc-text-secondary)]">{sec.summary}</p>
                </section>
              ))}
            </div>

            <Link
              href="/"
              className="inline-block rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
            >
              Exit Preview
            </Link>
          </article>
        ) : (
          <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-8 text-center">
            <h1 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
              Preview Token Expired or Invalid
            </h1>
            <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
              Generate a fresh signed preview URL from the PropCRM Website Pages editor.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-[var(--pc-radius-input)] bg-[var(--pc-primary)] px-4 py-2 text-xs font-medium text-[var(--pc-primary-fg)]"
            >
              Go Home
            </Link>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
