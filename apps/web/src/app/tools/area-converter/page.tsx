import type { Metadata } from 'next';
import { PortalShell } from '@/components/PortalShell';
import { AreaConverterView } from '@/components/CalculatorsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Indian Land & Area Converter (sq.ft, sq.m, Bigha, Katha, Cent) | Apex Horizon',
  description: 'Convert RERA carpet area and plotted land units across sq.ft., sq.m., sq.yd., acre, bigha, katha, cent, and guntha.',
};

export default async function AreaConverterPage() {
  const bundle = await getPublicPortalBundle();

  return (
    <PortalShell
      bundle={bundle}
      breadcrumbs={[{ label: 'Tools' }, { label: 'Area Converter' }]}
    >
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[var(--pc-border)] pb-6">
          <h1 className="font-semibold tracking-tight text-4xl text-[var(--pc-text)]">
            Indian Real Estate Area Converter
          </h1>
          <p className="mt-2 text-sm text-[var(--pc-text-secondary)]">
            Translate RERA carpet sq.ft. seamlessly into square metres, acres, bigha, katha, and cent.
          </p>
        </header>
        <AreaConverterView />
      </div>
    </PortalShell>
  );
}
