import type { AyudaHoja } from '@landu/contracts';

interface Ayuda {
  nombre: string;
  /** Vacío significa toda España. */
  provincias: string[];
  nota: string;
  enlace: string;
  /** Falso si lo que se sabe viene de webs que no son del organismo que da la ayuda. */
  confirmada: boolean;
  /** La convocatoria se dirige a empresas industriales. */
  soloIndustria?: true;
  /** Último día para solicitarla, AAAA-MM-DD. Después deja de sugerirse. */
  cierra?: string;
}

/** Día en el que se revisó toda la lista. Conviene hacerlo cada semana. */
const COMPROBADA = '2026-12-26';
const EUSKADI = ['Álava', 'Bizkaia', 'Gipuzkoa'];
const CALENDARIO = 'https://millennialsconsulting.es/calendario-ayudas-digitalizacion-2027/';
const SIN_DETALLE = 'Falta por confirmar cuánto cubre, qué exige y si se puede firmar antes de solicitarla.';
const FIRMA_DESPUES = 'No se puede firmar con el proveedor antes de solicitarla.';

/**
 * Ayudas revisadas a mano: abiertas, con fecha o previstas. Las cerradas no se incluyen.
 * Sin revisar: Andalucía, Asturias, Canarias, Extremadura y Murcia. Castilla y León, solo en parte.
 */
