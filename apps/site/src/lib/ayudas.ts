import type { AyudaHoja } from '@landu/contracts';

interface Ayuda {
  nombre: string;
  /** Vacío significa toda España. */
  provincias: string[];
  nota: string;
  enlace: string;
  /** Falso si lo que se sabe viene de webs que no son del organismo que da la ayuda. */
  confirmada: boolean;
  /** La convocatoria se dirige solo a empresas de este sector. */
  soloSector?: 'industria' | 'comercio';
  /** Último día para solicitarla, AAAA-MM-DD. Después deja de sugerirse. */
  cierra?: string;
  /** Por qué no sirve para un proyecto nuevo. Se antepone a la nota. */
  aviso?: keyof typeof AVISOS;
  /** Día en el que se comprobó por última vez, AAAA-MM-DD. */
  comprobada: string;
}

const EN_DICIEMBRE_26 = '2026-12-26';
const EN_DICIEMBRE_31 = '2026-12-31';
const ANDALUCIA = ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'];
const CANARIAS = ['Las Palmas', 'Santa Cruz de Tenerife'];
const CASTILLA_LA_MANCHA = ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'];
const CASTILLA_Y_LEON = [
  'Ávila',
  'Burgos',
  'León',
  'Palencia',
  'Salamanca',
  'Segovia',
  'Soria',
  'Valladolid',
  'Zamora',
];
const EXTREMADURA = ['Badajoz', 'Cáceres'];
const EUSKADI = ['Álava', 'Bizkaia', 'Gipuzkoa'];
const FIRMA_DESPUES = 'No se puede firmar con el proveedor antes de solicitarla.';
const FIRMA_SIN_CONFIRMAR = 'Falta por confirmar si se puede firmar antes de solicitarla.';
const AVISOS = {
  /** La última edición ha cerrado y la siguiente no está publicada. */
  cerrada: 'Ahora no se puede pedir: no hay convocatoria de 2027 publicada.',
  ya_pagado: 'Solo para gastos hechos y pagados en 2026: no sirve para un proyecto nuevo.',
};
/**
 * Ayudas revisadas a mano: abiertas, con fecha, previstas o que suelen repetirse cada año.
 * Las que ahora no se pueden pedir llevan aviso. Conviene revisarlas cada semana.
 */
