import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CRM_DARK_TOKENS,
  CRM_DENSITY_TOKENS,
  CRM_LIGHT_TOKENS,
  RADIUS_TOKENS,
  STAGE_COLORS,
  STATUS_COLORS,
  TYPOGRAPHY_TOKENS,
  WEB_LIGHT_TOKENS,
} from '../dist/tokens.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function formatTokenVars(t) {
  return [
    `  --pc-bg: ${t.bg};`,
    `  --pc-surface: ${t.surface};`,
    `  --pc-surface-muted: ${t.surfaceMuted};`,
    `  --pc-border: ${t.border};`,
    `  --pc-border-strong: ${t.borderStrong};`,
    `  --pc-text: ${t.text};`,
    `  --pc-text-secondary: ${t.textSecondary};`,
    `  --pc-text-muted: ${t.textMuted};`,
    `  --pc-primary: ${t.primary};`,
    `  --pc-primary-hover: ${t.primaryHover};`,
    `  --pc-primary-fg: ${t.primaryFg};`,
    `  --pc-primary-soft: ${t.primarySoft};`,
    `  --pc-primary-soft-fg: ${t.primarySoftFg};`,
    `  --pc-success: ${t.success};`,
    `  --pc-success-soft: ${t.successSoft};`,
    `  --pc-success-soft-fg: ${t.successSoftFg};`,
    `  --pc-warning: ${t.warning};`,
    `  --pc-warning-soft: ${t.warningSoft};`,
    `  --pc-warning-soft-fg: ${t.warningSoftFg};`,
    `  --pc-danger: ${t.danger};`,
    `  --pc-danger-soft: ${t.dangerSoft};`,
    `  --pc-danger-soft-fg: ${t.dangerSoftFg};`,
    `  --pc-info: ${t.info};`,
    `  --pc-info-soft: ${t.infoSoft};`,
    `  --pc-info-soft-fg: ${t.infoSoftFg};`,
    `  --pc-shadow-card: ${t.shadowCard};`,
    `  --pc-shadow-overlay: ${t.shadowOverlay};`,
  ].join('\n');
}

function formatStageAndStatusVars(stageMap, statusMap) {
  return [
    `  --pc-stage-new-bg: ${stageMap.new.bg};`,
    `  --pc-stage-new-fg: ${stageMap.new.fg};`,
    `  --pc-stage-contacted-bg: ${stageMap.contacted.bg};`,
    `  --pc-stage-contacted-fg: ${stageMap.contacted.fg};`,
    `  --pc-stage-qualified-bg: ${stageMap.qualified.bg};`,
    `  --pc-stage-qualified-fg: ${stageMap.qualified.fg};`,
    `  --pc-stage-visit-bg: ${stageMap.site_visit.bg};`,
    `  --pc-stage-visit-fg: ${stageMap.site_visit.fg};`,
    `  --pc-stage-negotiation-bg: ${stageMap.negotiation.bg};`,
    `  --pc-stage-negotiation-fg: ${stageMap.negotiation.fg};`,
    `  --pc-stage-booked-bg: ${stageMap.booked.bg};`,
    `  --pc-stage-booked-fg: ${stageMap.booked.fg};`,
    `  --pc-stage-lost-bg: ${stageMap.lost.bg};`,
    `  --pc-stage-lost-fg: ${stageMap.lost.fg};`,
    `  --pc-status-stone-bg: ${statusMap.stoneBg};`,
    `  --pc-status-stone-fg: ${statusMap.stoneFg};`,
    `  --pc-status-muted-bg: ${statusMap.mutedBg};`,
    `  --pc-status-muted-fg: ${statusMap.mutedFg};`,
  ].join('\n');
}

