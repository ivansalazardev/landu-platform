import { diaMadrid, sumarDiasLaborables, sumarHorasLaborables } from './plazos.js';

export type Parte = 'cliente' | 'proveedor';
export type Autor = Parte | 'landu';
export const otraParte = (p: Parte): Parte => (p === 'cliente' ? 'proveedor' : 'cliente');

export interface EmpresaRef {
  id: string;
  nombre: string;
}
export interface Firma {
  persona: string;
  at: string;
}
/** Cada vez que el proveedor envía una entrega. `evidencias` va en el orden de los criterios; vacía si no se cumple. */
export interface Envio {
  vuelta: number;
  evidencias: string[];
  enviadoAt: string;
  revisarAntes: string;
  revisadoAt: string | null;
  /** Quién aprobó o pidió cambios: lo aprobado lo paga el cliente al proveedor, fuera de Landu. */
  revisadoPor: string | null;
  motivo: string | null;
}
export type EstadoEntrega = 'pendiente' | 'en_curso' | 'enviada' | 'cambios' | 'aprobada';
export interface Entrega {
  id: string;
  titulo: string;
  importeCent: number;
  /** Día acordado, AAAA-MM-DD. */
  vence: string;
  criterios: string[];
  estado: EstadoEntrega;
  envios: Envio[];
}
export const TIPOS_INCIDENCIA = ['fallo', 'incompleto', 'retraso', 'sin_respuesta', 'pago', 'otro'] as const;
export type TipoIncidencia = (typeof TIPOS_INCIDENCIA)[number];
export type EstadoIncidencia = 'abierta' | 'respondida' | 'mediacion' | 'propuesta' | 'resuelta' | 'sin_acuerdo';
export interface Incidencia {
  id: string;
  de: Parte;
  tipo: TipoIncidencia;
  entregaId: string | null;
  urgente: boolean;
  estado: EstadoIncidencia;
  abiertaAt: string;
  responderAntes: string;
  respondidaAt: string | null;
  mediadaAt: string | null;
  cerradaAt: string | null;
  medida: string | null;
  acepta: Record<Parte, boolean>;
  /** A quién atribuye Landu que se cierre sin solución. `null`: a ninguno. */
  responsable: Parte | null;
}
export interface Mensaje {
  id: string;
  incidenciaId: string | null;
  de: Autor;
  persona: string;
  texto: string;
  at: string;
}
export const CRITERIOS = {
  /** Lo que el cliente puntúa del proveedor. */
  cliente: ['plazos', 'calidad', 'trato', 'respuesta'],
  /** Lo que el proveedor puntúa del cliente. */
  proveedor: ['explica', 'revisa', 'paga'],
} as const;
export interface Valoracion {
  puntos: Record<string, number>;
  repetiria: boolean;
  comentario: string;
  at: string;
}
/** La pide una parte y la acepta la otra. Antes de aceptar el acuerdo basta con que lo diga una. */
export interface Cancelacion extends Firma {
  de: Parte;
  motivo: string;
  /** Vacía mientras falta la respuesta de la otra parte. */
  cerradaAt: string | null;
}
export interface Proyecto {
  id: string;
  /** Sube con cada paso; sirve para rechazar decisiones tomadas sobre una pantalla antigua. */
  version: number;
  titulo: string;
  resumen: string;
  condiciones: string;
  cliente: EmpresaRef;
  proveedor: EmpresaRef;
  creadoAt: string;
  firmas: Record<Parte, Firma | null>;
  entregas: Entrega[];
  incidencias: Incidencia[];
  mensajes: Mensaje[];
  valoraciones: Record<Parte, Valoracion | null>;
  cancelacion: Cancelacion | null;
}

export type Accion =
  | { tipo: 'aceptar_acuerdo' }
  | { tipo: 'enviar'; entregaId: string; evidencias: string[] }
  | { tipo: 'aprobar'; entregaId: string }
  | { tipo: 'pedir_cambios'; entregaId: string; motivo: string }
  | { tipo: 'abrir'; motivo: TipoIncidencia; entregaId: string | null; urgente: boolean; texto: string }
  | { tipo: 'responder'; incidenciaId: string; texto: string }
  | { tipo: 'resolver'; incidenciaId: string }
  | { tipo: 'mediar'; incidenciaId: string; texto: string }
  | { tipo: 'contestar_medida'; incidenciaId: string; acepta: boolean }
  | { tipo: 'mensaje'; texto: string }
  | { tipo: 'cancelar'; motivo: string }
  | { tipo: 'contestar_cancelacion'; acepta: boolean }
  | { tipo: 'valorar'; puntos: Record<string, number>; repetiria: boolean; comentario: string };
