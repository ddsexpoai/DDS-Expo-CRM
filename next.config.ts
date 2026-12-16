import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // work files up to 4 MB are uploaded through server actions
    serverActions: { bodySizeLimit: '5mb' },
  },
};

export default nextConfig;
