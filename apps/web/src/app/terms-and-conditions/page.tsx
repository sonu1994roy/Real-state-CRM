import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Apex Horizon Residences',
};

export default function TermsPage() {
  return <LegalRoutePage slug="terms-and-conditions" />;
}
