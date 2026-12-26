import { diaMadrid } from './plazos.js';
import {
  cancelado,
  CRITERIOS,
  estaAbierta,
  fechaExigible,
  firmado,
  otraParte,
  terminado,
  valoracionesVisibles,
  type EstadoIncidencia,
  type Incidencia,
  type Parte,
  type Proyecto,
  type TipoIncidencia,
  type Valoracion,
} from './proyecto.js';

/** Con menos valoraciones, una sola pesaría demasiado: la nota no se enseña a los demás ni da nivel. */
export const MIN_VALORACIONES = 3;
const DIA = 86_400_000;
/** La nota y los porcentajes miran el último año: un mal comienzo no pesa para siempre. */
const VENTANA = 365 * DIA;
const MES = 30 * DIA;
const MESES_TENDENCIA = 6;

export const NIVELES = ['nuevo', 'fiable', 'destacado', 'referente'] as const;
export type Nivel = (typeof NIVELES)[number];
const EXIGE: Record<Exclude<Nivel, 'nuevo'>, { valoraciones: number; nota: number; aTiempo: number }> = {
  fiable: { valoraciones: MIN_VALORACIONES, nota: 4, aTiempo: 80 },
  destacado: { valoraciones: 6, nota: 4.4, aTiempo: 90 },
  referente: { valoraciones: 12, nota: 4.7, aTiempo: 95 },
};

export interface Requisito {
  que: 'valoraciones' | 'nota' | 'a_tiempo' | 'sin_solucion';
  actual: number | null;
  meta: number;
  cumple: boolean;
}
export type IdLogro = 'primera' | 'racha' | 'responde' | 'repiten' | 'pleno' | 'sin_mediar';
export interface Logro {
  id: IdLogro;
  progreso: number;
  meta: number;
  conseguido: boolean;
}
export interface IncidenciaRecibida {
  id: string;
  proyectoId: string;
  proyecto: string;
  con: string;
  tipo: TipoIncidencia;
  estado: EstadoIncidencia;
  urgente: boolean;
  abiertaAt: string;
  cerradaAt: string | null;
  mediada: boolean;
  enPlazo: boolean | null;
}
export interface Reputacion {
  parte: Parte;
  nota: number | null;
  valoraciones: number;
  /** Cuántas faltan para que los demás vean la nota. */
  faltan: number;
  repetirian: number | null;
  criterios: { clave: string; nota: number | null }[];
  /** Del mes más antiguo al actual, AAAA-MM. */
  tendencia: { mes: string; nota: number | null; cuantas: number }[];
  aTiempo: { bien: number; total: number; porcentaje: number | null; racha: number };
  mes: { desde: string; abiertas: number; resueltas: number; mediadas: number; enPlazo: number; tarde: number };
  incidenciasMes: IncidenciaRecibida[];
  /** Las que siguen abiertas, de cualquier fecha. */
  sinCerrar: IncidenciaRecibida[];
  /** Las que Landu cerró sin solución en el último año. */
  sinSolucion: IncidenciaRecibida[];
  nivel: Nivel;
  siguiente: { nivel: Nivel; requisitos: Requisito[]; progreso: number } | null;
  logros: Logro[];
  opiniones: { proyecto: string; de: string; comentario: string; nota: number; repetiria: boolean; at: string }[];
}
/** Lo que ven los demás de una empresa. */
export interface ReputacionPublica {
  nota: number | null;
  valoraciones: number;
  nivel: Nivel;
  aTiempo: number | null;
}

const media = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null);
/** Se redondea hacia abajo para no alcanzar un nivel por el redondeo. */
const unDecimal = (n: number | null) => (n === null ? null : Math.floor(n * 10 + 1e-9) / 10);
const notaDe = (v: Valoracion) => media(Object.values(v.puntos))!;
const porcentaje = (bien: number, total: number) => (total ? Math.floor((bien / total) * 100) : null);

interface Cumplimiento {
  at: number;
  bien: boolean;
}
/** Del proveedor, si la primera versión llegó en su fecha. Del cliente, si revisó en plazo. */
function cumplimientos(proyectos: Proyecto[], parte: Parte, ahora: Date): Cumplimiento[] {
  const hoy = diaMadrid(ahora);
  const lista = proyectos.flatMap((p) =>
    p.entregas.flatMap((e): Cumplimiento[] => {
      if (parte === 'cliente') {
        return e.envios.flatMap((v) => {
          const limite = Date.parse(v.revisarAntes);
          if (v.revisadoAt) return [{ at: Date.parse(v.revisadoAt), bien: Date.parse(v.revisadoAt) <= limite }];
          return limite < ahora.getTime() ? [{ at: limite, bien: false }] : [];
        });
      }
      const limite = fechaExigible(p, e);
      if (limite === null) return [];
      const primero = e.envios[0];
      if (primero) return [{ at: Date.parse(primero.enviadoAt), bien: diaMadrid(primero.enviadoAt) <= limite }];
      // Si se cancela, solo cuenta como tarde lo que ya iba tarde ese día.
      const fin = p.cancelacion?.cerradaAt ?? null;
      const tarde = e.estado === 'en_curso' && limite < (fin ? diaMadrid(fin) : hoy);
      return tarde ? [{ at: fin ? Date.parse(fin) : ahora.getTime(), bien: false }] : [];
    }),
  );
  return lista.sort((a, b) => a.at - b.at);
}

