import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'Payment Schedule & Receipts | Apex Horizon Residences' };

export default function AccountPaymentsPage() {
  return <AccountRoutePage section="payments" title="Milestone Payments & Receipts" />;
}
