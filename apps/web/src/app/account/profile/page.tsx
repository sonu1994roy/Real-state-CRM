import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'Profile & Consent Settings | Apex Horizon Residences' };

export default function AccountProfilePage() {
  return <AccountRoutePage section="profile" title="Profile & DPDP Consent Preferences" />;
}
