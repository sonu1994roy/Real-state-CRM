import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@propcrm/ui', '@propcrm/types', '@propcrm/api-client'],
};

export default nextConfig;
