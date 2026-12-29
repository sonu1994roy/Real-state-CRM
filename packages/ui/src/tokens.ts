import type {
  InventoryStatus,
  LeadTemperature,
  PipelineStageKey,
  PublishStatus,
  SlaStatus,
  TrustBadgeKey,
} from '@propcrm/types';

export interface SurfaceTokenSet {
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryFg: string;
  primarySoft: string;
  primarySoftFg: string;
  /** Deep forest emerald strictly for Available and Active status badges */
  success: string;
  successSoft: string;
  successSoftFg: string;
  /** Distinct golden ochre for warnings (Held, Under Offer, At Risk, SLA Warning) */
  warning: string;
  warningSoft: string;
  warningSoftFg: string;
  danger: string;
  dangerSoft: string;
  dangerSoftFg: string;
  info: string;
  infoSoft: string;
  infoSoftFg: string;
  shadowCard: string;
  shadowOverlay: string;
}

export const TYPOGRAPHY_TOKENS = {
  editorial:
    "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', 'Noto Sans Bengali', ui-sans-serif, system-ui, -apple-system, sans-serif",
  sans: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', 'Noto Sans Bengali', ui-sans-serif, system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  baseSizeCrm: '14px',
  baseSizeWeb: '16px',
} as const;

export const RADIUS_TOKENS = {
  crmInput: '4px',
  crmCard: '6px',
  webInput: '4px',
  webCard: '4px',
} as const;

export const CRM_DENSITY_TOKENS = {
  rowHeight: '40px',
  rowCompactHeight: '32px',
  rowTwoLineHeight: '48px',
  headHeight: '36px',
  ctlHeight: '32px',
  ctlSmHeight: '28px',
  ctlLgHeight: '36px',
  inputHeight: '36px',
  pillHeight: '22px',
  cellPaddingX: '12px',
  edgePaddingX: '16px',
  cardPadding: '16px',
  cardPaddingLg: '20px',
  cardHeaderHeight: '40px',
  kpiHeight: '88px',
  toolbarHeight: '48px',
  footerHeight: '48px',
  pageHeaderHeight: '48px',
  pagePaddingDesktop: '24px',
  pagePaddingMobile: '16px',
  gridGap: '16px',
  sidebarWidth: '248px',
  sidebarCollapsedWidth: '64px',
  sidebarItemHeight: '36px',
  topbarHeight: '56px',
  drawerSmWidth: '480px',
  drawerLgWidth: '640px',
  drawerBarHeight: '56px',
} as const;

/** CRM Light Mode — Enterprise Maritime Sapphire & Neutral Slate */
export const CRM_LIGHT_TOKENS: SurfaceTokenSet = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#526071',
  primary: '#0B4F6C',
  primaryHover: '#083B52',
  primaryFg: '#FFFFFF',
  primarySoft: '#E0F2FE',
  primarySoftFg: '#073A51',
  success: '#14532D',
  successSoft: '#DCFCE7',
  successSoftFg: '#14532D',
  warning: '#A16207',
  warningSoft: '#FEF9C3',
  warningSoftFg: '#713F12',
  danger: '#991B1B',
  dangerSoft: '#FEE2E2',
  dangerSoftFg: '#991B1B',
  info: '#0B4F6C',
  infoSoft: '#F1F5F9',
  infoSoftFg: '#334155',
  shadowCard: 'none',
  shadowOverlay: '0 12px 28px -6px rgb(15 23 42 / 0.14)',
};

/** CRM Dark Mode — Enterprise Deep Slate & Sky Accent */
export const CRM_DARK_TOKENS: SurfaceTokenSet = {
  bg: '#0B1117',
  surface: '#121A22',
  surfaceMuted: '#1A242E',
  border: '#24303C',
  borderStrong: '#334155',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#38BDF8',
  primaryHover: '#7DD3FC',
  primaryFg: '#082F49',
  primarySoft: '#082F49',
  primarySoftFg: '#BAE6FD',
  success: '#4ADE80',
  successSoft: '#14532D',
  successSoftFg: '#DCFCE7',
  warning: '#FACC15',
  warningSoft: '#422006',
  warningSoftFg: '#FEF08A',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  dangerSoftFg: '#FECACA',
  info: '#94A3B8',
  infoSoft: '#1E293B',
  infoSoftFg: '#E2E8F0',
  shadowCard: 'none',
  shadowOverlay: '0 16px 36px -6px rgb(0 0 0 / 0.55)',
};

/** Public Website Light-Only Token Set — Dubai Architectural Portal */
export const WEB_LIGHT_TOKENS: SurfaceTokenSet = {
  ...CRM_LIGHT_TOKENS,
  primary: '#0B4F6C',
  primaryHover: '#083B52',
  primaryFg: '#FFFFFF',
  primarySoft: '#E0F2FE',
  primarySoftFg: '#073A51',
};

