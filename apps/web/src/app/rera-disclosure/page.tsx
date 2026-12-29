import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'RERA Registrations & Disclosures | Apex Horizon Residences',
};

export default async function ReraDisclosurePage() {
  const bundle = await getPublicPortalBundle();

  return (
    <LegalRoutePage
      slug="rera-disclosure"
      childrenAfter={
        <section className="mx-auto max-w-4xl rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 sm:p-8">
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--pc-text)]">
            Active Project RERA Registry
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--pc-border)] text-[var(--pc-text-muted)]">
                  <th className="py-2 pr-4 font-medium">Project</th>
                  <th className="py-2 pr-4 font-medium">City</th>
                  <th className="py-2 pr-4 font-medium">RERA Registration</th>
                  <th className="py-2 font-medium">Possession Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pc-border)]">
                {bundle.projects.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium text-[var(--pc-text)]">{p.name}</td>
                    <td className="py-3 pr-4 text-[var(--pc-text-secondary)]">{p.city}</td>
                    <td className="py-3 pr-4 font-mono text-[var(--pc-text)]">{p.reraNumber}</td>
                    <td className="py-3 text-[var(--pc-text-secondary)]">{p.possessionDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      }
    />
  );
}
