export interface Licitacion {
  titulo: string;
  organismo: string;
  /** Comunidad del organismo, o «Ámbito estatal». */
  zona: string;
  /** Euros sin IVA. */
  importe: number;
  duracion: string;
  /** Límite para presentar oferta, con zona horaria. Después deja de mostrarse. */
  cierra: string;
  detalle: string;
  encaja: string;
  enlace: string;
}

/** Día en el que se revisó la selección. */
export const REVISADAS = '2026-12-26';

const estado = (id: string) =>
  `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=${id}%3D%3D`;
const euskadi = (id: string) =>
  `https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/${id}/es_doc/index.html`;

/** Selección hecha a mano. No se mezcla ni se suma con los retos que llegan a Landu. */
export const LICITACIONES: Licitacion[] = [
  {
    titulo: 'Proyectos digitales y adopción de IA',
    organismo: 'Autoridad Portuaria de Gijón',
    zona: 'Asturias',
    importe: 97000,
    duracion: '12 meses',
    cierra: '2027-01-15T13:00:00+01:00',
    detalle:
      'Asistencia técnica para acelerar proyectos digitales. El precio pesa 30 puntos y la experiencia del equipo, 20.',
    encaja: 'consultoras',
    enlace: estado('ql6K8WhIBoxSYrkJkLlFdw'),
  },
  {
    titulo: 'Sistema de gestión de instalaciones',
    organismo: 'Renfe Ingeniería y Mantenimiento',
    zona: 'Ámbito estatal',
    importe: 1500000,
    duracion: '36 meses',
    cierra: '2027-01-20T12:00:00+01:00',
    detalle: 'Implantación de un nuevo sistema para gestionar instalaciones. El precio pesa 60 puntos.',
    encaja: 'software de activos y mantenimiento',
    enlace: estado('eMMlQr9SIoukU02jNGj1Fw'),
  },
  {
    titulo: 'Plataforma de servicios del puerto',
    organismo: 'Autoridad Portuaria de Tarragona',
    zona: 'Cataluña',
    importe: 760550,
    duracion: '24 meses',
    cierra: '2027-01-21T23:59:00+01:00',
    detalle:
      'Implementación y operación del sistema que conecta a la comunidad portuaria. Precio y técnica pesan lo mismo.',
    encaja: 'integradores',
    enlace: estado('VLzN1E8L7mweC9GJQOEBkQ'),
  },
  {
    titulo: 'Implantación de Dynamics 365 Business Central',
    organismo: 'SPRI',
    zona: 'Euskadi',
    importe: 250000,
    duracion: '18 meses',
    cierra: '2027-01-25T10:00:00+01:00',
    detalle: 'Migración y evolución del ERP. Puntúan las certificaciones del equipo y de la empresa.',
    encaja: 'implantadores de Microsoft',
    enlace: euskadi('expjaso776944'),
  },
  {
    titulo: 'Herramienta con IA para pliegos públicos',
    organismo: 'Ihobe',
    zona: 'Euskadi',
    importe: 65000,
    duracion: '17 meses',
    cierra: '2027-01-26T12:00:00+01:00',
    detalle: 'Ayuda a incluir criterios ambientales en los pliegos. El precio pesa 55 puntos.',
    encaja: 'startups de inteligencia artificial',
    enlace: euskadi('expjaso776890'),
  },
  {
    titulo: 'Plataforma de automatización de procesos',
    organismo: 'EITB',
    zona: 'Euskadi',
    importe: 715064,
    duracion: '2 años, ampliables 3 más',
    cierra: '2027-01-26T13:00:00+01:00',
    detalle: 'Plataforma, implantación, soporte y evolución. Pide referencias de servicios similares.',
    encaja: 'consultoras, o startups que se presenten junto a una',
    enlace: euskadi('expjaso776773'),
  },
  {
    titulo: 'Sensores de temperatura, CO2 y presión',
    organismo: 'Laboratorio CLILAB',
    zona: 'Cataluña',
    importe: 386713,
    duracion: '5 años',
    cierra: '2027-01-29T14:00:00+01:00',
    detalle: 'Suministro, instalación y mantenimiento de un sistema de monitorización. El anuncio está en catalán.',
    encaja: 'sensores e IoT',
    enlace: 'https://contractaciopublica.cat/ca/detall-publicacio/6195fb6b-c31d-46fd-9a63-4287df27d01f/300980314',
  },
  {
    titulo: 'Gemelo digital de la red de carreteras',
    organismo: 'Comunidad de Madrid',
    zona: 'Madrid',
    importe: 1548523,
    duracion: '30 meses',
    cierra: '2027-02-01T23:59:00+01:00',
    detalle:
      'Captura con LiDAR, digitalización y modelo de la infraestructura. El coste pesa 49 puntos y la calidad, 51.',
    encaja: 'datos geográficos y gemelos digitales',
    enlace: 'https://ted.europa.eu/es/notice/-/detail/894328-2026',
  },
  {
    titulo: 'Operación avanzada del GMAO',
    organismo: 'Mancomunidad de los Canales del Taibilla',
    zona: 'Murcia',
    importe: 186499,
    duracion: '81 días',
    cierra: '2027-02-02T13:00:00+01:00',
    detalle: 'Gestión del mantenimiento, existencias y compras en una red de agua. El precio pesa 80 puntos.',
    encaja: 'especialistas en mantenimiento',
    enlace: estado('8hBGGCCCR9m2gkLQ8TeYKA'),
  },
  {
    titulo: 'Medición y predicción meteorológica del puerto',
    organismo: 'Autoridad Portuaria de Bilbao',
    zona: 'Euskadi',
    importe: 1408976,
    duracion: '42 meses',
    cierra: '2027-02-15T19:00:00+01:00',
    detalle: 'Desarrollo, integración y mantenimiento de un sistema de sensores y modelos. El precio pesa 40 puntos.',
    encaja: 'datos, sensores y simulación',
    enlace: estado('6sx2EQsAsYNWhbmkna2nXQ'),
  },
];

/** Las que siguen admitiendo ofertas; primero la que antes cierra. */
export function abiertas(ahora: Date, lista = LICITACIONES): Licitacion[] {
  return lista.filter((l) => new Date(l.cierra) > ahora).sort((a, b) => Date.parse(a.cierra) - Date.parse(b.cierra));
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
