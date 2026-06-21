import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: { domains: ['ipfs.io', 'cloudflare-ipfs.com'] },
};

export default nextConfig;
