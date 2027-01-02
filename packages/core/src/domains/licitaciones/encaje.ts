import type { PerfilProveedor } from '../plataforma/busqueda.js';
import { TECNOLOGIAS, type Tecnologia } from './clasificar.js';
import type { ResumenLicitacion } from './licitacion.js';

const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Con qué palabras cuenta un proveedor que sabe de cada cosa. No son las de los anuncios: habla de herramientas. */
const DE: Record<Tecnologia, RegExp> = {
  'Inteligencia artificial':
    /inteligencia artificial|\bia\b|\bai\b|machine learning|deep learning|aprendizaje (automatico|profundo)|redes neuronales|vision (artificial|por computador)|\bllms?\b|\bnlp\b|lenguaje natural|chatbot|modelos de lenguaje|agentes? (de|con) voz/,
  'Datos y sensores':
    /(?<!proteccion de )\bdatos\b|\bdata\b|\bsql\b|power ?bi|tableau|\betl\b|\bbi\b|business intelligence|inteligencia de negocio|analitica|estadistic|prevision|prediccion|sensor|\biot\b|internet de las cosas|telemetria|\bscada\b|\bplcs?\b|gemelo digital|\bgis\b|cartografia/,
  'Software de gestión':
    /\berp\b|\bcrm\b|\bgmao\b|\bmes\b|\bsap\b|\bodoo\b|navision|dynamics|software|programacion|programador|a medida|back ?end|full ?stack|\bjava\b|\bphp\b|\.net\b|\bc#|gestion documental|automatizacion de procesos|\brpa\b|integracion(es)? (de|con|entre) (sistemas|apis?|programas)/,
  'Webs y aplicaciones':
    /\bwebs?\b|\bapps?\b|aplicaci(on|ones)\b|desarrollo de software|front ?end|back ?end|full ?stack|\bjava(script)?\b|typescript|\bphp\b|\bnode(\.?js)?\b|\breact\b|angular|\bvue\b|wordpress|drupal|flutter|\bios\b|android|\bux\b|comercio electronico|e-?commerce/,
  Ciberseguridad:
    /ciberseguridad|seguridad (informatica|de la informacion)|pentest|\bsoc\b|\bsiem\b|\biso 27001\b|esquema nacional de seguridad|\bens\b|hacking/,
  'Sistemas y soporte':
    /soporte|sistemas informaticos|administracion de sistemas|devops|\baws\b|\bazure\b|google cloud|\bcloud\b|\bnube\b|kubernetes|\bdocker\b|\blinux\b|redes (informaticas|de (comunicaciones|datos))|virtualizacion/,
  'Licencias y equipos': /licencias|hardware|\bequipos informaticos\b|servidores/,
};
/** Para elegir en vez de escribir. Cada una encaja con alguna licitación; cada proveedor puede añadir las suyas. */
export const HABILIDADES_HABITUALES = [
  'Inteligencia artificial',
  'Automatización de procesos',
  'Software a medida',
  'Integración de sistemas',
  'ERP',
  'CRM',
  'Aplicaciones móviles',
  'Páginas web',
  'Power BI',
  'Análisis de datos',
  'Sensores e IoT',
  'Ciberseguridad',
  'Servicios en la nube',
  'Soporte informático',
] as const;
const tecnologiasDe = (texto: string): Tecnologia[] => {
  const t = llano(texto);
  return TECNOLOGIAS.filter((x) => DE[x].test(t));
};
const nombra = (titulo: string, habilidad: string) => {
  const h = llano(habilidad).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return h.length > 1 && new RegExp(`(?<![\\p{L}\\d])${h}(?![\\p{L}\\d])`, 'u').test(titulo);
};

/**
 * Las licitaciones que tienen que ver con lo que un proveedor dice saber hacer, y por cuál de esas cosas. Compara
 * palabras y es solo una pista para ordenar: no mira si cumple los requisitos del anuncio.
 */
export function licitacionesPara<L extends ResumenLicitacion>(
  lista: L[],
  perfil: Pick<PerfilProveedor, 'habilidades'> | null,
): { l: L; por: string[] }[] {
  const sabe = (perfil?.habilidades ?? []).map((h) => ({ h, de: tecnologiasDe(h) }));
  if (!sabe.length) return [];
  return lista.flatMap((l) => {
    const titulo = llano(l.titulo);
    const por = sabe.filter(({ h, de }) => de.some((t) => t === l.tecnologia) || nombra(titulo, h)).map(({ h }) => h);
    return por.length ? [{ l, por }] : [];
  });
}