export const STAGE_COLORS = {
  light: {
    new: { bg: '#F1F5F9', fg: '#1E293B', dot: '#475569' },
    contacted: { bg: '#E0F2FE', fg: '#075985', dot: '#0284C7' },
    qualified: { bg: '#DBEAFE', fg: '#1E40AF', dot: '#2563EB' },
    site_visit: { bg: '#FEF3C7', fg: '#78350F', dot: '#D97706' },
    negotiation: { bg: '#FEF9C3', fg: '#713F12', dot: '#CA8A04' },
    booked: { bg: '#E0F2FE', fg: '#073A51', dot: '#0B4F6C' },
    lost: { bg: '#F1F5F9', fg: '#475569', dot: '#64748B' },
  },
  dark: {
    new: { bg: '#1E293B', fg: '#E2E8F0', dot: '#94A3B8' },
    contacted: { bg: '#0C4A6E', fg: '#BAE6FD', dot: '#38BDF8' },
    qualified: { bg: '#1E3A8A', fg: '#BFDBFE', dot: '#60A5FA' },
    site_visit: { bg: '#451A03', fg: '#FDE68A', dot: '#F59E0B' },
    negotiation: { bg: '#422006', fg: '#FEF08A', dot: '#EAB308' },
    booked: { bg: '#082F49', fg: '#E0F2FE', dot: '#38BDF8' },
    lost: { bg: '#1E293B', fg: '#94A3B8', dot: '#64748B' },
  },
} as const;

export const STATUS_COLORS = {
  light: {
    emeraldBg: '#DCFCE7',
    emeraldFg: '#14532D',
    ochreBg: '#FEF9C3',
    ochreFg: '#713F12',
    bronzeBg: '#E0F2FE',
    bronzeFg: '#073A51',
    stoneBg: '#E2E8F0',
    stoneFg: '#0F172A',
    mutedBg: '#F1F5F9',
    mutedFg: '#334155',
    dangerBg: '#FEE2E2',
    dangerFg: '#991B1B',
  },
  dark: {
    emeraldBg: '#14532D',
    emeraldFg: '#DCFCE7',
    ochreBg: '#422006',
    ochreFg: '#FEF08A',
    bronzeBg: '#082F49',
    bronzeFg: '#BAE6FD',
    stoneBg: '#1E293B',
    stoneFg: '#F8FAFC',
    mutedBg: '#1E293B',
    mutedFg: '#CBD5E1',
    dangerBg: '#450A0A',
    dangerFg: '#FECACA',
  },
} as const;

export const crmTokens = {
  light: CRM_LIGHT_TOKENS,
  dark: CRM_DARK_TOKENS,
  typography: TYPOGRAPHY_TOKENS,
  radius: RADIUS_TOKENS,
} as const;

export const webTokens = {
  light: WEB_LIGHT_TOKENS,
  typography: TYPOGRAPHY_TOKENS,
  radius: RADIUS_TOKENS,
} as const;

export interface SemanticToneMeta {
  label: string;
  className: string;
  dotColor: string;
  iconName:
    | 'circle'
    | 'check'
    | 'clock'
    | 'alert'
    | 'shield'
    | 'award'
    | 'lock'
    | 'home'
    | 'file';
}

export const PIPELINE_STAGE_META: Record<PipelineStageKey, SemanticToneMeta> = {
  new: {
    label: 'New',
    className: 'bg-[var(--pc-stage-new-bg)] text-[var(--pc-stage-new-fg)]',
    dotColor: STAGE_COLORS.light.new.dot,
    iconName: 'circle',
  },
  contacted: {
    label: 'Contacted',
    className: 'bg-[var(--pc-stage-contacted-bg)] text-[var(--pc-stage-contacted-fg)]',
    dotColor: STAGE_COLORS.light.contacted.dot,
    iconName: 'clock',
  },
  qualified: {
    label: 'Qualified',
    className: 'bg-[var(--pc-stage-qualified-bg)] text-[var(--pc-stage-qualified-fg)]',
    dotColor: STAGE_COLORS.light.qualified.dot,
    iconName: 'check',
  },
  site_visit: {
    label: 'Site Visit',
    className: 'bg-[var(--pc-stage-visit-bg)] text-[var(--pc-stage-visit-fg)]',
    dotColor: STAGE_COLORS.light.site_visit.dot,
    iconName: 'home',
  },
  negotiation: {
    label: 'Negotiation',
    className: 'bg-[var(--pc-stage-negotiation-bg)] text-[var(--pc-stage-negotiation-fg)]',
    dotColor: STAGE_COLORS.light.negotiation.dot,
    iconName: 'clock',
  },
  booked: {
    label: 'Booked',
    className: 'bg-[var(--pc-stage-booked-bg)] text-[var(--pc-stage-booked-fg)]',
    dotColor: STAGE_COLORS.light.booked.dot,
    iconName: 'check',
  },
  lost: {
    label: 'Lost',
    className: 'bg-[var(--pc-stage-lost-bg)] text-[var(--pc-stage-lost-fg)]',
    dotColor: STAGE_COLORS.light.lost.dot,
    iconName: 'circle',
  },
};

