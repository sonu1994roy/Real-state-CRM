import type { Metadata } from 'next';
import { AccountRoutePage } from '@/components/AccountRoutePage';

export const metadata: Metadata = { title: 'My Enquiries | Apex Horizon Residences' };

export default function AccountEnquiriesPage() {
  return <AccountRoutePage section="enquiries" title="My Enquiries & Advisor Status" />;
}
