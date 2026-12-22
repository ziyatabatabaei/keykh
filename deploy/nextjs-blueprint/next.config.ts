import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'kk.keykhalie.ir',
        pathname: '/wp-content/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'keykhalie.ir',
        pathname: '/images/**',
      },
    ],
  },
};

export default nextConfig;
