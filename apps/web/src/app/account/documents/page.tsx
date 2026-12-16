import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'Shared Documents | Apex Horizon Residences' };

export default function AccountDocumentsPage() {
  return <AccountRoutePage section="documents" title="Documents & Agreements" />;
}
