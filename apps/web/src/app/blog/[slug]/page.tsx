import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { JsonLdScript, ShareButton } from '@/components/JsonLdScript';
import { getPublicBlogPostBySlug, getPublicPortalBundle } from '@/lib/publicApi';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublicBlogPostBySlug(slug);
  return {
    title: post ? `${post.title} | Apex Horizon Journal` : 'Article',
    description: post?.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [bundle, post] = await Promise.all([
    getPublicPortalBundle(),
    getPublicBlogPostBySlug(slug),
  ]);

  if (!post) {
    notFound();
  }

  const related = bundle.blogPosts.filter((b) => b.slug !== post.slug).slice(0, 2);

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[
        { label: 'Journal', href: '/blog' },
        { label: post.category, href: `/blog/category/${post.categorySlug}` },
        { label: post.title },
      ]}
    >
      <JsonLdScript
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          datePublished: post.publishedAt,
          author: { '@type': 'Person', name: post.authorName },
        }}
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[var(--pc-border)] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              href={`/blog/category/${post.categorySlug}`}
              className="font-medium text-[var(--pc-primary)] hover:underline"
            >
              {post.category}
            </Link>
            <ShareButton title={post.title} />
          </div>
          <h1 className="mt-3 font-semibold tracking-tight text-4xl text-[var(--pc-text)] sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-3 text-xs text-[var(--pc-text-muted)]">
            By {post.authorName} ({post.authorRole}) • Published {post.publishedAt} • {post.readTime}
          </p>
        </header>

        <div className="mt-6 aspect-[16/9] overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]">
          <img src={post.imageUrl} alt={post.imageAlt} className="h-full w-full object-cover" />
        </div>

        <div className="mt-8 space-y-5 text-base leading-relaxed text-[var(--pc-text)]">
          <p className="font-medium text-[var(--pc-text-secondary)]">{post.excerpt}</p>
          {post.body.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <section className="mt-12 border-t border-[var(--pc-border)] pt-8">
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">Continue Reading</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/blog/${item.slug}`}
                className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4 hover:border-[var(--pc-primary)]"
              >
                <p className="text-xs font-medium text-[var(--pc-primary)]">{item.category}</p>
                <h3 className="mt-1 font-semibold tracking-tight text-xl text-[var(--pc-text)]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[var(--pc-text-secondary)]">{item.readTime}</p>
              </Link>
            ))}
          </div>
        </section>
      </article>
    </PortalShell>
  );
}