export type AccionLandu =
  | { tipo: 'proponer'; incidenciaId: string; medida: string }
  | { tipo: 'cerrar_sin_acuerdo'; incidenciaId: string; motivo: string; responsable: Parte | null }
  | { tipo: 'contestar_cancelacion'; acepta: boolean }
  | { tipo: 'mensaje'; texto: string };

export interface Contexto {
  persona: string;
  ahora: Date;
  nuevoId: () => string;
}

export class ReglaError extends Error {}
export function exige(condicion: unknown, motivo: string): asserts condicion {
  if (!condicion) throw new ReglaError(motivo);
}

export const DIAS_REVISION = 5;
export const DIAS_RESPUESTA = 2;
export const HORAS_URGENTE = 4;
/** Días que tiene la segunda parte para valorar desde que valora la primera. */
export const DIAS_VALORAR = 14;
const DIA = 86_400_000;

export const firmado = (p: Proyecto) => Boolean(p.firmas.cliente && p.firmas.proveedor);
export const terminado = (p: Proyecto) => p.entregas.every((e) => e.estado === 'aprobada');
export const cancelado = (p: Proyecto) => Boolean(p.cancelacion?.cerradaAt);
export const estaAbierta = (i: Incidencia) => i.estado !== 'resuelta' && i.estado !== 'sin_acuerdo';
/** Una incidencia del cliente sin cerrar impide aprobar y pagar esa entrega. */
export const bloqueada = (p: Proyecto, entregaId: string) =>
  p.incidencias.some((i) => i.de === 'cliente' && i.entregaId === entregaId && estaAbierta(i));

/** Las que quedaron abiertas al terminar. Las posteriores no cuentan: si no, abrir una serviría para callar al otro. */
function pendientesDeCerrar(p: Proyecto): boolean {
  const fin = p.cancelacion?.cerradaAt ?? p.entregas.at(-1)?.envios.at(-1)?.revisadoAt ?? '';
  return p.incidencias.some((i) => estaAbierta(i) && i.abiertaAt <= fin);
}

/**
 * Día que se le puede exigir al proveedor: el acordado más lo que el cliente se haya pasado revisando.
 * `null` si cuando pudo empezar ya había vencido.
 */
export function fechaExigible(p: Proyecto, e: Entrega): string | null {
  const previas = p.entregas.slice(0, p.entregas.indexOf(e));
  const dia = (at: string) => Date.parse(diaMadrid(at));
  const retraso = previas
    .flatMap((x) => x.envios)
    .reduce((s, v) => s + (v.revisadoAt ? Math.max(0, dia(v.revisadoAt) - dia(v.revisarAntes)) : 0), 0);
  const limite = new Date(Date.parse(e.vence) + retraso).toISOString().slice(0, 10);
  const firmas = [p.firmas.cliente?.at ?? '', p.firmas.proveedor?.at ?? ''].sort();
  const empieza = previas.length ? previas.at(-1)!.envios.at(-1)?.revisadoAt : firmas[1];
  return empieza && diaMadrid(empieza) > limite ? null : limite;
}

/** Cuándo se cierran las valoraciones: si uno ya ha valorado, el otro no puede dejarlo en suspenso. */
export function cierreValoraciones(p: Proyecto): string | null {
  const { cliente, proveedor } = p.valoraciones;
  if (cliente && proveedor) return cliente.at > proveedor.at ? cliente.at : proveedor.at;
  const una = cliente ?? proveedor;
  return una && new Date(Date.parse(una.at) + DIAS_VALORAR * DIA).toISOString();
}
export function valoracionesVisibles(p: Proyecto, ahora: Date): boolean {
  const cierre = cierreValoraciones(p);
  return cierre !== null && Date.parse(cierre) <= ahora.getTime();
}

/** Lo que ya no se puede hacer en un proyecto cancelado. Lo que quedó abierto sí se puede cerrar. */
const SOLO_EN_MARCHA: string[] = [
  'aceptar_acuerdo',
  'enviar',
  'aprobar',
  'pedir_cambios',
  'abrir',
  'cancelar',
  'contestar_cancelacion',
];

