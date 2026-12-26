import { euros } from './formato';

export const TECNOLOGIAS = ['Software de gestión', 'Inteligencia artificial', 'Datos y sensores'] as const;
export interface Licitacion {
  /** Texto de la dirección y número del anuncio. No se cambia: es la dirección de la ficha para siempre. */
  ruta: string;
  /** Nombre corto que le pone Landu. */
  titulo: string;
  /** El del anuncio, tal cual o resumido si pasa de una frase. */
  oficial: string;
  organismo: string;
  /** Comunidad del organismo, o «Ámbito estatal». */
  zona: string;
  tecnologia: (typeof TECNOLOGIAS)[number];
  expediente: string;
  /** Códigos con los que el sector público clasifica lo que compra. */
  cpv: string[];
  /** Euros sin IVA. */
  importe: number;
  /** Con prórrogas y modificaciones. Solo se enseña si es mayor. */
  estimado: number;
  duracion: string;
  /** Límite para presentar oferta, con zona horaria. */
  cierra: string;
  /** Puntos de cada criterio. Vacío si la fuente no los trae. */
  criterios: [string, number][];
  /** Lo que hay que acreditar. Vacío si la fuente no lo trae. */
  solvencia: string[];
  /** Última vez que cambió en la fuente oficial. */
  actualizado: string;
  /** Aportación de Landu. Sale solo de los datos oficiales: lo que no está en ellos no se afirma. */
  piden: string;
  encaja: string;
  complica: string;
  enlace: string;
}

/** Día en el que se revisó la selección. */
export const REVISADAS = '2026-12-26';

const estado = (id: string) =>
  `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=${id}%3D%3D`;
const euskadi = (id: string) =>
  `https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/${id}/es_doc/index.html`;

/**
 * Selección hecha a mano. No se mezcla ni se suma con los retos que llegan a Landu. Las que vencen no se borran:
 * su dirección sigue funcionando y la ficha dice que ya no admite ofertas.
 */
