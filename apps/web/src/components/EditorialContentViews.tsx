'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type {
  PublicBlogPostDto,
  PublicFaqItemDto,
  PublicLegalPageDto,
  PublicPortalBundleDto,
} from '@propcrm/types';
import { Minus, Plus, Search } from 'lucide-react';

export function BlogIndexView({
  bundle,
  initialCategorySlug,
}: {
  bundle: PublicPortalBundleDto;
  initialCategorySlug?: string;
}) {
  const [query, setQuery] = useState('');
  const [catSlug, setCatSlug] = useState(initialCategorySlug ?? 'all');

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of bundle.blogPosts) {
      map.set(p.categorySlug, p.category);
    }
    return Array.from(map.entries());
  }, [bundle.blogPosts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bundle.blogPosts.filter((p) => {
      if (catSlug !== 'all' && p.categorySlug !== catSlug) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [bundle.blogPosts, catSlug, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--pc-border)] pb-6 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatSlug('all')}
            aria-pressed={catSlug === 'all'}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              catSlug === 'all'
                ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)]'
            }`}
          >
            All Dispatches
          </button>
          {categories.map(([slug, label]) => (
            <button
              key={slug}
              type="button"
              onClick={() => setCatSlug(slug)}
              aria-pressed={catSlug === slug}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                catSlug === slug
                  ? 'bg-[var(--pc-primary)] text-[var(--pc-primary-fg)]'
                  : 'border border-[var(--pc-border)] bg-[var(--pc-surface)] text-[var(--pc-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--pc-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search journal articles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles..."
            className="h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((post: PublicBlogPostDto) => (
          <article
            key={post.id}
            className="flex flex-col overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]"
          >
            <Link href={`/blog/${post.slug}`} className="aspect-[16/10] overflow-hidden">
              <img
                src={post.imageUrl}
                alt={post.imageAlt}
                width={1200}
                height={750}
                className="h-full w-full object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--pc-text-muted)]">
                  <Link
                    href={`/blog/category/${post.categorySlug}`}
                    className="font-medium text-[var(--pc-primary)] hover:underline"
                  >
                    {post.category}
                  </Link>
                  <span>•</span>
                  <span>{post.publishedAt}</span>
                </div>
                <h2 className="mt-2 font-semibold tracking-tight text-2xl leading-snug text-[var(--pc-text)]">
                  <Link href={`/blog/${post.slug}`} className="hover:text-[var(--pc-primary)]">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                  {post.excerpt}
                </p>
              </div>
              <p className="mt-4 border-t border-[var(--pc-border)] pt-3 text-xs text-[var(--pc-text-muted)]">
                By {post.authorName} • {post.readTime}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function FaqsDirectoryView({ faqs }: { faqs: PublicFaqItemDto[] }) {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(faqs[0]?.id ?? '');

  const topics = useMemo(() => Array.from(new Set(faqs.map((f) => f.topic))), [faqs]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.topic.toLowerCase().includes(q),
    );
  }, [faqs, query]);

  return (
    <div className="space-y-8">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--pc-text-muted)]" aria-hidden="true" />
        <input
          type="search"
          aria-label="Search FAQs"
          placeholder="Search RERA, escrow, NRI, or DPDP..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] bg-[var(--pc-surface)] pl-9 pr-3 text-sm"
        />
      </div>

      {topics.map((topic) => {
        const items = filtered.filter((f) => f.topic === topic);
        if (items.length === 0) return null;
        return (
          <section key={topic} className="space-y-3">
            <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">{topic}</h2>
            <div className="divide-y divide-[var(--pc-border)] border-y border-[var(--pc-border)] bg-[var(--pc-surface)] px-5">
              {items.map((faq) => {
                const open = openId === faq.id;
                return (
                  <div key={faq.id} className="py-4">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? '' : faq.id)}
                      className="flex w-full items-start justify-between gap-4 text-left"
                    >
                      <span className="font-medium text-[var(--pc-text)]">{faq.question}</span>
                      {open ? (
                        <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Plus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {open ? (
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                        {faq.answer}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function LegalDocumentView({ page }: { page: PublicLegalPageDto }) {
  return (
    <article className="mx-auto max-w-4xl rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 sm:p-10">
      <header className="border-b border-[var(--pc-border)] pb-6">
        <p className="font-mono text-xs text-[var(--pc-text-muted)]">
          CMS Version {page.version} • Effective {page.effectiveDate}
        </p>
        <h1 className="mt-2 font-semibold tracking-tight text-4xl text-[var(--pc-text)]">{page.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
          {page.summary}
        </p>
      </header>

      <div className="mt-8 space-y-6">
        {page.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">{sec.heading}</h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
              {sec.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
