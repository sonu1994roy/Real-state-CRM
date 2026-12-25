import type { MetadataRoute } from 'next';
import { getPublicPortalBundle } from '@/lib/publicApi';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.NEXT_PUBLIC_SITE_MARKET === 'uae') {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!baseUrl || process.env.NEXT_PUBLIC_UAE_DEMO === 'true') return [];
    return ['/en-ae', '/ar-ae'].map((path) => ({ url: new URL(path, baseUrl).href }));
  }
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexhorizon.in';
  const bundle = await getPublicPortalBundle();

  const staticRoutes = [
    '',
    '/buy',
    '/rent',
    '/new-projects',
    '/commercial',
    '/land-plots',
    '/search',
    '/projects',
    '/compare',
    '/shortlist',
    '/agents',
    '/nri',
    '/post-property',
    '/track-submission',
    '/book-site-visit',
    '/contact',
    '/partner-with-us',
    '/about',
    '/blog',
    '/faqs',
    '/testimonials',
    '/careers',
    '/tools/emi-calculator',
    '/tools/loan-eligibility',
    '/tools/area-converter',
    '/privacy-policy',
    '/terms-and-conditions',
    '/disclaimer',
    '/rera-disclosure',
    '/cookie-policy',
    '/refund-cancellation-policy',
    '/grievance',
  ];

  return [
    ...staticRoutes.map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
    })),
    ...bundle.listings.map((l) => ({
      url: `${baseUrl}/properties/${l.slug}`,
      lastModified: new Date(),
    })),
    ...bundle.projects.map((p) => ({
      url: `${baseUrl}/projects/${p.slug}`,
      lastModified: new Date(),
    })),
    ...bundle.blogPosts.map((b) => ({
      url: `${baseUrl}/blog/${b.slug}`,
      lastModified: new Date(),
    })),
    ...bundle.cities.map((c) => ({
      url: `${baseUrl}/city/${c.slug}`,
      lastModified: new Date(),
    })),
  ];
}
