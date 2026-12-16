import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'My Site Visits | Apex Horizon Residences' };

export default function AccountVisitsPage() {
  return <AccountRoutePage section="visits" title="My Site Visits" />;
}
