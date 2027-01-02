import type { TipoAviso } from '@landu/contracts';
import {
  admitePropuestas,
  cancelado,
  type Criterios,
  type Licitacion,
  otraParte,
  presentada,
  tareas,
  tareasReto,
  type Autor,
  type Proyecto,
  type RetoZona,
  type Tarea,
  type TareaReto,
} from '@landu/core';

/**
 * De una empresa, solo a sus responsables. `encajan`: a los proveedores que cumplen esos criterios y han pedido que se
 * les avise de cada reto nuevo, menos a los que ya les llegaba con los anteriores (`antes`) y a `salvo`.
 */
export type Destino =
  | { empresaId: string }
  | { personaId: string }
  | 'landu'
  | { encajan: Criterios; antes: Criterios | null; salvo: string[] };
export interface Aviso {
  para: Destino;
  asunto: string;
  texto: string;
  /** Pantalla de la zona o, si empieza por `/`, página de la web. Los de Landu abren siempre su panel. */
  ruta: string;
  /** No repetirlo si ya salió uno igual hace menos de un día. */
  unaVezAlDia?: boolean;
  /** Si es de los que se pueden dejar de recibir. */
  tipo?: TipoAviso;
}

const FECHA = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
/** La confirmación de que se han recibido, para quien las acepta. */
export const avisoDeCondiciones = (a: { personaId: string; empresa: string; version: string }): Aviso => ({
  para: { personaId: a.personaId },
  asunto: 'Has aceptado las condiciones de uso de Landu',
  texto: `Has aceptado las condiciones de uso de Landu en nombre de ${a.empresa}. Es la versión del ${FECHA.format(new Date(a.version))}. Ábrela para guardarla o imprimirla. Si no has sido tú, contesta a este correo.`,
  ruta: `/condiciones-aceptadas/${a.version}`,
});

const TAREA: Record<Tarea['que'], string> = {
  aceptar: 'Tienes un acuerdo por leer y aceptar',
  enviar: 'Ya puedes preparar la siguiente entrega',
  corregir: 'Te han pedido cambios en una entrega',
  revisar: 'Tienes una entrega por revisar',
  responder: 'Han abierto una incidencia y falta tu respuesta',
  confirmar: 'Han contestado a tu incidencia',
  contestar_medida: 'Landu propone una salida a la incidencia',
  mediar: 'Han pedido que medie Landu',
  contestar_cancelacion: 'Han pedido cancelar el proyecto',
  valorar: 'Cuenta cómo ha ido el proyecto',
};
const TAREA_RETO: Partial<Record<TareaReto['que'], string>> = {
  publicar: 'Tu reto está listo para que lo revises',
  proponer: 'Landu te invita a un reto',
  corregir_propuesta: 'Landu te pide cambios en tu propuesta',
  evaluar: 'Hay una propuesta por evaluar',
  pasar: 'Hay un mensaje por revisar',
  invitar: 'Hay un reto sin proveedores invitados',
};
const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
const plazo = (antesDe: string | null) =>
  antesDe ? ` Plazo: ${dia.format(new Date(antesDe.length === 10 ? `${antesDe}T12:00:00Z` : antesDe))}.` : '';

const conHora = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Madrid',
});
export const avisoDeLicitacion = (empresaId: string, l: Licitacion): Aviso => ({
  para: { empresaId },
  asunto: `La licitación que guardaste cierra el ${dia.format(new Date(l.cierra))}`,
  texto: [
    `«${l.titulo}», de ${l.organismo}.`,
    `Admite ofertas hasta el ${conHora.format(new Date(l.cierra))}, hora peninsular. Confírmalo en el anuncio oficial: es el que manda.`,
    'Si ya no te interesa, quítala de tus guardadas y no te avisaremos más.',
  ].join('\n\n'),
  ruta: `licitaciones/${l.ruta}`,
  tipo: 'licitaciones',
});

/** Los correos dicen qué ha pasado y dónde, sin repetir lo que se ha escrito: eso se lee dentro. */
export function avisosDeProyecto(antes: Proyecto | null, p: Proyecto, ahora: Date): Aviso[] {
  const clave = (t: Tarea) => [t.para, t.que, t.detalle, t.antesDe].join('|');
  const previas = new Set(antes ? tareas(antes, ahora).map(clave) : []);
  const destino = (x: Autor): Destino => (x === 'landu' ? 'landu' : { empresaId: p[x].id });
  const lista = tareas(p, ahora)
    .filter((t) => !previas.has(clave(t)))
    .map((t): Aviso => ({
      para: destino(t.para),
      asunto: TAREA[t.que],
      texto: `Proyecto «${p.titulo}».${plazo(t.antesDe)}`,
      ruta: `proyectos/${p.id}/${t.pestana}`,
    }));
  for (const m of p.mensajes.slice(antes?.mensajes.length ?? 0)) {
    if (m.incidenciaId || m.de === 'landu') continue;
    lista.push({
      para: destino(otraParte(m.de)),
      asunto: 'Tienes un mensaje nuevo',
      texto: `Proyecto «${p.titulo}».`,
      ruta: `proyectos/${p.id}/mensajes`,
      tipo: 'mensajes',
    });
  }
  if (antes && cancelado(p) && !cancelado(antes))
    for (const x of ['cliente', 'proveedor'] as const)
      lista.push({
        para: destino(x),
        asunto: 'El proyecto queda cancelado',
        texto: `Proyecto «${p.titulo}». Lo que ya estaba aprobado no cambia.`,
        ruta: `proyectos/${p.id}/acuerdo`,
      });
  return lista;
}

