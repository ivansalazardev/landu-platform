// En JavaScript a propósito: en TypeScript haría falta el compilador también en producción.
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // El título va siempre con la página, para todos los navegadores: si llega después, hay un momento sin título.
  htmlLimitedBots: /.*/,
  redirects: async () => [{ source: '/oportunidades', destination: '/licitaciones', permanent: true }],
};

export default nextConfig;
