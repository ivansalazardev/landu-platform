import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  redirects: async () => [{ source: '/oportunidades', destination: '/licitaciones', permanent: true }],
};

export default nextConfig;
