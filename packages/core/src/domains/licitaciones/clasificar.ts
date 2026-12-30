/** Qué licitaciones son de tecnología y de qué tipo. Se decide solo con el título y los códigos oficiales. */
export const TECNOLOGIAS = [
  'Inteligencia artificial',
  'Datos y sensores',
  'Software de gestión',
  'Webs y aplicaciones',
  'Ciberseguridad',
  'Sistemas y soporte',
  'Licencias y equipos',
] as const;
export type Tecnologia = (typeof TECNOLOGIAS)[number];

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const IA =
  /inteligencia artificial|intel·?\.?ligencia artificial|adimen artifizial|intelixencia artificial|\bia\b|vision artificial|aprendizaje automatico|machine learning|chatbot|\bllm\b/;
const DATOS =
  /\bsensor|\biot\b|telemetri|telecontrol|telegesti|\bscada\b|gemelo digital|bessons? digital|big data|analitica de dat|gobierno del dato|(?<!proteccion de )\bdatos\b|(?<!proteccio de )\bdades\b|cartografi|geografic/;
const SEGURIDAD =
  /ciberseg|cibersek|centro de operaciones de seguridad|seguridad (de la informacion|informatica)|seguretat (de la informacio|informatica)|antivirus|cortafuegos|\bfirewalls?\b|\bedr\b|\bsiem(aas)?\b|\bsoc\b|esquema nacional de seguridad|\b(certificacion|adecuacion|cumplimiento|auditoria)( al| del| en el)? ens\b|pentest/;
const WEB =
  /\bwebs?\b|\bportal(es)?\b|\bapps?\b|aplicaci(on|o) movil|aplicaci(ones|ons) (moviles|mobils)|sede electronica|\bcms\b/;
const LICENCIAS =
  /\blicenci|\bllicenci|suscripci|subscripci|\bservidores\b|\bservidors\b|\bordenadores\b|\bportatiles\b|hardware|almacenamiento|cabina/;
const SOPORTE =
  /soporte|suport|asistencia tecnica|administracion de sistemas|centro de (datos|proceso)|\bcpd\b|puesto de trabajo|alojamiento|hosting|helpdesk|\bcau\b|virtualizacion|computacion en (la|el) nu/;
const GESTION =
  /\berp\b|\bcrm\b|\bgmao\b|\bsap\b|sistema (integral )?de gestion|software de gestion|plataforma de gestion|gestio documental|gestion documental|automatizacion de procesos|tramitacion|nomina/;
/** En el título, basta con esto aunque el código sea de otra cosa: muchos anuncios van mal clasificados. */
const SEGURO =
  /inteligencia artificial|intel·?\.?ligencia artificial|vision artificial|machine learning|\bscada\b|telecontrol|\biot\b|\bgmao\b|gemelo digital|bessons? digital|ciberseg|\berp\b|\bcrm\b|desarrollo de software|aplicacion movil|automatizacion de procesos/;
/** Con un código de tecnología entre los secundarios, el título también tiene que hablar de ello. */
const DIGITAL =
  /software|programari|programa informatico|aplicaci|plataforma|informatic|sistemas? de informaci|digital|\btic\b|\bweb|\bsaas\b|telematic|ciber|(?<!proteccion de )\bdatos\b|(?<!proteccio de )\bdades\b/;

/** Material sanitario, residuos, telefonía, abogados y congresos: llevan algo digital, pero no buscan a un tecnólogo. */
const AJENO = /^(33|905|642|791[14]|7995)/;

const deTecnologia = (cpv: string) => /^(48|72)/.test(cpv);
export interface Clasificable {
  titulo: string;
  /** Códigos con los que el sector público clasifica lo que compra. El primero es el principal. */
  cpv: string[];
  tipo: 'suministros' | 'servicios' | 'obras' | 'otros';
}

export function esTecnologica({ titulo, cpv, tipo }: Clasificable): boolean {
  if (tipo === 'obras') return false;
  const t = sinTildes(titulo);
  if (deTecnologia(cpv[0] ?? '')) return true;
  if (AJENO.test(cpv[0] ?? '')) return false;
  return SEGURO.test(t) || (cpv.some(deTecnologia) && DIGITAL.test(t));
}

/** Gana lo más concreto: una renovación de licencias de un programa de gestión es, sobre todo, licencias. */
export function tecnologiaDe({ titulo, cpv, tipo }: Clasificable): Tecnologia {
  const t = sinTildes(titulo);
  const codigo = (...c: string[]) => cpv.some((x) => c.some((y) => x.startsWith(y)));
  if (IA.test(t)) return 'Inteligencia artificial';
  if (SEGURIDAD.test(t) || codigo('4873')) return 'Ciberseguridad';
  if (LICENCIAS.test(t) || codigo('488') || (tipo === 'suministros' && !GESTION.test(t) && !DATOS.test(t)))
    return 'Licencias y equipos';
  if (DATOS.test(t)) return 'Datos y sensores';
  if (WEB.test(t) || codigo('72413', '72415')) return 'Webs y aplicaciones';
  if (GESTION.test(t)) return 'Software de gestión';
  if (codigo('723')) return 'Datos y sensores';
  if (SOPORTE.test(t) || codigo('725', '7225', '727', '729')) return 'Sistemas y soporte';
  return 'Software de gestión';
}

const COMUNIDADES: Record<string, string> = {
  ES11: 'Galicia',
  ES12: 'Asturias',
  ES13: 'Cantabria',
  ES21: 'Euskadi',
  ES22: 'Navarra',
  ES23: 'La Rioja',
  ES24: 'Aragón',
  ES30: 'Madrid',
  ES41: 'Castilla y León',
  ES42: 'Castilla-La Mancha',
  ES43: 'Extremadura',
  ES51: 'Cataluña',
  ES52: 'Comunitat Valenciana',
  ES53: 'Illes Balears',
  ES61: 'Andalucía',
  ES62: 'Murcia',
  ES63: 'Ceuta',
  ES64: 'Melilla',
  ES70: 'Canarias',
};
/** Comunidad a partir del código europeo de región, que puede bajar hasta la provincia o la isla. */
export const zonaDe = (nuts: string | null): string => COMUNIDADES[(nuts ?? '').slice(0, 4)] ?? 'Ámbito estatal';