/** Emerald appears strictly for Available and Active; Held/Under Offer use golden ochre */
export const INVENTORY_STATUS_META: Record<InventoryStatus, SemanticToneMeta> = {
  available: {
    label: 'Available',
    className: 'bg-[var(--pc-success-soft)] text-[var(--pc-success-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.success,
    iconName: 'check',
  },
  held: {
    label: 'Held',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  under_offer: {
    label: 'Under Offer',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  booked: {
    label: 'Booked',
    className: 'bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.primary,
    iconName: 'lock',
  },
  sold: {
    label: 'Sold',
    className: 'bg-[var(--pc-status-stone-bg)] text-[var(--pc-status-stone-fg)]',
    dotColor: CRM_LIGHT_TOKENS.text,
    iconName: 'lock',
  },
  rented: {
    label: 'Rented',
    className: 'bg-[var(--pc-status-muted-bg)] text-[var(--pc-status-muted-fg)]',
    dotColor: CRM_LIGHT_TOKENS.info,
    iconName: 'home',
  },
};

export const TRUST_BADGE_META: Record<TrustBadgeKey, SemanticToneMeta> = {
  active: {
    label: 'Active',
    className: 'bg-[var(--pc-success-soft)] text-[var(--pc-success-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.success,
    iconName: 'check',
  },
  verified: {
    label: 'Verified',
    className: 'bg-[var(--pc-status-stone-bg)] text-[var(--pc-status-stone-fg)]',
    dotColor: CRM_LIGHT_TOKENS.text,
    iconName: 'shield',
  },
  rera_registered: {
    label: 'RERA Registered',
    className: 'bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.primary,
    iconName: 'award',
  },
};

export const LEAD_TEMPERATURE_META: Record<LeadTemperature, SemanticToneMeta> = {
  hot: {
    label: 'Hot',
    className: 'bg-[var(--pc-danger-soft)] text-[var(--pc-danger-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.danger,
    iconName: 'alert',
  },
  warm: {
    label: 'Warm',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  cold: {
    label: 'Cold',
    className: 'bg-[var(--pc-info-soft)] text-[var(--pc-info-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.info,
    iconName: 'circle',
  },
};

export const SLA_STATUS_META: Record<SlaStatus, SemanticToneMeta> = {
  on_track: {
    label: 'On Track',
    className: 'bg-[var(--pc-status-stone-bg)] text-[var(--pc-status-stone-fg)]',
    dotColor: CRM_LIGHT_TOKENS.textSecondary,
    iconName: 'check',
  },
  at_risk: {
    label: 'SLA Warning',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  sla_warning: {
    label: 'SLA Warning',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  breached: {
    label: 'SLA Breached',
    className: 'bg-[var(--pc-danger-soft)] text-[var(--pc-danger-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.danger,
    iconName: 'alert',
  },
};

export const PUBLISH_STATUS_META: Record<PublishStatus, SemanticToneMeta> = {
  draft: {
    label: 'Draft',
    className: 'bg-[var(--pc-status-muted-bg)] text-[var(--pc-status-muted-fg)]',
    dotColor: CRM_LIGHT_TOKENS.textSecondary,
    iconName: 'file',
  },
  in_review: {
    label: 'In Review',
    className: 'bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.warning,
    iconName: 'clock',
  },
  approved: {
    label: 'Approved',
    className: 'bg-[var(--pc-primary-soft)] text-[var(--pc-primary-soft-fg)]',
    dotColor: CRM_LIGHT_TOKENS.primary,
    iconName: 'shield',
  },
  scheduled: {
    label: 'Scheduled',
    className: 'bg-[var(--pc-status-stone-bg)] text-[var(--pc-status-stone-fg)]',
    dotColor: CRM_LIGHT_TOKENS.text,
    iconName: 'clock',
  },
  published: {
    label: 'Published',
    className: 'bg-[var(--pc-status-stone-bg)] text-[var(--pc-status-stone-fg)]',
    dotColor: CRM_LIGHT_TOKENS.text,
    iconName: 'check',
  },
};
