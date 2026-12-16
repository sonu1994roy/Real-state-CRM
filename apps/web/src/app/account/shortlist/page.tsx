import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'Account Shortlist | Apex Horizon Residences' };

export default function AccountShortlistPage() {
  return <AccountRoutePage section="shortlist" title="Shortlisted Residences" />;
}