const enPlazo = (i: Incidencia, ahora: Date): boolean | null => {
  if (i.respondidaAt) return i.respondidaAt <= i.responderAntes;
  // Si se cierra o se media antes de contestar, solo cuenta como tarde cuando el plazo ya había vencido.
  const fin = i.cerradaAt ?? ahora.toISOString();
  return fin > i.responderAntes ? false : null;
};

function mejorRacha(c: Cumplimiento[]): number {
  let mejor = 0;
  let actual = 0;
  for (const x of c) {
    actual = x.bien ? actual + 1 : 0;
    mejor = Math.max(mejor, actual);
  }
  return mejor;
}

/** Últimos meses naturales de Madrid, AAAA-MM. */
function ultimosMeses(ahora: Date): string[] {
  const [a, m] = diaMadrid(ahora).split('-').map(Number) as [number, number];
  return Array.from({ length: MESES_TENDENCIA }, (_, i) =>
    new Date(Date.UTC(a, m - MESES_TENDENCIA + i, 1)).toISOString().slice(0, 7),
  );
}

/** `proyectos` son todos los de la empresa en ese papel. */
export function calcularReputacion(proyectos: Proyecto[], parte: Parte, ahora: Date): Reputacion {
  const otra = otraParte(parte);
  const t = ahora.getTime();
  const reciente = (at: string | null, ventana: number) => at !== null && t - Date.parse(at) <= ventana;

  const todas = proyectos.flatMap((p) => {
    const v = p.valoraciones[otra];
    return v && valoracionesVisibles(p, ahora) ? [{ p, v }] : [];
  });
  const ultimas = todas.filter(({ v }) => reciente(v.at, VENTANA)).sort((a, b) => b.v.at.localeCompare(a.v.at));
  const nota = media(ultimas.map(({ v }) => notaDe(v)));

  const cumple = cumplimientos(proyectos, parte, ahora);
  const delAno = cumple.filter((c) => t - c.at <= VENTANA);
  const bien = delAno.filter((c) => c.bien).length;
  const ultimoFallo = cumple.map((c) => c.bien).lastIndexOf(false);

  const recibidas = proyectos
    .flatMap((p) => p.incidencias.filter((i) => i.de === otra).map((i) => ({ i, p })))
    .sort((a, b) => b.i.abiertaAt.localeCompare(a.i.abiertaAt));
  const aFila = ({ i, p }: (typeof recibidas)[number]): IncidenciaRecibida => ({
    id: i.id,
    proyectoId: p.id,
    proyecto: p.titulo,
    con: p[otra].nombre,
    tipo: i.tipo,
    estado: i.estado,
    urgente: i.urgente,
    abiertaAt: i.abiertaAt,
    cerradaAt: i.cerradaAt,
    mediada: i.mediadaAt !== null,
    enPlazo: enPlazo(i, ahora),
  });
  // Las del mes son las abiertas en él y también las anteriores que se cerraron en él o siguen abiertas.
  const delMes = recibidas.filter(
    ({ i }) => estaAbierta(i) || reciente(i.abiertaAt, MES) || reciente(i.cerradaAt, MES),
  );
  const abiertasMes = recibidas.filter(({ i }) => reciente(i.abiertaAt, MES)).map(aFila);
  const sinSolucion = recibidas.filter(({ i }) => i.estado === 'sin_acuerdo' && reciente(i.cerradaAt, VENTANA));
  const atribuidas = sinSolucion.filter(({ i }) => i.responsable === parte).length;

  const pct = porcentaje(bien, delAno.length);
  const notaCorta = unDecimal(nota);
  const requisitos = (n: Exclude<Nivel, 'nuevo'>): Requisito[] => {
    const r = EXIGE[n];
    return [
      { que: 'valoraciones', actual: ultimas.length, meta: r.valoraciones, cumple: ultimas.length >= r.valoraciones },
      { que: 'nota', actual: notaCorta, meta: r.nota, cumple: notaCorta !== null && notaCorta >= r.nota },
      { que: 'a_tiempo', actual: pct, meta: r.aTiempo, cumple: pct !== null && pct >= r.aTiempo },
      { que: 'sin_solucion', actual: atribuidas, meta: 0, cumple: atribuidas === 0 },
    ];
  };
  let nivel: Nivel = 'nuevo';
  let siguiente: Reputacion['siguiente'] = null;
  for (const n of ['fiable', 'destacado', 'referente'] as const) {
    const lista = requisitos(n);
    if (lista.every((r) => r.cumple)) {
      nivel = n;
      continue;
    }
    const avance = (r: Requisito) => (r.cumple ? 1 : r.meta === 0 ? 0 : Math.min(1, (r.actual ?? 0) / r.meta));
    const progreso = Math.min(99, Math.floor(media(lista.map(avance))! * 100));
    siguiente = { nivel: n, requisitos: lista, progreso };
    break;
  }

  const porOtra = new Map<string, number>();
  for (const p of proyectos.filter(firmado)) porOtra.set(p[otra].id, (porOtra.get(p[otra].id) ?? 0) + 1);
  const logro = (id: IdLogro, progreso: number, meta: number): Logro => ({
    id,
    progreso: Math.min(progreso, meta),
    meta,
    conseguido: progreso >= meta,
  });

  return {
    parte,
    nota: notaCorta,
    valoraciones: ultimas.length,
    faltan: Math.max(0, MIN_VALORACIONES - ultimas.length),
    repetirian: porcentaje(ultimas.filter(({ v }) => v.repetiria).length, ultimas.length),
    criterios: CRITERIOS[otra].map((clave) => ({
      clave,
      nota: unDecimal(media(ultimas.map(({ v }) => v.puntos[clave]!))),
    })),
    tendencia: ultimosMeses(ahora).map((mes) => {
      const suyas = todas.filter(({ v }) => diaMadrid(v.at).startsWith(mes));
      return { mes, nota: unDecimal(media(suyas.map(({ v }) => notaDe(v)))), cuantas: suyas.length };
    }),
    aTiempo: { bien, total: delAno.length, porcentaje: pct, racha: cumple.length - 1 - ultimoFallo },
    mes: {
      desde: new Date(t - MES).toISOString(),
      abiertas: abiertasMes.length,
      resueltas: recibidas.filter(({ i }) => i.estado === 'resuelta' && reciente(i.cerradaAt, MES)).length,
      mediadas: recibidas.filter(({ i }) => reciente(i.mediadaAt, MES)).length,
      enPlazo: abiertasMes.filter((i) => i.enPlazo === true).length,
      tarde: abiertasMes.filter((i) => i.enPlazo === false).length,
    },
    incidenciasMes: delMes.map(aFila),
    sinCerrar: recibidas.filter(({ i }) => estaAbierta(i)).map(aFila),
    sinSolucion: sinSolucion.map(aFila),
    nivel,
    siguiente,
    logros: [
      logro('primera', cumple.filter((c) => c.bien).length, 1),
      logro('racha', mejorRacha(cumple), 5),
      logro('responde', recibidas.filter(({ i }) => enPlazo(i, ahora) === true).length, 5),
      logro('sin_mediar', recibidas.filter(({ i }) => i.estado === 'resuelta' && !i.mediadaAt).length, 3),
      logro('repiten', Math.max(0, ...porOtra.values()), 2),
      logro('pleno', todas.filter(({ v }) => notaDe(v) === 5).length, 1),
    ],
    opiniones: ultimas.slice(0, 6).map(({ p, v }) => ({
      proyecto: p.titulo,
      de: p[otra].nombre,
      comentario: v.comentario,
      nota: unDecimal(notaDe(v))!,
      repetiria: v.repetiria,
      at: v.at,
    })),
  };
}

