import type { Config } from 'tailwindcss';
import preset from '../../packages/ui/tailwind.preset';

const config: Config = {
  presets: [preset as unknown as Config],
  content: ['./index.html', './src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
};

export default config;
