import {
  esTecnologica,
  instanteMadrid,
  tecnologiaDe,
  tituloLimpio,
  zonaDe,
  type AvisoOficial,
  type Clasificable,
} from '@landu/core';
import { XMLParser } from 'fast-xml-parser';

type Nodo = { [hijo: string]: Nodo[] | undefined } & { '#text'?: string };

const lector = new XMLParser({
  removeNSPrefix: true,
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  parseTagValue: false,
  parseAttributeValue: false,
  alwaysCreateTextNode: true,
  isArray: (_nombre, _ruta, _hoja, esAtributo) => !esAtributo,
});

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Algunos organismos escriben el texto ya codificado y llega codificado dos veces. */
const caracter = (n: number) =>
  n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
const limpiar = (s: string) =>
  s
    .replace(/&#(\d{1,7});/g, (_, n: string) => caracter(Number(n)))
    .replace(/&#x([\da-f]{1,6});/gi, (_, n: string) => caracter(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (todo, nombre: string) => ENTIDADES[nombre.toLowerCase()] ?? todo)
    .replace(/[\u200b\s]+/g, ' ')
    .trim();
const recortar = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, s.lastIndexOf(' ', max))}…`);

const hijo = (n: Nodo | undefined, ...ruta: string[]) => ruta.reduce<Nodo | undefined>((x, r) => x?.[r]?.[0], n);
const texto = (n: Nodo | undefined, ...ruta: string[]) => limpiar(String(hijo(n, ...ruta)?.['#text'] ?? ''));
const atributo = (n: Nodo | undefined, nombre: string) =>
  String((n as Record<string, unknown> | undefined)?.[`@${nombre}`] ?? '');
function numero(s: string): number | null {
  const n = Number(s);
  return s && Number.isFinite(n) && n > 0 ? n : null;
}
/** Todos los que haya con ese nombre, a cualquier profundidad. */
function buscar(n: Nodo | undefined, nombre: string): Nodo[] {
  if (!n) return [];
  return Object.entries(n).flatMap(([k, v]) =>
    Array.isArray(v)
      ? v.flatMap((x) => [...(k === nombre ? [x] : []), ...(typeof x === 'object' ? buscar(x, nombre) : [])])
      : [],
  );
}

const TIPOS: Record<string, Clasificable['tipo']> = { '1': 'suministros', '2': 'servicios', '3': 'obras' };
const UNIDADES: Record<string, [string, string]> = {
  DAY: ['día', 'días'],
  MON: ['mes', 'meses'],
  ANN: ['año', 'años'],
};

function duracion(proyecto: Nodo | undefined): string {
  const medida = hijo(proyecto, 'PlannedPeriod', 'DurationMeasure');
  const n = numero(texto(medida));
  const unidad = UNIDADES[atributo(medida, 'unitCode')];
  return n && unidad ? `${n.toLocaleString('es-ES')} ${unidad[n === 1 ? 0 : 1]}` : '';
}
function criterios(condiciones: Nodo | undefined): [string, number][] {
  const lista = buscar(condiciones, 'AwardingCriteria').flatMap((c): [string, number][] => {
    const peso = numero(texto(c, 'WeightNumeric'));
    const nombre = texto(c, 'Description');
    return peso && nombre ? [[recortar(nombre, 160), peso]] : [];
  });
  // Si no suman 100, faltan o están repetidos por lotes: mejor no enseñarlos que enseñarlos mal.
  return Math.abs(lista.reduce((s, [, p]) => s + p, 0) - 100) < 0.5 ? lista : [];
}
function cierre(proceso: Nodo | undefined): string | null {
  const dia = texto(proceso, 'TenderSubmissionDeadlinePeriod', 'EndDate').slice(0, 10);
  const hora = texto(proceso, 'TenderSubmissionDeadlinePeriod', 'EndTime').slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || Number.isNaN(Date.parse(dia))) return null;
  return instanteMadrid(dia, /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? hora : '23:59').toISOString();
}

/** Mirada rápida, sin leer el XML entero: la mayoría de los avisos no son de tecnología. */
export function puedeInteresar(xml: string): boolean {
  if (/ItemClassificationCode[^>]*>\s*(48|72)/.test(xml)) return true;
  const titulo = /<title>([^<]*)/.exec(xml)?.[1] ?? '';
  return esTecnologica({ titulo: limpiar(titulo), cpv: [], tipo: 'otros' });
}

/** Identificador de un anuncio, sin leerlo entero. */
export const idDe = (xml: string): string => /<id>\s*([^<\s]+)/.exec(xml)?.[1] ?? '';

/** `null` si le falta lo imprescindible o, salvo que se pida, si no es de tecnología. */
export function leerAviso(xml: string, deCualquierTipo = false): AvisoOficial | null {
  const entrada = hijo(lector.parse(xml) as Nodo, 'entry');
  const ficha = hijo(entrada, 'ContractFolderStatus');
  const proyecto = hijo(ficha, 'ProcurementProject');
  const proceso = hijo(ficha, 'TenderingProcess');
  const condiciones = hijo(ficha, 'TenderingTerms');
  const id = texto(entrada, 'id');
  const numeroAviso = /\/(\d+)$/.exec(id)?.[1];
  const titulo = tituloLimpio(texto(proyecto, 'Name') || texto(entrada, 'title'));
  const actualizado = Date.parse(texto(entrada, 'updated'));
  const enlace = atributo(hijo(entrada, 'link'), 'href');
  const clasificable: Clasificable = {
    titulo,
    cpv: [...new Set(buscar(proyecto, 'ItemClassificationCode').map((c) => texto(c)))].filter(Boolean),
    tipo: TIPOS[texto(proyecto, 'TypeCode')] ?? 'otros',
  };
  if (!numeroAviso || !titulo || Number.isNaN(actualizado) || !/^https?:\/\//.test(enlace)) return null;
  if (!deCualquierTipo && !esTecnologica(clasificable)) return null;
  return {
    id,
    numero: numeroAviso,
    estado: texto(ficha, 'ContractFolderStatusCode'),
    procedimiento: texto(proceso, 'ProcedureCode'),
    titulo: recortar(titulo, 400),
    organismo: recortar(texto(ficha, 'LocatedContractingParty', 'Party', 'PartyName', 'Name'), 160),
    zona: zonaDe(texto(proyecto, 'RealizedLocation', 'CountrySubentityCode')),
    tecnologia: tecnologiaDe(clasificable),
    expediente: texto(ficha, 'ContractFolderID'),
    cpv: clasificable.cpv.slice(0, 10),
    importe: numero(texto(proyecto, 'BudgetAmount', 'TaxExclusiveAmount')),
    estimado: numero(texto(proyecto, 'BudgetAmount', 'EstimatedOverallContractAmount')),
    duracion: duracion(proyecto),
    cierra: cierre(proceso),
    criterios: criterios(condiciones),
    solvencia: ['TechnicalEvaluationCriteria', 'FinancialEvaluationCriteria']
      .flatMap((n) => buscar(condiciones, n).map((x) => texto(x, 'Description')))
      .filter((x, i, l) => x.length > 20 && l.indexOf(x) === i)
      .slice(0, 6)
      .map((x) => recortar(x, 600)),
    enlace,
    actualizado: new Date(actualizado).toISOString(),
  };
}

/** Los avisos y las bajas de una página, y cómo seguir hacia atrás. */
export function partirPagina(xml: string) {
  const entradas: string[] = [];
  for (let i = xml.indexOf('<entry>'); i >= 0; i = xml.indexOf('<entry>', i)) {
    const fin = xml.indexOf('</entry>', i);
    if (fin < 0) throw new Error('La página ha llegado cortada.');
    entradas.push(xml.slice(i, fin + 8));
    i = fin + 8;
  }
  const fechas = [...xml.matchAll(/<updated>([^<]+)<\/updated>/g)].map((m) => Date.parse(m[1]!));
  const siguiente = /<link\b(?=[^>]*rel="next")[^>]*href="([^"]+)"/.exec(xml)?.[1];
  return {
    entradas,
    bajas: [...xml.matchAll(/<at:deleted-entry\b[^>]*ref="([^"]+)"[^>]*when="([^"]+)"/g)].map((m) => ({
      id: m[1]!,
      at: new Date(m[2]!),
    })),
    ultima: Math.max(...fechas),
    primera: Math.min(...fechas),
    // Solo el nombre del fichero: el resto de la dirección la ponemos nosotros.
    siguiente:
      siguiente
        ?.split('/')
        .pop()
        ?.match(/^[\w.-]+\.atom$/)?.[0] ?? null,
  };
}
