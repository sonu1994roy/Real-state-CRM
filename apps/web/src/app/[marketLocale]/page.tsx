import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { UaeLanding } from '@/components/UaeLanding';
import { uaeCopy, uaeLocalePaths } from '@/lib/uaeCopy';

type Props = {
  params: Promise<{ marketLocale: string }>;
  searchParams: Promise<{ preview?: string }>;
};
const demo = process.env.NEXT_PUBLIC_UAE_DEMO === 'true';

function localeFor(slug: string) {
  if (slug === 'en-ae') return 'en';
  if (slug === 'ar-ae') return 'ar';
  notFound();
}

export function generateStaticParams() {
  return [{ marketLocale: 'en-ae' }, { marketLocale: 'ar-ae' }];
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = localeFor((await params).marketLocale);
  const copy = uaeCopy[locale];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  return {
    title: copy.title + ' | ' + copy.brand,
    description: copy.introduction,
    ...(siteUrl && {
      metadataBase: new URL(siteUrl),
      alternates: {
        canonical: uaeLocalePaths[locale],
        languages: { 'en-AE': '/en-ae', 'ar-AE': '/ar-ae', 'x-default': '/en-ae' },
      },
    }),
    ...(demo && { robots: { index: false, follow: false } }),
  };
}

export default async function UaeMarketPage({ params, searchParams }: Props) {
  const localPreview = process.env.NODE_ENV === 'development' && (await searchParams).preview === '1';
  return <UaeLanding locale={localeFor((await params).marketLocale)} demo={demo || localPreview} />;
}
