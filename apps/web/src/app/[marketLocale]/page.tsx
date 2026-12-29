import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { PublicLocale } from '@propcrm/types';
import { getPublicPortalBundle } from '@/lib/publicApi';
import { PublicHomeView } from '@/components/PublicHomeView';

type Props = {
  params: Promise<{ marketLocale: string }>;
};

function localeFor(slug: string): PublicLocale {
  if (slug === 'en-ae') return 'en';
  if (slug === 'ar-ae') return 'ar';
  notFound();
}

export function generateStaticParams() {
  return [{ marketLocale: 'en-ae' }, { marketLocale: 'ar-ae' }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = localeFor((await params).marketLocale);
  const bundle = await getPublicPortalBundle();
  return {
    title:
      locale === 'ar'
        ? `${bundle.siteName} | عقارات دبي الذكية`
        : `${bundle.siteName} | Dubai & Global Architectural Real Estate`,
    description: bundle.seo.description,
  };
}

export default async function UaeMarketPage({ params }: Props) {
  const locale = localeFor((await params).marketLocale);
  const bundle = await getPublicPortalBundle();
  return <PublicHomeView bundle={bundle} initialLocale={locale} />;
}