export const AYUDAS: Ayuda[] = [
  {
    nombre: 'Digitalización de pymes industriales (Madrid)',
    provincias: ['Madrid'],
    nota: `Del 10 al 35 % de la inversión, con un mínimo de 60.000 €. Abre el 1 de enero de 2027 y cierra al agotarse los fondos o, como máximo, el 15 de septiembre. ${FIRMA_DESPUES}`,
    enlace: 'https://www.comunidad.madrid/industria/ayudas-pymes-digitalizacion-industrial',
    confirmada: true,
    soloIndustria: true,
    cierra: '2027-09-15',
  },
  {
    nombre: 'Adelante Digitalización, industria (Castilla-La Mancha)',
    provincias: ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'],
    nota: `El 50 % en pequeñas y el 40 % en medianas, hasta 120.000 € y desde 15.000 € de inversión. Cierra el 20 de enero de 2027. ${FIRMA_DESPUES}`,
    enlace:
      'https://deducible.es/actualidad/adelante-digitaliza-2026-en-castilla-la-mancha-ayudas-de-hasta-120-000-e-para-impulsar-tu-pyme/',
    confirmada: false,
    soloIndustria: true,
    cierra: '2027-01-20',
  },
  {
    nombre: 'PAIP, línea TDI-FEDER (Aragón)',
    provincias: ['Huesca', 'Teruel', 'Zaragoza'],
    nota: 'Para industria digital. Cierra el 15 de enero de 2027. Falta por confirmar cuánto cubre y si se puede firmar antes de solicitarla.',
    enlace:
      'https://www.aragon.es/tramitador/-/tramite/ayudas-industria-digital-integradora-sostenible-marco-programa-ayudas-industria-pyme-aragon-paip/convocatoria-2027-linea-tdi-feder',
    confirmada: true,
    soloIndustria: true,
    cierra: '2027-01-15',
  },
  {
    nombre: 'Modernización industrial (Illes Balears)',
    provincias: ['Illes Balears'],
    nota: 'Del 18 de enero al 18 de febrero de 2027. Falta por confirmar cuánto cubre y si se puede firmar antes de solicitarla.',
    enlace: CALENDARIO,
    confirmada: false,
    soloIndustria: true,
    cierra: '2027-02-18',
  },
  {
    nombre: 'IA360 (IGAPE, Galicia)',
    provincias: ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'],
    nota: `Inteligencia artificial para pymes: el 50 %, de 30.000 a 100.000 €. No está claro que haya convocatoria en 2027. ${FIRMA_DESPUES}`,
    enlace:
      'https://www.obz.es/subvencion/ia360-ig408m-2027-galicia-igape-inteligencia-artificial-ayuda-subvencion',
    confirmada: false,
  },
  {
    nombre: 'Álava Innova, Descarboniza 2027',
    provincias: ['Álava'],
    nota: 'Incluye digitalización: del 20 al 40 %, hasta 50.000 €. Del 1 de enero al 19 de marzo de 2027. Falta por confirmar si se puede firmar antes de solicitarla.',
    enlace: 'https://fandit.es/blog/subvenciones-semana-2026-12-22/',
    confirmada: false,
    cierra: '2027-03-19',
  },
  {
    nombre: 'BidaIA (SPRI, Euskadi)',
    provincias: EUSKADI,
    nota: 'Diagnóstico y formación en inteligencia artificial para pymes industriales vascas. No es dinero. Talleres el 22 y el 29 de enero y el 5 de febrero de 2027.',
    enlace: 'https://www.spri.eus/es/ayudas/bidaia/',
    confirmada: true,
    soloIndustria: true,
  },
  {
    nombre: 'Hazitek (Gobierno Vasco)',
    provincias: EUSKADI,
    nota: 'I+D, para proyectos de al menos 100.000 € al año. La convocatoria de 2027 no está publicada; en la de 2026 no se podía firmar antes de solicitarla.',
    enlace: 'https://www.spri.eus/es/ayudas/hazitek/',
    confirmada: true,
  },
  {
    nombre: 'Inteligencia artificial en pymes industriales (SPRI, Euskadi)',
    provincias: EUSKADI,
    nota: 'En 2026 cubrió el 60 %, hasta 100.000 €. La convocatoria de 2027 no está publicada.',
    enlace: 'https://www.hiberusbooster.com/guias/ayudas-spri-inteligencia-artificial-2026/',
    confirmada: false,
    soloIndustria: true,
  },
  {
    nombre: 'Fomento de la empresa digital (Navarra)',
    provincias: ['Navarra'],
    nota: 'Hasta 15.000 o 30.000 €, según la modalidad. Prevista, sin fecha. En 2026 el proyecto debía estar terminado y pagado al solicitarla.',
    enlace:
      'https://industrytalks.es/navarra-invierte-415-millones-de-euros-en-una-nueva-convocatoria-para-impulsar-la-digitalizacion-de-las-pymes/',
    confirmada: false,
  },
  {
    nombre: 'Bono IA (Estado)',
    provincias: [],
    nota: 'Anunciado para 2027, con un piloto en el primer semestre. Todavía sin convocatoria, importe por empresa ni requisitos.',
    enlace:
      'https://www.lamoncloa.gob.es/presidente/actividades/Documents/2026/20260920%20Plan%20IA360.pdf',
    confirmada: true,
  },
  {
    nombre: 'Mi primer proyecto CDTI (Estado)',
    provincias: [],
    nota: `I+D de 175.000 a 350.000 €, para quien solicita por primera vez. Sobre todo préstamo. Abre a mediados de enero y cierra el 30 de junio de 2027 o al llegar a 100 solicitudes. ${FIRMA_DESPUES}`,
    enlace:
      'https://elreferente.es/actualidad/el-cdti-innovacion-simplifica-el-acceso-a-la-financiacion-de-la-id-para-las-pymes-que-solicitan-apoyo-por-primera-vez/',
    confirmada: false,
    cierra: '2027-06-30',
  },
  {
    nombre: 'Proyectos de I+D (CDTI, Estado)',
    provincias: [],
    nota: `Desarrollo propio desde 175.000 €. Sobre todo préstamo. Importes de la ficha oficial de 2025. ${FIRMA_DESPUES}`,
    enlace: 'https://www.cdti.es/sites/default/files/2025-03/proyectos_de_id.pdf',
    confirmada: true,
  },
  {
    nombre: 'Línea directa de innovación (CDTI, Estado)',
    provincias: [],
    nota: `Préstamo de hasta el 75 %, para proyectos desde 175.000 €. No se devuelve entre el 7 y el 10 %. ${FIRMA_DESPUES}`,
    enlace: 'https://www.cdti.es/sites/default/files/2026-09/3._lic_2026_07.pdf',
    confirmada: true,
  },
  // De un calendario de una consultora, que no da importes ni requisitos.
  {
    nombre: 'Bono PYME (Castilla-La Mancha)',
    provincias: ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'],
    nota: `Abierta hasta el 30 de junio de 2027 o hasta agotar los fondos. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
    cierra: '2027-06-30',
  },
  {
    nombre: 'Digitalización básica para microempresas (Castilla y León)',
    provincias: ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'],
    nota: `Abierta hasta el 15 de febrero de 2027. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
    cierra: '2027-02-15',
  },
  {
    nombre: 'Cheque Digitalización (ADER, La Rioja)',
    provincias: ['La Rioja'],
    nota: `Abierta hasta el 12 de febrero de 2027. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
    cierra: '2027-02-12',
  },
  {
    nombre: 'Programa III para pymes (Illes Balears)',
    provincias: ['Illes Balears'],
    nota: `Del 22 de enero al 15 de febrero de 2027. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
    cierra: '2027-02-15',
  },
  {
    nombre: 'Crecimiento de autónomos y microempresas (Madrid)',
    provincias: ['Madrid'],
    nota: `Del 1 al 31 de enero de 2027. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
    cierra: '2027-01-31',
  },
  {
    nombre: 'Cheque Innovación (Madrid)',
    provincias: ['Madrid'],
    nota: `Abierta todo el año. ${SIN_DETALLE}`,
    enlace: CALENDARIO,
    confirmada: false,
  },
];

export const SIN_CONFIRMAR = 'Sin confirmar en fuente oficial.';

type Sugerida = AyudaHoja & { confirmada: boolean; soloIndustria: boolean };

/**
 * Las que podrían encajar por zona y sector y no han cerrado. Sin sector contestado
 * salen también las de industria. `hoy`: AAAA-MM-DD.
 */
export function ayudasPara(provincia: string, sector: string, hoy: string): Sugerida[] {
  return AYUDAS.filter((a) => a.provincias.length === 0 || a.provincias.includes(provincia))
    .filter((a) => !a.soloIndustria || sector === '' || sector === 'industria')
    .filter((a) => !a.cierra || a.cierra >= hoy)
    .map((a) => ({
      nombre: a.nombre,
      // La marca va en el texto para que también la vea el cliente.
      nota: a.confirmada ? a.nota : `${a.nota} ${SIN_CONFIRMAR}`,
      enlace: a.enlace,
      comprobada: COMPROBADA,
      confirmada: a.confirmada,
      soloIndustria: a.soloIndustria ?? false,
    }));
}