function aplicar(p: Proyecto, autor: Autor, accion: Accion | AccionLandu, ctx: Contexto): Proyecto {
  const n = structuredClone(p);
  const at = ctx.ahora.toISOString();
  const decir = (texto: string, incidenciaId: string | null = null) =>
    n.mensajes.push({ id: ctx.nuevoId(), incidenciaId, de: autor, persona: ctx.persona, texto, at });
  const entrega = (id: string) => {
    const e = n.entregas.find((x) => x.id === id);
    exige(e, 'Esa entrega no existe en este proyecto.');
    return e;
  };
  const incidencia = (id: string) => {
    const i = n.incidencias.find((x) => x.id === id);
    exige(i, 'Esa incidencia no existe en este proyecto.');
    exige(estaAbierta(i), 'Esta incidencia ya está cerrada.');
    return i;
  };
  const cerrar = (i: Incidencia, estado: 'resuelta' | 'sin_acuerdo') => {
    i.estado = estado;
    i.cerradaAt = at;
  };
  exige(!cancelado(n) || !SOLO_EN_MARCHA.includes(accion.tipo), 'Este proyecto está cancelado.');
  if (accion.tipo !== 'mensaje') n.version += 1;

  switch (accion.tipo) {
    case 'mensaje':
      decir(accion.texto);
      return n;

    case 'aceptar_acuerdo':
      exige(autor !== 'landu' && !n.firmas[autor], 'Ya has aceptado este acuerdo.');
      n.firmas[autor] = { persona: ctx.persona, at };
      if (firmado(n) && n.entregas[0]) n.entregas[0].estado = 'en_curso';
      return n;

    case 'enviar': {
      const e = entrega(accion.entregaId);
      exige(autor === 'proveedor', 'Solo el proveedor envía las entregas.');
      exige(e.estado === 'en_curso' || e.estado === 'cambios', 'Esta entrega no se puede enviar ahora.');
      exige(accion.evidencias.length === e.criterios.length, 'Falta contestar alguno de los puntos acordados.');
      exige(accion.evidencias.some(Boolean), 'Explica al menos cómo se cumple uno de los puntos acordados.');
      e.envios.push({
        vuelta: e.envios.length + 1,
        evidencias: accion.evidencias,
        enviadoAt: at,
        revisarAntes: sumarDiasLaborables(ctx.ahora, DIAS_REVISION).toISOString(),
        revisadoAt: null,
        revisadoPor: null,
        motivo: null,
      });
      e.estado = 'enviada';
      return n;
    }

    case 'aprobar':
    case 'pedir_cambios': {
      const e = entrega(accion.entregaId);
      exige(autor === 'cliente', 'Solo el cliente revisa las entregas.');
      exige(e.estado === 'enviada', 'Esta entrega no está pendiente de revisar.');
      const envio = e.envios.at(-1)!;
      if (accion.tipo === 'pedir_cambios') {
        e.estado = 'cambios';
        envio.motivo = accion.motivo;
      } else {
        exige(!bloqueada(n, e.id), 'Hay una incidencia abierta sobre esta entrega. Ciérrala antes de aprobar.');
        e.estado = 'aprobada';
        const siguiente = n.entregas[n.entregas.indexOf(e) + 1];
        if (siguiente) siguiente.estado = 'en_curso';
        // Terminado, ya no queda nada que cancelar.
        else if (terminado(n)) n.cancelacion = null;
      }
      envio.revisadoAt = at;
      envio.revisadoPor = ctx.persona;
      return n;
    }

    case 'abrir': {
      exige(autor !== 'landu', 'Landu no abre incidencias.');
      exige(firmado(n), 'El proyecto todavía no ha empezado.');
      if (accion.entregaId) entrega(accion.entregaId);
      const id = ctx.nuevoId();
      const limite = accion.urgente
        ? sumarHorasLaborables(ctx.ahora, HORAS_URGENTE)
        : sumarDiasLaborables(ctx.ahora, DIAS_RESPUESTA);
      n.incidencias.push({
        id,
        de: autor,
        tipo: accion.motivo,
        entregaId: accion.entregaId,
        urgente: accion.urgente,
        estado: 'abierta',
        abiertaAt: at,
        responderAntes: limite.toISOString(),
        respondidaAt: null,
        mediadaAt: null,
        cerradaAt: null,
        medida: null,
        acepta: { cliente: false, proveedor: false },
        responsable: null,
      });
      decir(accion.texto, id);
      return n;
    }

    case 'responder': {
      const i = incidencia(accion.incidenciaId);
      if (autor !== 'landu' && autor !== i.de && i.estado === 'abierta') {
        i.estado = 'respondida';
        i.respondidaAt = at;
      }
      decir(accion.texto, i.id);
      return n;
    }

    case 'resolver': {
      const i = incidencia(accion.incidenciaId);
      exige(autor === i.de, 'Solo quien abrió la incidencia puede darla por resuelta.');
      cerrar(i, 'resuelta');
      return n;
    }

    case 'mediar': {
      const i = incidencia(accion.incidenciaId);
      const sinContestar = i.estado === 'abierta' && Date.parse(i.responderAntes) < ctx.ahora.getTime();
      exige(
        i.estado === 'respondida' || sinContestar,
        i.estado === 'abierta'
          ? 'Antes hay que esperar a que respondan o a que venza su plazo.'
          : 'Landu ya está mediando.',
      );
      i.estado = 'mediacion';
      i.mediadaAt = at;
      decir(accion.texto, i.id);
      return n;
    }

    case 'contestar_medida': {
      const i = incidencia(accion.incidenciaId);
      exige(autor !== 'landu' && i.estado === 'propuesta', 'No hay ninguna salida propuesta que contestar.');
      if (!accion.acepta) {
        i.estado = 'mediacion';
        i.acepta = { cliente: false, proveedor: false };
        decir('No acepto la salida propuesta.', i.id);
        return n;
      }
      exige(!i.acepta[autor], 'Ya la has aceptado. Falta la otra parte.');
      i.acepta[autor] = true;
      decir('Acepto la salida propuesta.', i.id);
      if (i.acepta.cliente && i.acepta.proveedor) cerrar(i, 'resuelta');
      return n;
    }

    case 'valorar': {
      exige(autor !== 'landu' && !n.valoraciones[autor], 'Ya has enviado tu valoración.');
      exige(terminado(n) || (cancelado(n) && firmado(n)), 'Se valora al terminar el proyecto.');
      exige(!pendientesDeCerrar(n), 'Antes hay que cerrar las incidencias abiertas.');
      exige(!valoracionesVisibles(n, ctx.ahora), 'El plazo para valorar este proyecto ha terminado.');
      const claves: readonly string[] = CRITERIOS[autor];
      exige(
        Object.keys(accion.puntos).length === claves.length &&
          claves.every((c) => [1, 2, 3, 4, 5].includes(accion.puntos[c]!)),
        'Puntúa todos los apartados del 1 al 5.',
      );
      n.valoraciones[autor] = {
        puntos: accion.puntos,
        repetiria: accion.repetiria,
        comentario: accion.comentario,
        at,
      };
      return n;
    }

    case 'cancelar': {
      exige(autor !== 'landu', 'Landu no pide cancelar un proyecto.');
      exige(!terminado(n), 'Este proyecto ya ha terminado.');
      exige(!n.cancelacion, 'Ya hay una petición para cancelarlo.');
      n.cancelacion = { de: autor, persona: ctx.persona, motivo: accion.motivo, at, cerradaAt: firmado(n) ? null : at };
      return n;
    }

    case 'contestar_cancelacion': {
      const c = n.cancelacion;
      exige(c, 'Nadie ha pedido cancelar este proyecto.');
      if (!accion.acepta) {
        n.cancelacion = null;
        decir(
          `${autor === c.de ? 'Retiro la petición de cancelar' : 'No acepto cancelar'} el proyecto. Motivo que se dio: ${c.motivo}`,
        );
        return n;
      }
      exige(autor !== c.de, 'Tiene que aceptarlo la otra parte.');
      // Lo entregado se decide antes: si no, cancelar serviría para no pagar un trabajo ya hecho.
      exige(!n.entregas.some((e) => e.estado === 'enviada'), 'Antes hay que aprobar o devolver la entrega enviada.');
      c.cerradaAt = at;
      return n;
    }

    case 'proponer': {
      const i = incidencia(accion.incidenciaId);
      exige(autor === 'landu' && i.estado === 'mediacion', 'Solo se propone una salida durante la mediación.');
      i.estado = 'propuesta';
      i.medida = accion.medida;
      i.acepta = { cliente: false, proveedor: false };
      decir(accion.medida, i.id);
      return n;
    }

    case 'cerrar_sin_acuerdo': {
      const i = incidencia(accion.incidenciaId);
      exige(
        autor === 'landu' && (i.estado === 'mediacion' || i.estado === 'propuesta'),
        'Solo Landu cierra sin acuerdo, y después de mediar.',
      );
      i.responsable = accion.responsable;
      cerrar(i, 'sin_acuerdo');
      decir(accion.motivo, i.id);
      return n;
    }
  }
}

