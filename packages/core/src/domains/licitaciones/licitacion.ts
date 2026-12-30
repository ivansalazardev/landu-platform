import { diaMadrid } from '../plataforma/plazos.js';
import type { Tecnologia } from './clasificar.js';
import { REVISADAS, SELECCION, type Seleccionada } from './seleccion.js';

/** Un anuncio de la fuente oficial, ya limpio. Sin personas de contacto ni adjudicatarios. */
export interface AvisoOficial {
  /** Dirección que lo identifica en la fuente. */
  id: string;
  /** Número con el que termina: es el mismo durante toda la vida de la licitación. */
  numero: string;
  /** PRE, PUB, EV, ADJ, RES o ANUL. */
  estado: string;
  /** 3 es negociado sin publicidad: no se puede presentar quien quiera. */
  procedimiento: string;
  titulo: string;
  organismo: string;
  zona: string;
  tecnologia: Tecnologia;
  expediente: string;
  cpv: string[];
  /** Euros sin IVA. `null` si el anuncio no lo dice. */
  importe: number | null;
  /** Con prórrogas y modificaciones. */
  estimado: number | null;
  duracion: string;
  /** Límite para presentar oferta. */
  cierra: string | null;
  criterios: [string, number][];
  solvencia: string[];
  enlace: string;
  /** Última vez que cambió en la fuente oficial. */
  actualizado: string;
}

export type SituacionLicitacion = 'abierta' | 'cerrada' | 'adjudicada' | 'anulada';
/** Lo que se enseña en la lista. */
export interface ResumenLicitacion {
  ruta: string;
  titulo: string;
  organismo: string;
  zona: string;
  tecnologia: Tecnologia;
  importe: number | null;
  cierra: string;
  /** Para quién encaja, si Landu la ha explicado. Vacío si solo hay datos oficiales. */
  encaja: string;
}
export interface Licitacion extends ResumenLicitacion {
  situacion: SituacionLicitacion;
  oficial: string;
  expediente: string;
  cpv: string[];
  estimado: number | null;
  duracion: string;
  criterios: [string, number][];
  solvencia: string[];
  actualizado: string;
  enlace: string;
  /** Aportación de Landu. Solo las que la tienen se abren a buscadores. */
  aportacion: { piden: string; complica: string; revisada: string } | null;
}

export function situacionDe(a: Pick<AvisoOficial, 'estado' | 'cierra'>, ahora: Date): SituacionLicitacion {
  if (a.estado === 'ANUL') return 'anulada';
  // «RES» es resuelta, y también se resuelve al quedar desierta: solo «ADJ» dice que hay ganador.
  if (a.estado === 'ADJ') return 'adjudicada';
  return a.estado === 'PUB' && a.cierra !== null && new Date(a.cierra) > ahora ? 'abierta' : 'cerrada';
}

