import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { BlogIndexView } from '@/components/EditorialContentViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${slug.replace(/-/g, ' ')} Journal | Apex Horizon Residences`,
  };
}

export default async function BlogCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Journal', href: '/blog' }, { label: slug.replace(/-/g, ' ') }]}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl capitalize text-[var(--pc-text)]">
            {slug.replace(/-/g, ' ')} Dispatches
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Curated research articles filtered by category.
          </p>
        </header>
        <BlogIndexView bundle={bundle} initialCategorySlug={slug} />
      </div>
    </PortalShell>
  );
}
