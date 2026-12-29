import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_SITE_MARKET === 'uae') {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
        ...(process.env.NEXT_PUBLIC_UAE_DEMO !== 'true' && { allow: ['/en-ae', '/ar-ae'] }),
      },
      ...(baseUrl && { sitemap: new URL('/sitemap.xml', baseUrl).href }),
    };
  }
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexhorizon.in';
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/account/', '/preview/', '/login', '/register'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
