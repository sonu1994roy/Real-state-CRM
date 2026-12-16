import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';

export const metadata: Metadata = {
  title: 'Cookie Policy | Apex Horizon Residences',
};

export default function CookiePolicyPage() {
  return <LegalRoutePage slug="cookie-policy" />;
}
