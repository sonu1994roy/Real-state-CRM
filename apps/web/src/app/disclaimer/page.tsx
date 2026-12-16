import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';

export const metadata: Metadata = {
  title: 'Disclaimer | Apex Horizon Residences',
};

export default function DisclaimerPage() {
  return <LegalRoutePage slug="disclaimer" />;
}
