'use client';

import { useState } from 'react';
import type { PublicListingDto } from '@propcrm/types';

export interface PropertyGalleryProps {
  listing: PublicListingDto;
}

export function PropertyGallery({ listing }: PropertyGalleryProps) {
  const fallbackImage = {
    url: listing.heroImageUrl,
    alt: listing.heroImageAlt,
    caption: listing.title,
  };
  const images =
    listing.galleryImages.length > 0 ? listing.galleryImages : [fallbackImage];
  const [activeIndex, setActiveIndex] = useState(0);
  const current = images[activeIndex] ?? images[0] ?? fallbackImage;

  return (
    <section aria-label="Architectural photo gallery" className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] lg:col-span-8">
          <img
            src={current.url}
            alt={current.alt}
            width={1200}
            height={800}
            fetchPriority="high"
            loading="eager"
            className="aspect-[16/10] w-full object-cover"
          />
          <div className="border-t border-[var(--pc-border)] bg-[var(--pc-surface)] px-4 py-2 text-xs text-[var(--pc-text-secondary)]">
            {current.caption}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">
          {images.slice(0, 3).map((img, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={isSelected}
                className={`group overflow-hidden rounded-[4px] border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] ${
                  isSelected
                    ? 'border-[var(--pc-primary)] ring-1 ring-[var(--pc-primary)]'
                    : 'border-[var(--pc-border)] hover:border-[var(--pc-border-strong)]'
                }`}
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--pc-surface-muted)]">
                  <img
                    src={img.url}
                    alt={img.alt}
                    width={600}
                    height={338}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <p className="truncate bg-[var(--pc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pc-text)]">
                  {img.caption}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
