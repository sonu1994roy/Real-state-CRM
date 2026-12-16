import type { Metadata } from 'next';
import { LegalRoutePage } from '@/components/LegalRoutePage';

export const metadata: Metadata = {
  title: 'Booking, Cancellation & Refund Policy | Apex Horizon Residences',
};

export default function RefundCancellationPolicyPage() {
  return <LegalRoutePage slug="refund-cancellation-policy" />;
}
