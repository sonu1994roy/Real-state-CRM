import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Aligned) | Apex Horizon Residences',
};

export default function PrivacyPolicyPage() {
  return <LegalRoutePage slug="privacy-policy" />;
}
