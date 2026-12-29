import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['@propcrm/ui', '@propcrm/types', '@propcrm/api-client'],
};

export default nextConfig;