export function avisosDeReto(antes: RetoZona | null, r: RetoZona, ahora: Date, deLandu = false): Aviso[] {
  const clave = (t: TareaReto) => `${t.que}|${t.empresaId}`;
  const previas = new Set(antes ? tareasReto(antes, ahora).map(clave) : []);
  const texto = `Reto «${r.titulo}».`;
  const ruta = `retos/${r.id}`;
  const lista: Aviso[] = [];
  const pon = (para: Destino, asunto: string, mas = '', tipo?: TipoAviso) =>
    lista.push({ para, asunto, texto: `${texto}${mas}`, ruta, tipo });
  const cliente = { empresaId: r.cliente.id };

  for (const t of tareasReto(r, ahora)) {
    const asunto = TAREA_RETO[t.que];
    if (asunto && !previas.has(clave(t)))
      pon(t.empresaId ? { empresaId: t.empresaId } : 'landu', asunto, plazo(t.antesDe));
  }
  // Al publicarlo y también si después se abre a más gente.
  const sigue = antes?.estado === 'borrador' || antes?.estado === 'abierto';
  const llegaba = antes?.estado === 'abierto' && antes.paraTodos ? antes.criterios : null;
  if (
    sigue &&
    r.estado === 'abierto' &&
    r.paraTodos &&
    admitePropuestas(r, ahora) &&
    JSON.stringify(llegaba) !== JSON.stringify(r.criterios)
  )
    pon(
      { encajan: r.criterios, antes: llegaba, salvo: r.candidaturas.map((c) => c.proveedor.id) },
      'Hay un reto nuevo',
      plazo(r.proponerAntes),
      'retos',
    );
  if (r.estado === 'abierto' && antes?.estado === 'elegido')
    pon(cliente, 'El acuerdo no ha salido adelante: puedes elegir otra propuesta');
  if (r.estado === 'cerrado' && antes?.estado !== 'cerrado' && deLandu)
    pon(cliente, 'El reto se ha cerrado', ' Dentro te contamos por qué.');

  for (const c of r.candidaturas) {
    const suya = { empresaId: c.proveedor.id };
    const previa = antes?.candidaturas.find((x) => x.id === c.id);
    const e = c.propuestas.at(-1)?.evaluacion;
    if (e && !previa?.propuestas.at(-1)?.evaluacion) {
      if (e.resultado === 'presentada') {
        pon(suya, 'El cliente ya puede ver tu propuesta');
        pon(cliente, 'Tienes una propuesta nueva');
      }
      if (e.resultado === 'descartada') pon(suya, 'Tu propuesta no sigue adelante', ' Dentro te contamos por qué.');
    }
    const otra = r.estado === 'elegido' && r.elegidaId !== c.id;
    if (antes?.estado === 'abierto' && (otra || r.estado === 'cerrado') && presentada(c))
      pon(suya, otra ? 'El cliente ha elegido otra propuesta' : 'El reto se ha cerrado sin elegir propuesta');
  }
  const pasos = new Map(antes?.mensajes.map((m) => [m.id, m.paso]));
  for (const m of r.mensajes) {
    if (m.paso === pasos.get(m.id) || m.paso === 'pendiente') continue;
    const proveedor = r.candidaturas.find((c) => c.id === m.candidaturaId)?.proveedor.id;
    if (m.paso === 'retenido')
      pon(
        m.de === 'cliente' ? cliente : { empresaId: proveedor! },
        'No hemos pasado tu mensaje',
        m.de === 'cliente' ? ' Escríbelo sin datos que digan quién eres.' : ' Si hace falta, escríbelo de otra manera.',
      );
    else if (proveedor)
      pon(m.de === 'cliente' ? { empresaId: proveedor } : cliente, 'Tienes un mensaje nuevo', '', 'mensajes');
    else pon(m.de === 'landu' ? cliente : 'landu', 'Tienes un mensaje nuevo', '', 'mensajes');
  }
  return lista;
}

/** Lo que se le cuenta del reto a quien tuvo la idea, que no lo puede abrir. Que se empieza a buscar ya lo sabe. */
export function novedadDeIdea(antes: RetoZona, r: RetoZona): string | null {
  if (antes.estado === r.estado) return null;
  if (r.estado === 'elegido') return 'Ya hay quien resuelva tu idea';
  if (r.estado === 'cerrado') return 'La búsqueda para tu idea se ha cerrado';
  return antes.estado === 'elegido' ? 'Se vuelve a buscar quien resuelva tu idea' : null;
}
