import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'My Account | Apex Horizon Residences' };

export default function AccountPage() {
  return <AccountRoutePage section="overview" title="Account Overview" />;
}