const css = `/* GENERATED FROM packages/ui/src/tokens.ts — DO NOT EDIT MANUALLY */
:root {
${formatTokenVars(CRM_LIGHT_TOKENS)}
  --pc-font-editorial: ${TYPOGRAPHY_TOKENS.editorial};
  --pc-font-sans: ${TYPOGRAPHY_TOKENS.sans};
  --pc-font-mono: ${TYPOGRAPHY_TOKENS.mono};
  --pc-radius-input: ${RADIUS_TOKENS.crmInput};
  --pc-radius-card: ${RADIUS_TOKENS.crmCard};
  --pc-row-h: ${CRM_DENSITY_TOKENS.rowHeight};
  --pc-row-compact-h: ${CRM_DENSITY_TOKENS.rowCompactHeight};
  --pc-row-twoline-h: ${CRM_DENSITY_TOKENS.rowTwoLineHeight};
  --pc-head-h: ${CRM_DENSITY_TOKENS.headHeight};
  --pc-ctl-h: ${CRM_DENSITY_TOKENS.ctlHeight};
  --pc-ctl-sm-h: ${CRM_DENSITY_TOKENS.ctlSmHeight};
  --pc-ctl-lg-h: ${CRM_DENSITY_TOKENS.ctlLgHeight};
  --pc-input-h: ${CRM_DENSITY_TOKENS.inputHeight};
  --pc-pill-h: ${CRM_DENSITY_TOKENS.pillHeight};
  --pc-card-p: ${CRM_DENSITY_TOKENS.cardPadding};
  --pc-page-p: ${CRM_DENSITY_TOKENS.pagePaddingDesktop};
  --pc-grid-gap: ${CRM_DENSITY_TOKENS.gridGap};
${formatStageAndStatusVars(STAGE_COLORS.light, STATUS_COLORS.light)}
}

[data-theme='dark'],
.dark {
  color-scheme: dark;
${formatTokenVars(CRM_DARK_TOKENS)}
${formatStageAndStatusVars(STAGE_COLORS.dark, STATUS_COLORS.dark)}
}

[data-theme='dark'] select,
.dark select {
  background-color: var(--pc-surface);
  color: var(--pc-text);
}

/* Public Website stays light-only with editorial proportions */
[data-surface='web'] {
${formatTokenVars(WEB_LIGHT_TOKENS)}
  --pc-radius-input: ${RADIUS_TOKENS.webInput};
  --pc-radius-card: ${RADIUS_TOKENS.webCard};
${formatStageAndStatusVars(STAGE_COLORS.light, STATUS_COLORS.light)}
  color: var(--pc-text);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background-color: var(--pc-bg);
  color: var(--pc-text);
  font-family: var(--pc-font-sans);
  font-size: ${TYPOGRAPHY_TOKENS.baseSizeCrm};
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

[data-surface='web'] body,
body[data-surface='web'] {
  font-size: ${TYPOGRAPHY_TOKENS.baseSizeWeb};
}

h1,
h2,
h3 {
  font-family: var(--pc-font-sans);
  font-weight: 600;
  letter-spacing: -0.012em;
  line-height: 1.25;
}

.font-editorial,
[data-surface='web'] h1,
[data-surface='web'] h2 {
  font-family: var(--pc-font-editorial);
  font-weight: 400;
  font-synthesis: none;
  letter-spacing: 0.012em;
  line-height: 1.14;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

:focus-visible {
  outline: 2px solid var(--pc-primary);
  outline-offset: 2px;
}

/* Enterprise CRM Density & Alignment Standard */
[data-surface='crm'] h1,
[data-surface='crm'] h2,
[data-surface='crm'] h3,
[data-surface='crm'] h4,
[data-surface='crm'] p {
  margin: 0;
}

.pc-crm-table {
  table-layout: fixed;
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
  line-height: 18px;
}

.pc-crm-table th {
  height: var(--pc-head-h);
  padding: 0 12px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  vertical-align: middle;
  background-color: var(--pc-surface-muted);
  border-bottom: 1px solid var(--pc-border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.pc-crm-table td {
  height: var(--pc-row-h);
  padding: 0 12px;
  font-size: 13px;
  line-height: 18px;
  vertical-align: middle;
  border-bottom: 1px solid var(--pc-border);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pc-crm-table[data-density='compact'] td {
  height: var(--pc-row-compact-h);
}

.pc-crm-table th:first-child,
.pc-crm-table td:first-child {
  padding-left: 16px;
}

.pc-crm-table th:last-child,
.pc-crm-table td:last-child {
  padding-right: 16px;
}
`;

const tailwindPreset = `/* GENERATED FROM packages/ui/src/tokens.ts — DO NOT EDIT MANUALLY */
const preset = {
  darkMode: ['class', '[data-theme="dark"]'] as const,
  theme: {
    extend: {
      colors: {
        pc: {
          bg: 'var(--pc-bg)',
          surface: 'var(--pc-surface)',
          muted: 'var(--pc-surface-muted)',
          border: 'var(--pc-border)',
          borderStrong: 'var(--pc-border-strong)',
          text: 'var(--pc-text)',
          textSecondary: 'var(--pc-text-secondary)',
          textMuted: 'var(--pc-text-muted)',
          primary: 'var(--pc-primary)',
          primaryHover: 'var(--pc-primary-hover)',
          success: 'var(--pc-success)',
          warning: 'var(--pc-warning)',
          danger: 'var(--pc-danger)',
          info: 'var(--pc-info)',
        },
      },
      borderRadius: {
        input: 'var(--pc-radius-input)',
        card: 'var(--pc-radius-card)',
      },
      fontFamily: {
        editorial: ['var(--pc-font-editorial)'],
        sans: ['var(--pc-font-sans)'],
        mono: ['var(--pc-font-mono)'],
      },
    },
  },
};

export default preset;
`;

writeFileSync(resolve(rootDir, 'src/tokens.css'), css, 'utf8');
writeFileSync(resolve(rootDir, 'tailwind.preset.ts'), tailwindPreset, 'utf8');
console.log('Generated src/tokens.css and tailwind.preset.ts from src/tokens.ts');