export const publica = (r: Reputacion): ReputacionPublica => ({
  nota: r.faltan ? null : r.nota,
  valoraciones: r.valoraciones,
  nivel: r.nivel,
  aTiempo: r.faltan ? null : r.aTiempo.porcentaje,
});

/** Una empresa con la que se ha trabajado, vista desde la otra. */
export interface Relacion {
  empresa: { id: string; nombre: string };
  proyectos: number;
  enMarcha: number;
  /** Suma de las entregas aprobadas. */
  aprobadoCent: number;
  /** Media de las notas que le has puesto tú. */
  tuNota: number | null;
  incidencias: number;
  sinCerrar: number;
  desde: string;
  confianza: boolean;
}

/** Primero las de confianza; después, con las que más se trabaja. */
export function calcularRelaciones(proyectos: Proyecto[], parte: Parte, confianza: ReadonlySet<string>): Relacion[] {
  const otra = otraParte(parte);
  const grupos = new Map<string, Proyecto[]>();
  for (const p of proyectos.filter(firmado)) grupos.set(p[otra].id, [...(grupos.get(p[otra].id) ?? []), p]);
  return [...grupos.values()]
    .map((lista): Relacion => {
      const incidencias = lista.flatMap((p) => p.incidencias);
      const entregas = lista.flatMap((p) => p.entregas);
      const notas = lista.flatMap((p) => p.valoraciones[parte] ?? []);
      return {
        empresa: lista[0]![otra],
        proyectos: lista.length,
        enMarcha: lista.filter((p) => !terminado(p) && !cancelado(p)).length,
        aprobadoCent: entregas.filter((e) => e.estado === 'aprobada').reduce((s, e) => s + e.importeCent, 0),
        tuNota: unDecimal(media(notas.map(notaDe))),
        incidencias: incidencias.length,
        sinCerrar: incidencias.filter(estaAbierta).length,
        desde: lista.map((p) => p.creadoAt).sort()[0]!,
        confianza: confianza.has(lista[0]![otra].id),
      };
    })
    .sort(
      (a, b) =>
        Number(b.confianza) - Number(a.confianza) || b.proyectos - a.proyectos || b.aprobadoCent - a.aprobadoCent,
    );
}