const DEL_CONTRATO =
  /( (del|de la|de este|de esta|d['’]aquest)( presente?)? (contrato|contracte|licitación|licitació|pliego|procedimiento|expediente))?/;
const OBJETO = new RegExp(
  `^(constituye )?(el |l['’´] ?)?(presente? )?(objeto|objecte)${DEL_CONTRATO.source}( (es|és|consiste en|consisteix en)|:)?( (la|el) contractació(n)? (de la|del|de l['’]|de))? `,
  'i',
);
const TIENE_POR_OBJETO =
  /^((el |la )?(presente?|aquest|aquesta) )?(contrato|contracte|projecte|licitación|licitació|acord marc|sistema dinàmic)[^,.;]{0,45}? (tiene|té) (por|como|com|per) (objeto|objecte) /i;

/** Muchos anuncios llegan en mayúsculas o empiezan por «El objeto del contrato es». */
export function tituloLimpio(titulo: string): string {
  let t = titulo
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["«“]+|["»”.]+$/g, '')
    .replace(OBJETO, '')
    .replace(TIENE_POR_OBJETO, '');
  const letras = t.replace(/[^\p{L}]/gu, '');
  if (letras.length > 12 && letras.replace(/[^\p{Lu}]/gu, '').length > letras.length * 0.7) t = t.toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const PALABRAS_VACIAS = new Set('de del la el los las y e o a en para por con un una al i les dels d l'.split(' '));
/** Dirección de la ficha: unas palabras del título y el número. Se fija la primera vez y no cambia. */
export function rutaDe(titulo: string, numero: string): string {
  const elegida = seleccionada(numero);
  if (elegida) return elegida.ruta;
  const palabras = titulo
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !PALABRAS_VACIAS.has(p));
  return `${palabras.slice(0, 7).join('-').slice(0, 80).replace(/-$/, '')}-${numero}`;
}

const NUMERO = /-(\d+)$/;
export const numeroDe = (ruta: string): string | null => NUMERO.exec(ruta)?.[1] ?? null;
export const seleccionada = (numero: string): Seleccionada | undefined =>
  SELECCION.find((s) => numeroDe(s.ruta) === numero);

/** Junta el resumen de Landu con lo último que dice la fuente. Tiene que existir al menos uno de los dos. */
export function componer(
  ruta: string,
  aviso: AvisoOficial | null,
  s: Seleccionada | undefined,
  ahora: Date,
): Licitacion {
  const base = s
    ? { ...s, aportacion: { piden: s.piden, complica: s.complica, revisada: REVISADAS } }
    : { ...aviso!, oficial: aviso!.titulo, encaja: '', aportacion: null };
  // Si el anuncio ha cambiado después de escribir el resumen, manda el anuncio también en lo que piden y puntúan.
  const detalle = aviso && (!s || diaMadrid(aviso.actualizado) > s.actualizado) ? aviso : base;
  const cierra = aviso?.cierra ?? base.cierra ?? '';
  return {
    ruta,
    titulo: base.titulo,
    organismo: base.organismo,
    zona: base.zona,
    tecnologia: base.tecnologia,
    importe: aviso?.importe ?? base.importe,
    cierra,
    encaja: base.encaja,
    situacion: situacionDe({ estado: aviso?.estado ?? 'PUB', cierra: cierra || null }, ahora),
    oficial: base.oficial,
    expediente: base.expediente,
    cpv: base.cpv,
    estimado: aviso?.estimado ?? base.estimado,
    duracion: detalle.duracion,
    criterios: detalle.criterios,
    solvencia: detalle.solvencia,
    actualizado: aviso?.actualizado ?? base.actualizado,
    enlace: base.enlace,
    aportacion: base.aportacion,
  };
}

export const resumirLicitacion = (l: Licitacion): ResumenLicitacion => ({
  ruta: l.ruta,
  titulo: l.titulo,
  organismo: l.organismo,
  zona: l.zona,
  tecnologia: l.tecnologia,
  importe: l.importe,
  cierra: l.cierra,
  encaja: l.encaja,
});

/** Primero las que Landu ha explicado y, dentro de cada grupo, la que antes cierra. */
export const ordenar = (lista: ResumenLicitacion[]): ResumenLicitacion[] =>
  [...lista].sort(
    (a, b) =>
      Number(!a.encaja) - Number(!b.encaja) ||
      Date.parse(a.cierra) - Date.parse(b.cierra) ||
      (a.ruta < b.ruta ? -1 : 1),
  );

/** Otras abiertas: pesa más la tecnología que la zona, y a igualdad, las que Landu ha explicado. */
export function parecidas(l: ResumenLicitacion, abiertas: ResumenLicitacion[]): ResumenLicitacion[] {
  const cerca = (x: ResumenLicitacion) => (x.tecnologia === l.tecnologia ? 4 : 0) + (x.zona === l.zona ? 2 : 0);
  return abiertas
    .filter((x) => x.ruta !== l.ruta && cerca(x) > 0)
    .map((x) => ({ x, puntos: cerca(x) + (x.encaja ? 1 : 0) }))
    .sort((a, b) => b.puntos - a.puntos || Date.parse(a.x.cierra) - Date.parse(b.x.cierra))
    .slice(0, 3)
    .map(({ x }) => x);
}
