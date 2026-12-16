import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'Saved Searches | Apex Horizon Residences' };

export default function AccountSearchesPage() {
  return <AccountRoutePage section="searches" title="Saved Searches & Alerts" />;
}
