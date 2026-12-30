import type { PerfilProveedor } from '../plataforma/busqueda.js';
import { TECNOLOGIAS, type Tecnologia } from './clasificar.js';
import type { ResumenLicitacion } from './licitacion.js';

const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Con qué palabras cuenta un proveedor que sabe de cada cosa. No son las de los anuncios: habla de herramientas. */
const DE: Record<Tecnologia, RegExp> = {
  'Inteligencia artificial':
    /inteligencia artificial|\bia\b|\bai\b|machine learning|aprendizaje automatico|vision artificial|\bllms?\b|\bnlp\b|chatbot|modelos de lenguaje|agentes? (de|con) (ia|voz)/,
  'Datos y sensores':
    /\bdatos\b|\bdata\b|\bsql\b|power ?bi|tableau|\betl\b|\bbi\b|analitica|estadistic|prevision|prediccion|sensor|\biot\b|telemetria|\bscada\b|\bplcs?\b|gemelo digital|\bgis\b|cartografia/,
  'Software de gestión':
    /\berp\b|\bcrm\b|\bgmao\b|\bmes\b|\bsap\b|\bodoo\b|navision|dynamics|software de gestion|gestion documental|automatizacion de procesos|\brpa\b|integracion de sistemas/,
  'Webs y aplicaciones':
    /\bwebs?\b|\bapps?\b|aplicaciones|frontend|full ?stack|\breact\b|angular|\bvue\b|wordpress|drupal|flutter|\bios\b|android|\bux\b|comercio electronico/,
  Ciberseguridad: /ciberseguridad|pentest|\bsoc\b|\bsiem\b|\biso 27001\b|esquema nacional de seguridad|\bens\b|hacking/,
  'Sistemas y soporte':
    /soporte|sistemas informaticos|administracion de sistemas|devops|\baws\b|\bazure\b|google cloud|\bcloud\b|\bnube\b|kubernetes|\bredes\b|virtualizacion/,
  'Licencias y equipos': /licencias|hardware|\bequipos informaticos\b|servidores/,
};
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
