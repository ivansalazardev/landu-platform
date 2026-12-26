import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // El título va siempre con la página, para todos los navegadores: si llega después, hay un momento sin título.
  htmlLimitedBots: /.*/,
  redirects: async () => [{ source: '/oportunidades', destination: '/licitaciones', permanent: true }],
};

export default nextConfig;
