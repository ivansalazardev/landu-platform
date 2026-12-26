/**
 * Todas las páginas de la web, con una dirección de ejemplo si llevan parámetros.
 * Una página nueva tiene que estar aquí: así se decide a propósito si se puede encontrar en buscadores.
 */
export const PUBLICAS: Record<string, string> = {
  '/': '/',
  '/hoja-ejemplo': '/hoja-ejemplo',
  '/oportunidades': '/oportunidades',
};

/** Datos de alguien o uso interno: nunca en buscadores ni en asistentes de IA. */
export const PRIVADAS: Record<string, string> = {
  '/hoja': '/hoja',
  '/panel': '/panel',
};