export const LICITACIONES: Licitacion[] = [
  {
    ruta: 'proyectos-digitales-ia-puerto-gijon-21154369',
    titulo: 'Proyectos digitales y adopción de IA',
    oficial:
      'Asistencia técnica para la gestión y aceleración de proyectos digitales corporativos y la adopción responsable de inteligencia artificial en la Autoridad Portuaria de Gijón',
    organismo: 'Autoridad Portuaria de Gijón',
    zona: 'Asturias',
    tecnologia: 'Inteligencia artificial',
    expediente: 'SJ-ASE-CTR-MAY-2026-0041',
    cpv: ['72224000'],
    importe: 97000,
    estimado: 97000,
    duracion: '12 meses',
    cierra: '2027-01-15T13:00:00+01:00',
    criterios: [
      ['Criterio económico', 30],
      ['Compromisos de servicio', 20],
      ['Experiencia del equipo adscrito', 20],
      ['Memoria técnica', 20],
      ['Formación y certificación complementaria del equipo', 10],
    ],
    solvencia: [
      'Tres personas distintas, una por cada perfil que pide el pliego.',
      'Servicios parecidos en los tres últimos años: gestión de proyectos, digitalización de procesos o adopción de Microsoft 365 o de inteligencia artificial generativa.',
      'Volumen anual de negocio de 145.500 € o más en el mejor de los tres últimos años.',
    ],
    actualizado: '2026-12-18',
    piden:
      'Buscan un equipo externo que lleve sus proyectos digitales y ayude a la plantilla a usar inteligencia artificial de forma responsable. No es comprar un programa: se contratan personas que organizan, siguen y aceleran proyectos durante un año.',
    encaja: 'consultoras de transformación digital con experiencia en Microsoft 365 y en oficinas de proyectos',
    complica:
      'Hay que comprometer a tres personas con nombre y perfil concretos, y esos requisitos son obligatorios: no suman puntos. Una empresa muy pequeña puede necesitar ir con otra.',
    enlace: estado('ql6K8WhIBoxSYrkJkLlFdw'),
  },
  {
    ruta: 'sistema-gestion-instalaciones-renfe-21098355',
    titulo: 'Sistema de gestión de instalaciones',
    oficial: 'Servicio de implantación del nuevo sistema de facility management para la gestión de la capacidad',
    organismo: 'Renfe Ingeniería y Mantenimiento',
    zona: 'Ámbito estatal',
    tecnologia: 'Software de gestión',
    expediente: '2026-04603',
    cpv: ['72263000'],
    importe: 1500000,
    estimado: 1500000,
    duracion: '36 meses',
    cierra: '2027-01-20T12:00:00+01:00',
    criterios: [
      ['Oferta económica', 60],
      ['Oferta técnica', 40],
    ],
    solvencia: [],
    actualizado: '2026-12-11',
    piden:
      'Quieren implantar un sistema nuevo para gestionar sus instalaciones y la capacidad que tienen. El contrato es de servicios de implantación y dura tres años.',
    encaja: 'empresas con software propio de gestión de instalaciones o activos, y a quienes lo implantan',
    complica:
      'El precio decide más de la mitad de la puntuación. El anuncio remite al pliego para saber qué experiencia y facturación hay que demostrar, así que conviene leer ese punto antes de dedicar horas a la oferta.',
    enlace: estado('eMMlQr9SIoukU02jNGj1Fw'),
  },
  {
    ruta: 'plataforma-servicios-puerto-tarragona-21154582',
    titulo: 'Plataforma de servicios del puerto',
    oficial: 'Implementación, operación y asistencia de servicios de PCS del Puerto de Tarragona',
    organismo: 'Autoridad Portuaria de Tarragona',
    zona: 'Cataluña',
    tecnologia: 'Software de gestión',
    expediente: '2026_060SE',
    cpv: ['72000000', '72267100', '48000000'],
    importe: 760550,
    estimado: 1020550,
    duracion: '24 meses',
    cierra: '2027-01-21T23:59:00+01:00',
    criterios: [
      ['Propuesta técnica', 50],
      ['Oferta económica', 50],
    ],
    solvencia: [],
    actualizado: '2026-12-18',
    piden:
      'Un PCS es el sistema por el que navieras, transitarios, transportistas y administraciones se intercambian datos en un puerto. Piden ponerlo en marcha, operarlo y dar asistencia durante dos años.',
    encaja: 'integradores con experiencia en logística, intercambio de datos entre empresas y servicio continuado',
    complica:
      'Precio y propuesta técnica valen lo mismo, así que una oferta barata sin buena memoria no basta. Hay que firmar un compromiso de medios con un modelo que viene en los anexos.',
    enlace: estado('VLzN1E8L7mweC9GJQOEBkQ'),
  },
  {
    ruta: 'implantacion-dynamics-365-spri-21205126',
    titulo: 'Implantación de Dynamics 365 Business Central',
    oficial:
      'Suministros y servicios de implantación, migración y evolución del ERP corporativo a Microsoft Dynamics 365 Business Central (SaaS)',
    organismo: 'SPRI, Agencia Vasca de Desarrollo Empresarial',
    zona: 'Euskadi',
    tecnologia: 'Software de gestión',
    expediente: '2026020',
    cpv: ['72263000'],
    importe: 250000,
    estimado: 250000,
    duracion: '18 meses',
    cierra: '2027-01-25T10:00:00+01:00',
    criterios: [],
    solvencia: [],
    actualizado: '2026-12-24',
    piden:
      'Pasan su programa de gestión a la versión en la nube de Business Central, de Microsoft. Incluye el suministro, la migración de lo que tienen ahora y la evolución posterior.',
    encaja: 'implantadores de Microsoft que ya hayan migrado datos de otra versión o de otro programa de gestión',
    complica:
      'El producto ya está elegido, así que no caben alternativas con otro software. Puntúan las certificaciones del equipo y de la empresa: conviene comprobar que están vigentes.',
    enlace: euskadi('expjaso776944'),
  },
  {
    ruta: 'herramienta-ia-pliegos-ihobe-21200108',
    titulo: 'Herramienta con IA para pliegos públicos',
    oficial: 'Apoyo al desarrollo de herramienta basada en IA para ambientalización de pliegos públicos',
    organismo: 'Ihobe, Sociedad Pública de Gestión Ambiental',
    zona: 'Euskadi',
    tecnologia: 'Inteligencia artificial',
    expediente: '1881',
    cpv: ['72262000'],
    importe: 65000,
    estimado: 65000,
    duracion: '17 meses',
    cierra: '2027-01-26T12:00:00+01:00',
    criterios: [],
    solvencia: [],
    actualizado: '2026-12-23',
    piden:
      'Quieren una herramienta con inteligencia artificial que ayude a quien redacta un pliego a incluir criterios ambientales. Contratan apoyo para desarrollarla durante algo menos de año y medio.',
    encaja: 'startups y equipos pequeños que ya trabajen con documentos y modelos de lenguaje',
    complica:
      'El importe es ajustado para 17 meses, y entender la contratación pública ayuda tanto como la parte técnica. En nuestra revisión, el precio pesaba 55 puntos: confírmalo en el pliego.',
    enlace: euskadi('expjaso776890'),
  },
  {
    ruta: 'automatizacion-procesos-eitb-21186930',
    titulo: 'Plataforma de automatización de procesos',
    oficial:
      'Plataforma corporativa para la gestión, digitalización y automatización de procesos de EITB y servicios asociados de implantación, soporte, mantenimiento y evolución',
    organismo: 'EITB',
    zona: 'Euskadi',
    tecnologia: 'Software de gestión',
    expediente: '2026.74',
    cpv: ['72000000'],
    importe: 715064,
    estimado: 1715064,
    duracion: '2 años, ampliables 3 más',
    cierra: '2027-01-26T13:00:00+01:00',
    criterios: [],
    solvencia: [],
    actualizado: '2026-12-22',
    piden:
      'La radiotelevisión pública vasca busca una única plataforma para digitalizar y automatizar sus procesos internos, con la implantación, el soporte y la evolución incluidos en el mismo contrato.',
    encaja: 'consultoras que implanten plataformas de procesos, o startups que se presenten junto a una',
    complica:
      'Piden referencias de servicios similares. Con las prórrogas, el valor estimado pasa de 1,7 millones de euros: hace falta capacidad para dar soporte varios años.',
    enlace: euskadi('expjaso776773'),
  },
  {
    ruta: 'sensores-temperatura-co2-clilab-21200209',
    titulo: 'Sensores de temperatura, CO2 y presión',
    oficial:
      'Subministrament, instal·lació i configuració del sistema de monitorització de temperatura, de CO2 i de pressió diferencial, així com el seu manteniment (CLILAB Diagnòstics)',
    organismo: 'Laboratorio CLILAB',
    zona: 'Cataluña',
    tecnologia: 'Datos y sensores',
    expediente: 'CLILAB 2026-06',
    cpv: ['38412000', '38424000', '38543000', '38433200'],
    importe: 386713,
    estimado: 502728,
    duracion: '5 años',
    cierra: '2027-01-29T14:00:00+01:00',
    criterios: [],
    solvencia: [],
    actualizado: '2026-12-23',
    piden:
      'Un laboratorio de análisis clínicos necesita medir de forma continua la temperatura, el CO2 y la presión diferencial. El contrato incluye suministrar los sensores, instalarlos, configurarlos y mantenerlos cinco años.',
    encaja: 'fabricantes e instaladores de sensores e IoT con servicio técnico en Cataluña',
    complica:
      'El anuncio está en catalán. Cinco años de mantenimiento obligan a calcular bien repuestos, calibraciones y desplazamientos antes de poner precio.',
    enlace: 'https://contractaciopublica.cat/ca/detall-publicacio/6195fb6b-c31d-46fd-9a63-4287df27d01f/300980314',
  },
  {
    ruta: 'gemelo-digital-carreteras-madrid-21186707',
    titulo: 'Gemelo digital de la red de carreteras',
    oficial: 'Servicios para la creación de un gemelo digital de la red de carreteras de la Comunidad de Madrid',
    organismo: 'Comunidad de Madrid',
    zona: 'Madrid',
    tecnologia: 'Datos y sensores',
    expediente: 'A/SER-029241/2026',
    cpv: ['71354100', '72310000', '72230000', '71311000'],
    importe: 1191172,
    estimado: 1548523,
    duracion: '30 meses',
    cierra: '2027-02-01T23:59:00+01:00',
    criterios: [],
    solvencia: [],
    actualizado: '2026-12-22',
    piden:
      'Hay que recorrer la red autonómica con vehículos de medición, imágenes y LiDAR, y convertir esos datos en un modelo digital con el inventario de las carreteras. Debe poder conectarse después con sus sistemas de mapas y de gestión de activos.',
    encaja: 'empresas de cartografía, datos geográficos y gemelos digitales',
    complica:
      'Mezcla trabajo de campo con equipos caros y desarrollo de software. Si solo cubres una de las dos partes, tiene sentido buscar a otra empresa y presentaros juntos.',
    enlace:
      'https://contratos-publicos.comunidad.madrid/contrato-publico/servicios-creacion-gemelo-digital-red-carreteras-comunidad-madrid',
  },
  {
    ruta: 'operacion-gmao-canales-taibilla-21044548',
    titulo: 'Operación avanzada del GMAO',
    oficial:
      'Servicio de operación avanzada del sistema de Gestión de Mantenimiento Asistido por Ordenador (GMAO) para las instalaciones de distribución del Área de Explotación',
    organismo: 'Mancomunidad de los Canales del Taibilla',
    zona: 'Murcia',
    tecnologia: 'Software de gestión',
    expediente: 'V-11/26-03',
    cpv: ['71330000'],
    importe: 186499,
    estimado: 186499,
    duracion: '81 días',
    cierra: '2027-02-02T13:00:00+01:00',
    criterios: [
      ['Precio', 80],
      ['Experiencia del equipo propuesto', 20],
    ],
    solvencia: [
      'Certificados ISO 9001 e ISO 14001, o equivalentes.',
      'Servicios parecidos en los tres últimos años, con 130.549,59 € o más en el mejor de ellos.',
      'Volumen anual de negocio de 279.749,13 € o más en el mejor de los tres últimos años.',
    ],
    actualizado: '2026-12-23',
    piden:
      'El contrato no es para comprar un programa de mantenimiento, sino para manejarlo: buscan un equipo que opere el sistema en las instalaciones de su red de distribución de agua durante unos tres meses.',
    encaja: 'especialistas en mantenimiento que trabajen con programas de este tipo',
    complica:
      'El precio pesa 80 de 100 puntos, así que el margen será corto. Sin las dos certificaciones ISO, o sus equivalentes, no se cumple lo que piden.',
    enlace: estado('8hBGGCCCR9m2gkLQ8TeYKA'),
  },
  {
    ruta: 'prediccion-meteorologica-puerto-bilbao-21193131',
    titulo: 'Medición y predicción meteorológica del puerto',
    oficial:
      'Servicio integral de asesoría, desarrollo, implantación, integración y mantenimiento del sistema BPWF (Bilbao Port Weather Forecast)',
    organismo: 'Autoridad Portuaria de Bilbao',
    zona: 'Euskadi',
    tecnologia: 'Datos y sensores',
    expediente: '16257/2026',
    cpv: ['72300000', '73110000', '38120000', '72260000', '50410000', '71351612', '38290000'],
    importe: 1408976,
    estimado: 1408976,
    duracion: '42 meses',
    cierra: '2027-02-15T19:00:00+01:00',
    criterios: [
      ['Calidad, según el juicio de quien evalúa', 60],
      ['Puntuación económica', 40],
    ],
    solvencia: [
      'Servicios de medición, modelos o predicción del mar y el tiempo, plataformas de datos ambientales en tiempo real o ingeniería marítima en los cinco últimos años, con 281.795 € o más en el mejor de ellos.',
      'Volumen anual de negocio de 603.846 € o más en el mejor de los tres últimos años.',
    ],
    actualizado: '2026-12-24',
    piden:
      'Quieren un sistema completo que mida, modele y prediga el estado del mar y del tiempo en el puerto. Abarca desde la asesoría hasta el mantenimiento, durante tres años y medio.',
    encaja: 'equipos de datos, sensores y simulación con experiencia en el mar',
    complica:
      'La experiencia que piden es muy concreta. Quien domine los datos pero no el medio marino tendrá que ir con un socio que la acredite.',
    enlace: estado('6sx2EQsAsYNWhbmkna2nXQ'),
  },
];

