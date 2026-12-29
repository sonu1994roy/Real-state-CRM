'use client';

import { useState } from 'react';
import type { PublicBlogPostDto, PublicFaqItemDto } from '@propcrm/types';
import { Minus, Plus } from 'lucide-react';

export interface EditorialContentSectionsProps {
  journalHeading: string;
  journalLead: string;
  blogPosts: PublicBlogPostDto[];
  faqsHeading: string;
  faqsLead: string;
  faqs: PublicFaqItemDto[];
}

export function EditorialContentSections({
  journalHeading,
  journalLead,
  blogPosts,
  faqsHeading,
  faqsLead,
  faqs,
}: EditorialContentSectionsProps) {
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id ?? '');

  return (
    <>
      <section
        id="journal"
        className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)] py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="border-b border-[var(--pc-border)] pb-6">
            <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)] sm:text-4xl">
              {journalHeading}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--pc-text-secondary)]">
              {journalLead}
            </p>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {blogPosts.map((post) => (
              <article
                key={post.id}
                className="flex flex-col border-b border-[var(--pc-border)] pb-6 md:border-b-0 md:pb-0"
              >
                <div className="aspect-[16/10] overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]">
                  <img
                    src={post.imageUrl}
                    alt={post.imageAlt}
                    width={1200}
                    height={800}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-4 flex items-center gap-3 text-xs text-[var(--pc-text-muted)]">
                  <span className="font-medium text-[var(--pc-primary)]">
                    {post.category}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>{post.publishedAt}</span>
                  <span aria-hidden="true">•</span>
                  <span>{post.readTime}</span>
                </div>
                <h3 className="mt-2 font-semibold tracking-tight text-2xl leading-snug text-[var(--pc-text)]">
                  {post.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                  {post.excerpt}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="faqs"
        className="border-t border-[var(--pc-border)] bg-[var(--pc-bg)] py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)] sm:text-4xl">
                {faqsHeading}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                {faqsLead}
              </p>
            </div>

            <div className="divide-y divide-[var(--pc-border)] border-y border-[var(--pc-border)] lg:col-span-7">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="flex w-full items-start justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
                    >
                      <span className="font-medium text-[var(--pc-text)]">
                        {faq.question}
                      </span>
                      <span className="mt-0.5 shrink-0 text-[var(--pc-text-secondary)]">
                        {isOpen ? (
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                    {isOpen ? (
                      <p className="mt-3 text-sm leading-relaxed text-[var(--pc-text-secondary)]">
                        {faq.answer}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
