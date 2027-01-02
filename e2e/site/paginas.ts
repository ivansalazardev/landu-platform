/**
 * Todas las páginas de la web, con una dirección de ejemplo si llevan parámetros.
 * Una página nueva tiene que estar aquí: así se decide a propósito si se puede encontrar en buscadores.
 */
export const PUBLICAS: Record<string, string> = {
  '/': '/',
  '/hoja-ejemplo': '/hoja-ejemplo',
  '/soluciones': '/soluciones',
  '/soluciones/[solucion]': '/soluciones/pedidos-por-correo',
  '/licitaciones': '/licitaciones',
  '/licitaciones/[ficha]': '/licitaciones/prediccion-meteorologica-puerto-bilbao-21193131',
  '/proveedores': '/proveedores',
  '/aviso-legal': '/aviso-legal',
  '/privacidad': '/privacidad',
  '/condiciones': '/condiciones',
};

/** Datos de alguien o uso interno: nunca en buscadores ni en asistentes de IA. */
export const PRIVADAS: Record<string, string> = {
  '/hoja': '/hoja',
  '/plan': '/plan',
  '/panel': '/panel',
  '/panel/plataforma': '/panel/plataforma',
  '/condiciones-aceptadas/[dia]': '/condiciones-aceptadas/2027-01-02',
  '/entrar': '/entrar',
  '/conectar': '/conectar',
  // Mientras el registro esté cerrado. Al abrirlo, decidir si pasa a las públicas.
  '/registro': '/registro',
  '/zona/[[...ruta]]': '/zona/retos',
};