/** Devuelve el proyecto tras la acción, sin tocar el original. Si no se puede hacer, lanza `ReglaError`. */
export const actuar = (p: Proyecto, parte: Parte, accion: Accion, ctx: Contexto) => aplicar(p, parte, accion, ctx);
export const actuarLandu = (p: Proyecto, accion: AccionLandu, ctx: Contexto) => aplicar(p, 'landu', accion, ctx);

export type Pestana = 'acuerdo' | 'entregas' | 'incidencias' | 'valoracion';
export interface Tarea {
  proyectoId: string;
  proyecto: string;
  para: Autor;
  que:
    | 'aceptar'
    | 'enviar'
    | 'corregir'
    | 'revisar'
    | 'responder'
    | 'confirmar'
    | 'contestar_medida'
    | 'mediar'
    | 'contestar_cancelacion'
    | 'valorar';
  detalle: string;
  /** Fecha y hora o, en las entregas, día acordado. */
  antesDe: string | null;
  vencida: boolean;
  pestana: Pestana;
}

/** De quién es cada siguiente paso. Las incidencias van primero. */
export function tareas(p: Proyecto, ahora: Date): Tarea[] {
  const lista: Tarea[] = [];
  const pon = (para: Autor, que: Tarea['que'], pestana: Pestana, detalle: string, antesDe: string | null = null) => {
    const limite =
      antesDe?.length === 10 ? antesDe < diaMadrid(ahora) : antesDe && Date.parse(antesDe) < ahora.getTime();
    lista.push({
      proyectoId: p.id,
      proyecto: p.titulo,
      para,
      que,
      detalle,
      antesDe,
      vencida: Boolean(limite),
      pestana,
    });
  };
  const partes = ['cliente', 'proveedor'] as const;
  if (!firmado(p)) {
    if (cancelado(p)) return lista;
    for (const x of partes) if (!p.firmas[x]) pon(x, 'aceptar', 'acuerdo', '');
    return lista;
  }
  if (p.cancelacion && !cancelado(p))
    pon(otraParte(p.cancelacion.de), 'contestar_cancelacion', 'acuerdo', p.cancelacion.motivo);
  for (const i of p.incidencias.filter(estaAbierta)) {
    const texto = p.mensajes.find((m) => m.incidenciaId === i.id)?.texto ?? '';
    if (i.estado === 'abierta') pon(otraParte(i.de), 'responder', 'incidencias', texto, i.responderAntes);
    if (i.estado === 'respondida') pon(i.de, 'confirmar', 'incidencias', texto);
    if (i.estado === 'mediacion') pon('landu', 'mediar', 'incidencias', texto);
    if (i.estado === 'propuesta')
      for (const x of partes) if (!i.acepta[x]) pon(x, 'contestar_medida', 'incidencias', i.medida ?? '');
  }
  for (const e of cancelado(p) ? [] : p.entregas) {
    if (e.estado === 'en_curso') pon('proveedor', 'enviar', 'entregas', e.titulo, fechaExigible(p, e));
    if (e.estado === 'cambios') pon('proveedor', 'corregir', 'entregas', e.titulo);
    if (e.estado === 'enviada') pon('cliente', 'revisar', 'entregas', e.titulo, e.envios.at(-1)!.revisarAntes);
  }
  if ((terminado(p) || cancelado(p)) && !pendientesDeCerrar(p) && !valoracionesVisibles(p, ahora))
    for (const x of partes) if (!p.valoraciones[x]) pon(x, 'valorar', 'valoracion', '', cierreValoraciones(p));
  return lista;
}

/** Lo que puede ver una parte: la valoración de la otra se oculta hasta que se cierran. */
export function vistaDe(p: Proyecto, parte: Parte, ahora: Date): Proyecto {
  if (valoracionesVisibles(p, ahora)) return p;
  return { ...p, valoraciones: { ...p.valoraciones, [otraParte(parte)]: null } };
}
