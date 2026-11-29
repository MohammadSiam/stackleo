import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  // Room for a 1 MB knowledge file plus the form around it
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
};

export default nextConfig;
