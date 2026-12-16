import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mindwell/contracts', '@mindwell/content', '@mindwell/domain'],
};

export default nextConfig;