export const estaAbierta = (l: Licitacion, ahora: Date) => new Date(l.cierra) > ahora;
/** Las que siguen admitiendo ofertas; primero la que antes cierra. */
export function abiertas(ahora: Date, lista = LICITACIONES): Licitacion[] {
  return lista.filter((l) => estaAbierta(l, ahora)).sort((a, b) => Date.parse(a.cierra) - Date.parse(b.cierra));
}
export const rutaFicha = (l: Licitacion) => `/licitaciones/${l.ruta}`;

/** Otras abiertas: primero las de la misma tecnología y luego las de la misma zona. */
export function parecidas(l: Licitacion, ahora: Date): Licitacion[] {
  const cerca = (x: Licitacion) => (x.tecnologia === l.tecnologia ? 2 : 0) + (x.zona === l.zona ? 1 : 0);
  return abiertas(ahora)
    .filter((x) => x.ruta !== l.ruta && cerca(x) > 0)
    .sort((a, b) => cerca(b) - cerca(a))
    .slice(0, 3);
}

export const IMPORTES = [
  ['', 'Cualquiera'],
  ['100000', 'Hasta 100.000 €'],
  ['500000', 'Hasta 500.000 €'],
  ['1000000', 'Hasta 1.000.000 €'],
] as const;
export const PLAZOS = [
  ['', 'Cualquiera'],
  ['15', 'En 15 días'],
  ['30', 'En 30 días'],
] as const;
export interface Filtro {
  tecnologia: string;
  zona: string;
  importe: string;
  dias: string;
}
export const SIN_FILTRO: Filtro = { tecnologia: '', zona: '', importe: '', dias: '' };
export const filtrar = (lista: Licitacion[], f: Filtro, ahora: string) =>
  lista.filter(
    (l) =>
      (!f.tecnologia || l.tecnologia === f.tecnologia) &&
      (!f.zona || l.zona === f.zona) &&
      (!f.importe || l.importe <= Number(f.importe)) &&
      (!f.dias || falta(l.cierra, ahora) <= Number(f.dias) * DIA),
  );

/** Título y descripción de la ficha en los buscadores. */
export function paraBuscadores(l: Licitacion): { titulo: string; descripcion: string } {
  const largo = `${l.titulo}, ${l.organismo}`;
  return {
    titulo: largo.length <= 70 ? largo : `${l.titulo} · Licitación`,
    descripcion: `Licitación de ${l.organismo}: ${euros(l.importe)} sin IVA y ofertas hasta el ${plazo(l.cierra)}. Qué piden, qué puntúa y para quién encaja.`,
  };
}

export function plazo(cierra: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Madrid',
  }).format(new Date(cierra));
}

const DIA = 86_400_000;
const falta = (cierra: string, ahora: string) => Date.parse(cierra) - Date.parse(ahora);

export function quedan(cierra: string, ahora: string): string {
  const dias = Math.floor(falta(cierra, ahora) / DIA);
  if (dias < 1) return 'Cierra en menos de un día';
  return dias === 1 ? 'Queda 1 día' : `Quedan ${dias} días`;
}

/** Tiempo que queda, sobre 60 días, para dibujarlo como barra. */
export const parte = (cierra: string, ahora: string) =>
  Math.round(Math.min(100, Math.max(2, (falta(cierra, ahora) / DIA / 60) * 100)));
