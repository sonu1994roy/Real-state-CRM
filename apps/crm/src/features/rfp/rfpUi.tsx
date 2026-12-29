import type { RfpCategory, RfpDto, RfpProposalStatus, RfpStatus, RfpType } from '@propcrm/types';
import { DEMO_USERS } from '@propcrm/api-client';
import { useAppStore } from '../../state/appStore';

export type UiBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function useRfpActor() {
  const demoPersona = useAppStore((s) => s.demoPersona);
  const authUser = useAppStore((s) => s.authUser);
  const permissions = authUser?.permissions ?? DEMO_USERS[demoPersona].permissions;
  const user = authUser ?? DEMO_USERS[demoPersona];
  return { demoPersona, user, permissions };
}

export const RFP_TYPES: { value: RfpType; label: string }[] = [
  { value: 'RFP', label: 'RFP (Request for Proposal)' },
  { value: 'RFI', label: 'RFI (Request for Information)' },
  { value: 'RFQ', label: 'RFQ (Request for Quotation)' },
];

export const RFP_CATEGORIES: { value: RfpCategory; label: string }[] = [
  { value: 'office_space', label: 'Office Space Leasing' },
  { value: 'commercial_leasing', label: 'Commercial Leasing' },
  { value: 'warehouse', label: 'Warehouse & Logistics' },
  { value: 'retail', label: 'Retail & F&B' },
  { value: 'portfolio_marketing', label: 'Portfolio Brokerage & Marketing' },
  { value: 'property_management', label: 'Property & Facility Management' },
  { value: 'developer_investment', label: 'Developer & Investment' },
  { value: 'construction_interior', label: 'Construction & Interior Fit-Out' },
  { value: 'platform_technology', label: 'PropTech & CRM Platform' },
];

export const RFP_CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  RFP_CATEGORIES.map((c) => [c.value, c.label]),
);

export const RFP_STATUS_META: Record<RfpStatus, { label: string; tone: UiBadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending_approval: { label: 'Pending Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'info' },
  published: { label: 'Published', tone: 'success' },
  invitation_sent: { label: 'Invitation Sent', tone: 'info' },
  open: { label: 'Open for Proposals', tone: 'success' },
  evaluation: { label: 'Under Evaluation', tone: 'warning' },
  under_evaluation: { label: 'Under Evaluation', tone: 'warning' },
  shortlisted: { label: 'Shortlisted', tone: 'info' },
  awarded: { label: 'Awarded (Indicative)', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  expired: { label: 'Expired', tone: 'neutral' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export const PROPOSAL_STATUS_META: Record<RfpProposalStatus, { label: string; tone: UiBadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'info' },
  received: { label: 'Received', tone: 'info' },
  under_review: { label: 'Under Review', tone: 'warning' },
  clarification_required: { label: 'Clarification Needed', tone: 'warning' },
  revised: { label: 'Revised', tone: 'info' },
  shortlisted: { label: 'Shortlisted', tone: 'success' },
  approved: { label: 'Awarded', tone: 'success' },
  accepted: { label: 'Accepted', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
};

export interface RfpTransitionAction {
  target: RfpStatus;
  label: string;
  variant: 'primary' | 'outline' | 'danger';
  permission: string;
}

export function getNextRfpTransitions(rfp: RfpDto): RfpTransitionAction[] {
  switch (rfp.status) {
    case 'draft':
      return [
        { target: 'pending_approval', label: 'Submit for Approval', variant: 'primary', permission: 'rfp:edit' },
        { target: 'approved', label: 'Fast-Track Approve', variant: 'outline', permission: 'rfp:approve' },
        { target: 'cancelled', label: 'Cancel RFP', variant: 'danger', permission: 'rfp:edit' },
      ];
    case 'pending_approval':
      return [
        { target: 'approved', label: 'Approve RFP', variant: 'primary', permission: 'rfp:approve' },
        { target: 'rejected', label: 'Reject to Draft', variant: 'danger', permission: 'rfp:approve' },
      ];
    case 'approved':
      return [
        { target: 'open', label: 'Publish & Open Proposals', variant: 'primary', permission: 'rfp:publish' },
        { target: 'published', label: 'Publish Notice', variant: 'outline', permission: 'rfp:publish' },
      ];
    case 'published':
    case 'invitation_sent':
      return [
        { target: 'open', label: 'Open for Proposals', variant: 'primary', permission: 'rfp:publish' },
        { target: 'under_evaluation', label: 'Start Evaluation', variant: 'outline', permission: 'rfp:evaluate' },
        { target: 'cancelled', label: 'Cancel RFP', variant: 'danger', permission: 'rfp:edit' },
      ];
    case 'open':
      return [
        { target: 'under_evaluation', label: 'Close & Start Evaluation', variant: 'primary', permission: 'rfp:evaluate' },
        { target: 'cancelled', label: 'Cancel RFP', variant: 'danger', permission: 'rfp:edit' },
      ];
    case 'evaluation':
    case 'under_evaluation':
      return [
        { target: 'shortlisted', label: 'Confirm Shortlist', variant: 'primary', permission: 'rfp:evaluate' },
        { target: 'rejected', label: 'Mark Rejected', variant: 'danger', permission: 'rfp:approve' },
      ];
    case 'shortlisted':
      return [
        { target: 'closed', label: 'Close Without Award', variant: 'outline', permission: 'rfp:edit' },
      ];
    case 'awarded':
      return [
        { target: 'closed', label: 'Close Completed RFP', variant: 'outline', permission: 'rfp:edit' },
      ];
    default:
      return [];
  }
}

export function isLeasingCategory(category: string, transactionType?: string): boolean {
  if (transactionType && /lease|rent/i.test(transactionType)) return true;
  return ['office_space', 'commercial_leasing', 'warehouse', 'retail'].includes(category);
}

export function isDeadlineLocked(submissionDeadline: string): boolean {
  const ts = new Date(submissionDeadline).getTime();
  return !Number.isNaN(ts) && ts < Date.now();
}
