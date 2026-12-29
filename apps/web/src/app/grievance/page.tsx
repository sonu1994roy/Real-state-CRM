import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';
import { GenericPublicFormView } from '@/components/PublicFormsViews';
import { getPublicPortalBundle } from '@/lib/publicApi';

export const metadata: Metadata = {
  title: 'Grievance Officer & DPDP Privacy Requests | Apex Horizon Residences',
};

export default async function GrievancePage() {
  const bundle = await getPublicPortalBundle();

  return (
    <LegalRoutePage
      slug="grievance"
      childrenAfter={
        <section className="mx-auto max-w-4xl space-y-4">
          <h2 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
            Submit a DPDP Privacy or Grievance Request
          </h2>
          <p className="text-sm text-[var(--pc-text-secondary)]">
            Exercise access, correction, erasure, or consent withdrawal rights. Logged directly in the PropCRM Compliance queue.
          </p>
          <GenericPublicFormView
            formKind="grievance"
            submitLabel="Submit Privacy Request"
            cities={bundle.cities.map((c) => c.name)}
            requestOptions={[
              'Data Access Summary',
              'Correction / Update Contact',
              'Data Erasure Request',
              'Withdraw Marketing Consent',
              'RERA / Allotment Grievance',
            ]}
          />
        </section>
      }
    />
  );
}
