import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    // work files up to 4 MB are uploaded through server actions
    serverActions: {
      bodySizeLimit: '5mb',
      allowedOrigins: ['*.run.app', 'localhost:3000', '127.0.0.1:3000'],
    },
  },
};

export default nextConfig;
