export const RUTAS = {
  inicio: '/',
  calcular: '/#tu-reto',
  ejemplo: '/hoja-ejemplo',
  soluciones: '/soluciones',
  licitaciones: '/licitaciones',
  proveedores: '/proveedores',
  entrar: '/entrar',
  registro: '/registro',
  avisoLegal: '/aviso-legal',
  privacidad: '/privacidad',
  condiciones: '/condiciones',
  plan: '/plan',
  /** El token va tras la almohadilla para que no llegue a registros ni a otras webs. */
  hoja: '/hoja#',
} as const;

/** A mano en todas las páginas, también al entrar y dentro de la zona. */
export const LEGALES: [string, string][] = [
  ['Aviso legal', RUTAS.avisoLegal],
  ['Privacidad', RUTAS.privacidad],
  ['Condiciones de uso', RUTAS.condiciones],
];
