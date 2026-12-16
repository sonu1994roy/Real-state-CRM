/* GENERATED FROM packages/ui/src/tokens.ts — DO NOT EDIT MANUALLY */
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
