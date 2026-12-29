import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/instrument-serif';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/noto-serif-devanagari/400.css';
import '@fontsource/noto-serif-bengali/400.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-bengali/400.css';
import './globals.css';
import { getPublicPortalBundle } from '@/lib/publicApi';

export async function generateMetadata(): Promise<Metadata> {
  if (process.env.NEXT_PUBLIC_SITE_MARKET === 'uae') {
    return { title: 'Castle & Nest Properties', description: 'Real estate advisory in Dubai, United Arab Emirates.' };
  }
  const bundle = await getPublicPortalBundle();
  return {
    title: bundle.seo.title,
    description: bundle.seo.description,
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-surface="web">
      <body className="min-h-screen bg-[var(--pc-bg)] font-sans text-[var(--pc-text)] antialiased">
        {children}
      </body>
    </html>
  );
}
