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
    "'Instrument Serif', 'Playfair Display', 'Noto Serif Devanagari', 'Noto Serif Bengali', Georgia, serif",
  sans: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', 'Noto Sans Bengali', ui-sans-serif, system-ui, -apple-system, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  baseSizeCrm: '14px',
  baseSizeWeb: '16px',
} as const;

export const RADIUS_TOKENS = {
  crmInput: '6px',
  crmCard: '8px',
  webInput: '6px',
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

/** CRM Light Mode — Quiet Architectural Luxury (High-density operational palette) */
export const CRM_LIGHT_TOKENS: SurfaceTokenSet = {
  bg: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#EFECE6',
  border: '#E7E5E4',
  borderStrong: '#D6D3D1',
  text: '#18181B',
  textSecondary: '#57534E',
  textMuted: '#5C5752',
  primary: '#9A3412',
  primaryHover: '#7C2D12',
  primaryFg: '#FFFFFF',
  primarySoft: '#FFEDD5',
  primarySoftFg: '#7C2D12',
  success: '#14532D',
  successSoft: '#DCFCE7',
  successSoftFg: '#14532D',
  warning: '#CA8A04',
  warningSoft: '#FEF9C3',
  warningSoftFg: '#854D0E',
  danger: '#991B1B',
  dangerSoft: '#FEE2E2',
  dangerSoftFg: '#991B1B',
  info: '#44403C',
  infoSoft: '#F5F5F4',
  infoSoftFg: '#292524',
  shadowCard: 'none',
  shadowOverlay: '0 12px 28px -6px rgb(24 24 27 / 0.14)',
};

/** CRM Dark Mode — Warm Charcoal Architectural Night */
export const CRM_DARK_TOKENS: SurfaceTokenSet = {
  bg: '#141210',
  surface: '#1C1917',
  surfaceMuted: '#292524',
  border: '#2E2A27',
  borderStrong: '#44403C',
  text: '#FAFAF9',
  textSecondary: '#D6D3D1',
  textMuted: '#A8A29E',
  primary: '#D97706',
  primaryHover: '#F59E0B',
  primaryFg: '#18181B',
  primarySoft: '#431407',
  primarySoftFg: '#FED7AA',
  success: '#4ADE80',
  successSoft: '#14532D',
  successSoftFg: '#DCFCE7',
  warning: '#EAB308',
  warningSoft: '#422006',
  warningSoftFg: '#FEF08A',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  dangerSoftFg: '#FECACA',
  info: '#D6D3D1',
  infoSoft: '#292524',
  infoSoftFg: '#E7E5E4',
  shadowCard: 'none',
  shadowOverlay: '0 16px 36px -6px rgb(0 0 0 / 0.55)',
};

/** Public Website Light-Only Token Set — Editorial Architectural Magazine */
export const WEB_LIGHT_TOKENS: SurfaceTokenSet = {
  ...CRM_LIGHT_TOKENS,
  primary: '#9A3412',
  primaryHover: '#7C2D12',
  primaryFg: '#FFFFFF',
  primarySoft: '#FFEDD5',
  primarySoftFg: '#7C2D12',
};

export const STAGE_COLORS = {
  light: {
    new: { bg: '#F5F5F4', fg: '#292524', dot: '#57534E' },
    contacted: { bg: '#FEF3C7', fg: '#78350F', dot: '#D97706' },
    qualified: { bg: '#FFEDD5', fg: '#9A3412', dot: '#C2410C' },
    site_visit: { bg: '#E7E5E4', fg: '#18181B', dot: '#B45309' },
    negotiation: { bg: '#FEF9C3', fg: '#854D0E', dot: '#CA8A04' },
    booked: { bg: '#FFEDD5', fg: '#7C2D12', dot: '#9A3412' },
    lost: { bg: '#F5F5F4', fg: '#57534E', dot: '#78716C' },
  },
  dark: {
    new: { bg: '#292524', fg: '#E7E5E4', dot: '#A8A29E' },
    contacted: { bg: '#451A03', fg: '#FDE68A', dot: '#F59E0B' },
    qualified: { bg: '#431407', fg: '#FED7AA', dot: '#EA580C' },
    site_visit: { bg: '#292524', fg: '#FAFAF9', dot: '#D97706' },
    negotiation: { bg: '#422006', fg: '#FEF08A', dot: '#EAB308' },
    booked: { bg: '#431407', fg: '#FED7AA', dot: '#D97706' },
    lost: { bg: '#292524', fg: '#A8A29E', dot: '#78716C' },
  },
} as const;

export const STATUS_COLORS = {
  light: {
    emeraldBg: '#DCFCE7',
    emeraldFg: '#14532D',
    ochreBg: '#FEF9C3',
    ochreFg: '#854D0E',
    bronzeBg: '#FFEDD5',
    bronzeFg: '#7C2D12',
    stoneBg: '#E7E5E4',
    stoneFg: '#18181B',
    mutedBg: '#F5F5F4',
    mutedFg: '#44403C',
    dangerBg: '#FEE2E2',
    dangerFg: '#991B1B',
  },
  dark: {
    emeraldBg: '#14532D',
    emeraldFg: '#DCFCE7',
    ochreBg: '#422006',
    ochreFg: '#FEF08A',
    bronzeBg: '#431407',
    bronzeFg: '#FED7AA',
    stoneBg: '#292524',
    stoneFg: '#FAFAF9',
    mutedBg: '#292524',
    mutedFg: '#D6D3D1',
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
