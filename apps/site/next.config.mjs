// En JavaScript a propósito: en TypeScript haría falta el compilador también en producción.
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // El título va siempre con la página, para todos los navegadores: si llega después, hay un momento sin título.
  htmlLimitedBots: /.*/,
  // Los planes llegan por correo: en un buscador competirían con su propia página.
  headers: async () => [{ source: '/planes/:fichero*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }],
  redirects: async () => [{ source: '/oportunidades', destination: '/licitaciones', permanent: true }],
};

export default nextConfig;