export const AYUDAS: Ayuda[] = [
  {
    nombre: 'Digitalización de pymes industriales (Madrid)',
    provincias: ['Madrid'],
    nota: `Del 10 al 35 % de la inversión, con un mínimo de 60.000 €. Abre el 1 de enero de 2027 y cierra al agotarse los fondos o, como máximo, el 15 de septiembre. ${FIRMA_DESPUES}`,
    enlace: 'https://www.comunidad.madrid/industria/ayudas-pymes-digitalizacion-industrial',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
    soloSector: 'industria',
    cierra: '2027-09-15',
  },
  {
    nombre: 'Adelante Digitalización, industria (Castilla-La Mancha)',
    provincias: CASTILLA_LA_MANCHA,
    nota: `El 50 % en pequeñas y el 40 % en medianas, hasta 120.000 € y desde 15.000 € de inversión. Cierra el 20 de enero de 2027. ${FIRMA_DESPUES}`,
    enlace: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/941478',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'industria',
    cierra: '2027-01-20',
  },
  {
    nombre: 'PAIP, línea TDI-FEDER (Aragón)',
    provincias: ['Huesca', 'Teruel', 'Zaragoza'],
    nota: 'Para industria digital. Cierra el 15 de enero de 2027. Falta por confirmar cuánto cubre y si se puede firmar antes de solicitarla.',
    enlace:
      'https://www.aragon.es/tramitador/-/tramite/ayudas-industria-digital-integradora-sostenible-marco-programa-ayudas-industria-pyme-aragon-paip/convocatoria-2027-linea-tdi-feder',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
    soloSector: 'industria',
    cierra: '2027-01-15',
  },
  {
    nombre: 'Modernización industrial (Illes Balears)',
    provincias: ['Illes Balears'],
    nota: 'El 50 % de la inversión digital y el 60 % en diseño e innovación, hasta 150.000 € en Mallorca, 175.000 € en Menorca e Ibiza y 200.000 € en Formentera. Del 18 de enero al 18 de febrero de 2027. Sirve para inversiones pagadas entre el 25 de septiembre de 2026 y el 30 de septiembre de 2027.',
    enlace: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/948708',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'industria',
    cierra: '2027-02-18',
  },
  {
    nombre: 'IA360 (IGAPE, Galicia)',
    provincias: ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'],
    nota: `Inteligencia artificial para pymes: el 50 %, de 30.000 a 100.000 €. No está claro que haya convocatoria en 2027. ${FIRMA_DESPUES}`,
    enlace: 'https://www.obz.es/subvencion/ia360-ig408m-2027-galicia-igape-inteligencia-artificial-ayuda-subvencion',
    confirmada: false,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Álava Innova, Digitaliza y Descarboniza 2027',
    provincias: ['Álava'],
    nota: `Digitalización, innovación y descarbonización. Del 1 de enero al 19 de marzo de 2027. En 2026 cubrió del 20 al 40 %, hasta 50.000 €, o 60.000 € con la puntuación más alta; los importes de 2027 están por confirmar. ${FIRMA_SIN_CONFIRMAR}`,
    enlace: 'https://egoitza.araba.eus/es/inicio/tramites/fitxa/01021005',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-03-19',
  },
  {
    nombre: 'BidaIA (SPRI, Euskadi)',
    provincias: EUSKADI,
    nota: 'Diagnóstico y formación en inteligencia artificial para pymes industriales vascas. No es dinero. Talleres el 22 y el 29 de enero y el 5 de febrero de 2027.',
    enlace: 'https://www.spri.eus/es/ayudas/bidaia/',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
    soloSector: 'industria',
  },
  {
    nombre: 'Hazitek (Gobierno Vasco)',
    provincias: EUSKADI,
    nota: 'I+D, para proyectos de al menos 100.000 € al año. La convocatoria de 2027 no está publicada; en la de 2026 no se podía firmar antes de solicitarla.',
    enlace: 'https://www.spri.eus/es/ayudas/hazitek/',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Inteligencia artificial en pymes industriales (SPRI, Euskadi)',
    provincias: EUSKADI,
    nota: 'En 2026 cubrió el 60 %, hasta 100.000 €. La convocatoria de 2027 no está publicada.',
    enlace: 'https://www.hiberusbooster.com/guias/ayudas-spri-inteligencia-artificial-2026/',
    confirmada: false,
    comprobada: EN_DICIEMBRE_26,
    soloSector: 'industria',
  },
  {
    nombre: 'Fomento de la empresa digital (Navarra)',
    provincias: ['Navarra'],
    nota: 'Hasta 15.000 o 30.000 €, según la modalidad. Prevista, sin fecha. En 2026 el proyecto debía estar terminado y pagado al solicitarla.',
    enlace:
      'https://industrytalks.es/navarra-invierte-415-millones-de-euros-en-una-nueva-convocatoria-para-impulsar-la-digitalizacion-de-las-pymes/',
    confirmada: false,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Bono IA (Estado)',
    provincias: [],
    nota: 'Anunciado para 2027, con un piloto en el primer semestre. Todavía sin convocatoria, importe por empresa ni requisitos.',
    enlace: 'https://www.lamoncloa.gob.es/presidente/actividades/Documents/2026/20260920%20Plan%20IA360.pdf',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Mi primer proyecto CDTI (Estado)',
    provincias: [],
    nota: `I+D de 175.000 a 350.000 €, para quien solicita por primera vez. Sobre todo préstamo. Abre a mediados de enero y cierra el 30 de junio de 2027 o al llegar a 100 solicitudes. ${FIRMA_DESPUES}`,
    enlace:
      'https://elreferente.es/actualidad/el-cdti-innovacion-simplifica-el-acceso-a-la-financiacion-de-la-id-para-las-pymes-que-solicitan-apoyo-por-primera-vez/',
    confirmada: false,
    comprobada: EN_DICIEMBRE_26,
    cierra: '2027-06-30',
  },
  {
    nombre: 'Proyectos de I+D (CDTI, Estado)',
    provincias: [],
    nota: `Desarrollo propio desde 175.000 €. Sobre todo préstamo. Importes de la ficha oficial de 2025. ${FIRMA_DESPUES}`,
    enlace: 'https://www.cdti.es/sites/default/files/2025-03/proyectos_de_id.pdf',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Línea directa de innovación (CDTI, Estado)',
    provincias: [],
    nota: `Préstamo de hasta el 75 %, para proyectos desde 175.000 €. No se devuelve entre el 7 y el 10 %. ${FIRMA_DESPUES}`,
    enlace: 'https://www.cdti.es/sites/default/files/2026-09/3._lic_2026_07.pdf',
    confirmada: true,
    comprobada: EN_DICIEMBRE_26,
  },
  {
    nombre: 'Bono Crecimiento Pyme (Castilla-La Mancha)',
    provincias: CASTILLA_LA_MANCHA,
    nota: 'Automatización, un primer caso de inteligencia artificial y ciberseguridad, entre otros servicios. El 60 u 80 % según puntuación, hasta 12.000 € por actuación y 60.000 € por empresa. Las fábricas no pueden pedir la parte digital. Hasta el 30 de junio de 2027. El trabajo no puede estar terminado al solicitarla.',
    enlace: 'https://adelante-empresas.castillalamancha.es/adelante/bono-crecimiento-pyme',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-06-30',
  },
  {
    nombre: 'Cheque de Innovación, digitalización (ADER, La Rioja)',
    provincias: ['La Rioja'],
    nota: 'El 50 %, o el 70 % en ciberseguridad, sobre un gasto de 3.000 a 20.000 €. No admite comercio minorista. Hasta el 12 de febrero de 2027.',
    enlace: 'https://www.ader.es/ayudas/ayudas-por-areas/innovacion/chd-cheques-de-innovacion-digitalizacion/',
    aviso: 'ya_pagado',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-02-12',
  },
  {
    nombre: 'Digitalización para pymes, Programa III (Illes Balears)',
    provincias: ['Illes Balears'],
    nota: 'Hasta el 100 % del gasto, entre 1.800 y 6.000 €. No admite comercio. Del 22 de enero al 15 de febrero de 2027. Solo cuentan los gastos desde que se presenta la solicitud.',
    enlace: 'https://www.caib.es/seucaib/ca/201/empreses/tramites/tramite/6064112',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-02-15',
  },
  {
    nombre: 'Crecimiento de autónomos y microempresas (Madrid)',
    provincias: ['Madrid'],
    nota: 'El 50 % de un plan de expansión, que puede incluir software, hasta 140.000 €, o 150.000 € en municipios pequeños. Hasta 9 trabajadores, tres años de antigüedad y aumentar la plantilla. Del 1 al 31 de enero de 2027. El plan puede haber empezado hasta 12 meses antes.',
    enlace: 'https://sede.comunidad.madrid/ayudas-becas-subvenciones/crecimiento-autonomos-microempresas',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-01-31',
  },
  {
    nombre: 'Cheque Innovación (Madrid)',
    provincias: ['Madrid'],
    nota: `El 80 % de servicios de innovación, hasta 60.000 €. Abierta todo el año. Por encima de 15.000 € pide tres ofertas antes de comprometer el gasto. ${FIRMA_SIN_CONFIRMAR}`,
    enlace: 'https://sede.comunidad.madrid/ayudas-becas-subvenciones/cheque-innovacion-pymes',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  // Castilla y León
  {
    nombre: 'I+D en tecnologías fundamentales (León y Palencia)',
    provincias: ['León', 'Palencia'],
    nota: `Hasta el 80 % en pymes. Proyectos desde 20.000 € para una pyme y desde 200.000 € para una gran empresa. Abierta hasta el 30 de junio de 2028, salvo cierre anticipado. ${FIRMA_SIN_CONFIRMAR}`,
    enlace:
      'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1284933058677/Ayuda012/1285649037264/Propuesta',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2028-06-30',
  },
  {
    nombre: 'Proyectos de I+D (Castilla y León)',
    provincias: CASTILLA_Y_LEON,
    nota: `Hasta el 80 %, para proyectos de pymes de 20.000 a 500.000 €. Sin fecha de cierre: dura hasta que se publique el cierre u otra convocatoria. Conviene confirmar que sigue abierta. ${FIRMA_SIN_CONFIRMAR}`,
    enlace:
      'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1251181050732/Ayuda012/1285324637348/Propuesta',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Planes estratégicos de I+D (Castilla y León)',
    provincias: CASTILLA_Y_LEON,
    nota: `Hasta el 70 %, para planes desde 1.000.000 € en pymes y 1.500.000 € en grandes empresas. Abierta hasta que se publique el cierre. ${FIRMA_DESPUES}`,
    enlace:
      'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1251181077932/Ayuda012/1285573366973/Propuesta',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Digitalización básica para microempresas (Castilla y León)',
    provincias: CASTILLA_Y_LEON,
    nota: 'De 1.200 a 1.800 €, según el gasto, con un mínimo de 1.500 €. Hasta el 15 de febrero de 2027.',
    enlace:
      'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1251181050732/Ayuda012/1285693554264/Propuesta',
    aviso: 'ya_pagado',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-02-15',
  },
  {
    nombre: 'Industria 4.0 (Castilla y León)',
    provincias: CASTILLA_Y_LEON,
    nota: 'La de 2026 cerró el 25 de mayo: el 65 o 75 %, hasta 150.000 €, solo para gastos posteriores a la solicitud.',
    enlace:
      'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1251181050732/Ayuda012/1285632775757/Propuesta',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'industria',
  },
  // Andalucía
  {
    nombre: 'I+D empresarial, segunda convocatoria (Andalucía TRADE)',
    provincias: ANDALUCIA,
    nota: `Para pymes; una gran empresa, solo junto a una pyme. Proyectos desde 30.000 €, con un máximo de 1.000.000 € de ayuda. Se abre al tercer día hábil de publicarse el extracto en el BOJA y cierra el 30 de noviembre de 2027 o al agotarse 16,5 millones de euros. En la anterior cubría hasta el 50 %. ${FIRMA_DESPUES}`,
    enlace: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/952902',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-11-30',
  },
  {
    nombre: 'Transformación digital, Industria 5.0 (Andalucía TRADE)',
    provincias: ANDALUCIA,
    nota: 'Anunciada con 32,5 millones de euros. Todavía sin bases, fecha ni importe por empresa.',
    enlace: 'https://factorydea.es/ayudas-trade-transformacion-digital-industria-andalucia/',
    confirmada: false,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'industria',
  },
  // Asturias
  {
    nombre: 'Transformación digital (Sekuens, Asturias)',
    provincias: ['Asturias'],
    nota: 'La de 2026 cerró el 5 de mayo: hasta el 50 %, para proyectos de 10.000 a 175.000 €. Había que solicitarla antes de empezar.',
    enlace:
      'https://www.idepa.es/detalle-ayuda/-/asset_publisher/EorU9gEBOv3g/content/ayuda-sekuens-programa-de-ayuda-a-la-transformacion-digital-atd-',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Cheques de innovación (Sekuens, Asturias)',
    provincias: ['Asturias'],
    nota: 'La de 2026 cerró el 30 de abril: para pymes, hasta 7.500 € en asesoramiento tecnológico y 5.000 € en digitalización. Había que solicitarla antes de empezar.',
    enlace:
      'https://www.idepa.es/detalle-ayuda/-/asset_publisher/EorU9gEBOv3g/content/ayuda-sekuens-ayudas-a-empresas-del-principado-de-asturias-en-el-marco-del-programa-cheques-de-innovacion-y-desarrollo-empresarial',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Proyectos de I+D (Sekuens, Asturias)',
    provincias: ['Asturias'],
    nota: 'La de 2026 cerró el 25 de junio: del 25 al 60 % según tamaño y tipo, para proyectos desde 20.000 €. Había que solicitarla antes de empezar.',
    enlace:
      'https://www.idepa.es/centros-de-i-d-i-empresariales/presentacion/-/asset_publisher/fz4YsglGlCqH/content/ayuda-sekuens-subvenciones-dirigidas-a-la-ejecucion-de-proyectos-de-i-d-en-el-principado-de-asturias-pid-',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  // Canarias
  {
    nombre: 'Digitalización de empresas (Canarias)',
    provincias: CANARIAS,
    nota: 'La de 2026 cerró el 21 de abril: el 100 %, de 5.000 a 25.000 €, para empresas con más de tres años y al menos una persona en plantilla.',
    enlace: 'https://sede.gobiernodecanarias.org/sede/tramites/10206',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Industria 4.0 (Canarias)',
    provincias: CANARIAS,
    nota: 'La de 2026 cerró el 10 de diciembre: el 70 % en pequeñas, el 60 % en medianas y el 50 % en grandes.',
    enlace: 'https://sede.gobiernodecanarias.org/sede/tramites/10819',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'industria',
  },
  // Extremadura
  {
    nombre: 'Mejora digital del comercio minorista (Extremadura)',
    provincias: EXTREMADURA,
    nota: 'El 60 %, o el 75 % en localidades de menos de 5.000 habitantes, hasta 30.000 € por establecimiento. Solo comercio al por menor. Hasta el 30 de abril de 2027, con todo pagado antes del 31 de julio. Solo cuentan los gastos desde el día de la solicitud.',
    enlace: 'https://doe.juntaex.es/pdfs/doe/2026/2490o/26063373.pdf',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    soloSector: 'comercio',
    cierra: '2027-04-30',
  },
  {
    nombre: 'Implantación de inteligencia artificial (Extremadura)',
    provincias: EXTREMADURA,
    nota: 'En 2026 cubrió el 85 %, hasta 100.000 €, y el plazo ya terminó.',
    enlace: 'https://www.extremaduraavante.es/wp-content/uploads/2026/01/F_Ayudas-implantacion-IA.pdf',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Digitalización de pymes (Extremadura)',
    provincias: EXTREMADURA,
    nota: 'La de 2026 cerró el 13 de agosto: hasta el 80 %, con un máximo de 20.000 €.',
    enlace:
      'https://www.extremaduraempresarial.es/2026/05/14/abierta-la-convocatoria-de-ayudas-para-impulsar-la-digitalizacion-de-pymes-del-sector-servicios/',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  {
    nombre: 'Investigación industrial y desarrollo para pymes (Extremadura)',
    provincias: EXTREMADURA,
    nota: 'La de 2026 se pidió del 8 de enero al 9 de febrero: de 15.000 a 250.000 €, según la modalidad.',
    enlace:
      'https://www.extremaduraempresarial.es/2026/01/08/abierta-la-convocatoria-de-las-ayudas-para-proyectos-de-investigacion-industrial/',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
  // Región de Murcia
  {
    nombre: 'Maquinaria y equipos nuevos (INFO, Murcia)',
    provincias: ['Murcia'],
    nota: 'Para automatizar con equipos nuevos; no cubre software. El 50 % en pequeñas y el 40 % en medianas, hasta 50.000 €, con una inversión mínima de 100.000 €. Del 11 de enero al 11 de marzo de 2027. Solo cuenta lo que se hace desde la solicitud.',
    enlace: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/951505',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    cierra: '2027-03-11',
  },
  {
    nombre: 'Cheque TIC (INFO, Murcia)',
    provincias: ['Murcia'],
    nota: 'La de 2026 cerró el 30 de diciembre: el 70 %, o el 85 % en sectores prioritarios, para servicios de inteligencia artificial, ciberseguridad y digitalización.',
    enlace: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/934562',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
    aviso: 'cerrada',
  },
  {
    nombre: 'I+D para pymes (INFO, Murcia)',
    provincias: ['Murcia'],
    nota: 'La de 2026 cerró el 18 de septiembre: el 45 % en pequeñas y el 35 % en medianas, hasta 120.000 €, para proyectos desde 70.000 €. Había que solicitarla antes de empezar.',
    enlace: 'https://sede.institutofomentomurcia.es/infodirecto/servlet/Controlador?idServicio=1334',
    aviso: 'cerrada',
    confirmada: true,
    comprobada: EN_DICIEMBRE_31,
  },
];

export const SIN_CONFIRMAR = 'Sin confirmar en fuente oficial.';

type Sugerida = AyudaHoja & { confirmada: boolean; soloSector: Ayuda['soloSector']; aviso: Ayuda['aviso'] };

/**
 * Las que podrían encajar por zona y sector y no han cerrado. Sin sector contestado
 * salen también las de un solo sector. `hoy`: AAAA-MM-DD.
 */
export function ayudasPara(provincia: string, sector: string, hoy: string): Sugerida[] {
  return AYUDAS.filter((a) => a.provincias.length === 0 || a.provincias.includes(provincia))
    .filter((a) => !a.soloSector || sector === '' || sector === a.soloSector)
    .filter((a) => !a.cierra || a.cierra >= hoy)
    .map((a) => ({
      nombre: a.nombre,
      // El aviso y la marca van en el texto para que también los vea el cliente.
      nota: [a.aviso && AVISOS[a.aviso], a.nota, !a.confirmada && SIN_CONFIRMAR].filter(Boolean).join(' '),
      enlace: a.enlace,
      comprobada: a.comprobada,
      confirmada: a.confirmada,
      soloSector: a.soloSector,
      aviso: a.aviso,
    }))
    .sort((a, b) => Number(a.aviso === 'cerrada') - Number(b.aviso === 'cerrada'));
}
