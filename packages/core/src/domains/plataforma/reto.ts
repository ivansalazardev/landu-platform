import { encaja, revisarCriterios, type Criterios, type PerfilProveedor } from './busqueda.js';
import { pistas, type Pista } from './contacto.js';
import {
  MAX_REPREGUNTAS,
  SIN_PERFIL,
  textosCandidato,
  textosPersona,
  type Candidato,
  type PedidoPersona,
} from './persona.js';
import { diaMadrid } from './plazos.js';
import { exige, type Autor, type Contexto, type EmpresaRef, type Entrega, type Parte } from './proyecto.js';

/** Lo que un proveedor ofrece para un reto. Si se elige, pasa tal cual al acuerdo. */
export interface Propuesta {
  solucion: string;
  /** Un trabajo parecido, sin nombres. */
  parecido: string;
  /** Soporte, garantía, propiedad y lo que haga falta dejar claro. */
  condiciones: string;
  /** Para software con cuota. Cero si no la hay. */
  cuotaMesCent: number;
  entregas: Pick<Entrega, 'titulo' | 'importeCent' | 'vence' | 'criterios'>[];
}
export type Evaluacion = 'presentada' | 'devuelta' | 'descartada';
export interface PropuestaEnviada extends Propuesta {
  vuelta: number;
  persona: string;
  at: string;
  /** Lo que decide Landu. Solo las presentadas llegan al cliente. */
  evaluacion: { resultado: Evaluacion; motivo: string; at: string } | null;
  /** Solo si se busca a una persona. */
  candidato: Candidato | null;
}
/** Un proveedor en un reto: porque Landu le ha invitado o porque se ha interesado él. */
export interface Candidatura {
  id: string;
  proveedor: EmpresaRef;
  invitada: boolean;
  desde: string;
  rechazo: { motivo: string; at: string } | null;
  /** Cuántas versiones retiró al irse. Si vuelve, solo cuentan las siguientes. */
  retiradas: number;
  /** Lo que le ha preguntado la IA al leer su prueba. `null`: todavía nada. */
  repreguntas: string[] | null;
  /** Todas las versiones, de la más antigua a la última. */
  propuestas: PropuestaEnviada[];
}
export interface MensajeReto {
  id: string;
  /** Entre el cliente y ese proveedor. `null`: entre el cliente y Landu. */
  candidaturaId: string | null;
  de: Autor;
  persona: string;
  texto: string;
  at: string;
  /** Lo que se dicen cliente y proveedor lo lee antes Landu: `pendiente` no le ha llegado al otro. */
  paso: 'pendiente' | 'pasado' | 'retenido';
}
export type EstadoReto = 'borrador' | 'abierto' | 'elegido' | 'cerrado';

/** Lo que se cuenta del reto a los proveedores. No puede delatar de quién es. */
export interface FichaReto {
  titulo: string;
  descripcion: string;
  /** Herramientas, volúmenes, límites… Lo que hace falta para proponer. */
  alcance: string;
  sector: string;
  /** Zona amplia, nunca el municipio. */
  zona: string;
  presupuesto: string;
  /** Lo que tiene que cumplir quien se presente. */
  requisitos: string;
  /** Si se busca a una persona concreta: qué tiene que saber y cómo lo demuestra. */
  persona: PedidoPersona | null;
}
export interface RetoZona extends FichaReto {
  id: string;
  version: number;
  cliente: EmpresaRef;
  creadoAt: string;
  estado: EstadoReto;
  /** Si lo ven todos los que cumplen los criterios o solo los invitados. */
  paraTodos: boolean;
  criterios: Criterios;
  /** Último día para proponer, AAAA-MM-DD. */
  proponerAntes: string;
  candidaturas: Candidatura[];
  mensajes: MensajeReto[];
  elegidaId: string | null;
  proyectoId: string | null;
  motivoCierre: string | null;
}

export type AccionReto =
  /** La versión que se tenía delante: no se publica un texto que Landu acaba de cambiar. */
  | { tipo: 'publicar'; version: number }
  /** A quién le llega. También después de publicar, por ejemplo para abrirlo a más. */
  | { tipo: 'configurar'; criterios: Criterios; paraTodos: boolean }
  | { tipo: 'elegir'; candidaturaId: string; vuelta: number }
  | { tipo: 'cerrar'; motivo: string }
  /** `respuestas`: a la prueba y a las repreguntas, en su orden. */
  | { tipo: 'proponer'; propuesta: Propuesta; respuestas?: string[] }
  | { tipo: 'rechazar'; motivo: string }
  | { tipo: 'mensaje'; candidaturaId: string | null; texto: string };
export type AccionRetoLandu =
  | { tipo: 'editar'; version: number; ficha: FichaReto; criterios: Criterios; paraTodos: boolean }
  | { tipo: 'plazo'; proponerAntes: string }
  | { tipo: 'invitar'; proveedor: EmpresaRef }
  | { tipo: 'evaluar'; candidaturaId: string; vuelta: number; resultado: Evaluacion; motivo: string }
  | { tipo: 'pasar'; mensajeId: string; pasa: boolean }
  | { tipo: 'cerrar'; motivo: string }
  | { tipo: 'mensaje'; texto: string };

/** Lo guarda el servicio cuando la IA ha leído la prueba. No puede venir del navegador. */
export type AccionEntrevista = { tipo: 'repreguntar'; preguntas: string[] };

/** Quién actúa. Cada proveedor solo toca su candidatura. */
export type Quien =
  | { parte: 'cliente'; empresa: EmpresaRef }
  | { parte: 'proveedor'; empresa: EmpresaRef; perfil: PerfilProveedor | null }
  | { parte: 'landu' };

export const admitePropuestas = (r: Pick<RetoZona, 'proponerAntes'>, ahora: Date) =>
  diaMadrid(ahora) <= r.proponerAntes;
/** La que puede ver y elegir el cliente: la última que Landu le ha presentado, si el proveedor sigue dentro. */
export const presentada = (c: Candidatura): PropuestaEnviada | null =>
  c.rechazo || c.propuestas.at(-1)?.evaluacion?.resultado === 'descartada'
    ? null
    : (c.propuestas.filter((p) => p.vuelta > c.retiradas && p.evaluacion?.resultado === 'presentada').at(-1) ?? null);
/** Se puede proponer dentro de plazo y también después, si Landu ha devuelto la última para corregirla. */
export function puedeProponer(r: RetoZona, c: Candidatura | undefined, ahora: Date): boolean {
  const ultima = c?.propuestas.at(-1)?.evaluacion?.resultado;
  return r.estado === 'abierto' && ultima !== 'descartada' && (admitePropuestas(r, ahora) || ultima === 'devuelta');
}
export const totalCent = (p: Propuesta) => p.entregas.reduce((s, e) => s + e.importeCent, 0);
/** Lo que cuesta el primer año: permite comparar un proyecto con un software de cuota. */
export const primerAnoCent = (p: Propuesta) => totalCent(p) + 12 * p.cuotaMesCent;

const PISTA: Record<Pista, string> = {
  correo: 'un correo',
  web: 'una dirección web',
  telefono: 'un teléfono',
  nombre: 'el nombre de la empresa',
};
function sinPistas(textos: string[], nombres: string[]): void {
  const halladas = pistas(textos.join('\n'), nombres);
  exige(
    !halladas.length,
    `Quita ${halladas.map((p) => PISTA[p]).join(' y ')}: hasta que se elige una propuesta no se dice qué empresa hay detrás del reto.`,
  );
}
/** Lo que en una propuesta dice quién es el proveedor. Se admite: solo sirve para que Landu lo sepa al evaluarla. */
export const seIdentifica = (p: Propuesta & { candidato?: Candidato | null }, proveedor: string): Pista[] =>
  pistas(
    [
      ...[p.solucion, p.parecido, p.condiciones],
      ...p.entregas.flatMap((e) => [e.titulo, ...e.criterios]),
      ...textosCandidato(p.candidato),
    ].join('\n'),
    [proveedor],
  );
export const textosFicha = (f: FichaReto) => [
  f.titulo,
  f.descripcion,
  f.alcance,
  f.sector,
  f.zona,
  f.presupuesto,
  f.requisitos,
  ...textosPersona(f.persona),
];

const CAMBIADO = 'Ha cambiado mientras lo mirabas. Revísalo y vuelve a intentarlo.';

export function actuarReto(
  r: RetoZona,
  quien: Quien,
  accion: AccionReto | AccionRetoLandu | AccionEntrevista,
  ctx: Contexto,
): RetoZona {
  const n = structuredClone(r);
  const at = ctx.ahora.toISOString();
  const landu = quien.parte === 'landu';
  const vivo = n.estado === 'borrador' || n.estado === 'abierto';
  const candidatura = (id: string) => {
    const c = n.candidaturas.find((x) => x.id === id);
    exige(c, 'Ese proveedor no participa en este reto.');
    return c;
  };
  /** La del proveedor que actúa. Si el reto es para todos y es la primera vez, se crea. */
  const mia = (): Candidatura => {
    exige(quien.parte === 'proveedor' && n.estado !== 'borrador', 'Este reto no te ha llegado.');
    const ya = n.candidaturas.find((x) => x.proveedor.id === quien.empresa.id);
    if (ya) return ya;
    exige(n.paraTodos && encaja(n.criterios, quien.perfil), 'Este reto no te ha llegado.');
    const nueva: Candidatura = {
      id: ctx.nuevoId(),
      proveedor: quien.empresa,
      invitada: false,
      desde: at,
      rechazo: null,
      retiradas: 0,
      repreguntas: null,
      propuestas: [],
    };
    n.candidaturas.push(nueva);
    return nueva;
  };
  if (accion.tipo !== 'mensaje') n.version += 1;

  switch (accion.tipo) {
    case 'editar':
      exige(landu && n.estado === 'borrador', 'El reto ya está publicado: no se puede cambiar.');
      exige(accion.version === r.version, CAMBIADO);
      sinPistas(textosFicha(accion.ficha), [n.cliente.nombre]);
      Object.assign(n, accion.ficha);
      n.criterios = revisarCriterios(accion.criterios, n.persona);
      n.paraTodos = accion.paraTodos;
      return n;

    case 'configurar':
      exige(quien.parte === 'cliente' && vivo, 'Este reto ya no se puede cambiar.');
      n.criterios = revisarCriterios(accion.criterios, n.persona);
      n.paraTodos = accion.paraTodos;
      return n;

    case 'plazo':
      exige(landu && vivo, 'Este reto ya no admite propuestas.');
      exige(accion.proponerAntes >= diaMadrid(ctx.ahora), 'Ese día ya ha pasado.');
      exige(
        n.estado === 'borrador' || accion.proponerAntes >= n.proponerAntes,
        'El plazo se puede ampliar, pero no recortar.',
      );
      n.proponerAntes = accion.proponerAntes;
      return n;

    case 'invitar': {
      exige(landu && vivo, 'Este reto ya no admite propuestas.');
      const ya = n.candidaturas.find((c) => c.proveedor.id === accion.proveedor.id);
      exige(!ya?.invitada, 'Ese proveedor ya está invitado.');
      if (ya) ya.invitada = true;
      else
        n.candidaturas.push({
          id: ctx.nuevoId(),
          proveedor: accion.proveedor,
          invitada: true,
          desde: at,
          rechazo: null,
          retiradas: 0,
          repreguntas: null,
          propuestas: [],
        });
      return n;
    }

    case 'publicar':
      exige(quien.parte === 'cliente' && n.estado === 'borrador', 'Este reto ya está publicado.');
      exige(accion.version === r.version, CAMBIADO);
      exige(admitePropuestas(n, ctx.ahora), 'La fecha para proponer ya ha pasado. Pide a Landu otra.');
      n.estado = 'abierto';
      return n;

    case 'repreguntar': {
      const c = mia();
      exige(n.persona && puedeProponer(n, c, ctx.ahora), 'Este reto ya no admite propuestas.');
      exige(quien.parte === 'proveedor' && quien.perfil, SIN_PERFIL);
      exige(!c.repreguntas, 'Esas preguntas ya están hechas.');
      c.repreguntas = accion.preguntas.slice(0, MAX_REPREGUNTAS);
      return n;
    }

    case 'proponer': {
      const c = mia();
      exige(
        c.propuestas.at(-1)?.evaluacion?.resultado !== 'descartada',
        'Tu propuesta para este reto está descartada.',
      );
      exige(puedeProponer(n, c, ctx.ahora), 'Este reto ya no admite propuestas.');
      const { entregas, cuotaMesCent } = accion.propuesta;
      exige(entregas.length, 'Hace falta al menos una entrega.');
      exige(entregas[0]!.vence > diaMadrid(ctx.ahora), 'La primera entrega tiene que ser posterior a hoy.');
      exige(
        entregas.every((e, x) => !x || entregas[x - 1]!.vence <= e.vence),
        'Las entregas van por orden de fecha.',
      );
      exige(totalCent(accion.propuesta) + cuotaMesCent > 0, 'Pon el precio.');
      const candidato = n.persona && quien.parte === 'proveedor' ? sePresenta(n, c, quien.perfil, accion) : null;
      c.rechazo = null;
      c.propuestas.push({
        ...accion.propuesta,
        vuelta: c.propuestas.length + 1,
        persona: ctx.persona,
        at,
        candidato,
        evaluacion: null,
      });
      return n;
    }

    case 'rechazar': {
      const c = mia();
      exige(n.estado === 'abierto' && !c.rechazo, 'Ya no se puede contestar a este reto.');
      c.rechazo = { motivo: accion.motivo, at };
      c.retiradas = c.propuestas.length;
      return n;
    }

    case 'evaluar': {
      exige(landu && n.estado === 'abierto', 'En este reto ya no se evalúan propuestas.');
      const c = candidatura(accion.candidaturaId);
      const p = c.propuestas.at(-1);
      exige(p && p.vuelta === accion.vuelta && !p.evaluacion && !c.rechazo, 'Esta propuesta ya no está por evaluar.');
      exige(accion.resultado === 'presentada' || accion.motivo, 'Explica el motivo: lo lee el proveedor.');
      p.evaluacion = { resultado: accion.resultado, motivo: accion.motivo, at };
      return n;
    }

    case 'elegir': {
      exige(quien.parte === 'cliente' && n.estado === 'abierto', 'En este reto ya no se puede elegir.');
      const p = presentada(candidatura(accion.candidaturaId));
      exige(p, 'Esa propuesta ya no está disponible.');
      exige(p.vuelta === accion.vuelta, CAMBIADO);
      exige(
        p.entregas[0]!.vence >= diaMadrid(ctx.ahora),
        'Las fechas de esta propuesta ya han pasado. Pide a Landu que el proveedor la actualice.',
      );
      n.estado = 'elegido';
      n.elegidaId = accion.candidaturaId;
      return n;
    }

    case 'cerrar':
      exige(quien.parte !== 'proveedor' && vivo, 'Este reto ya está cerrado.');
      n.estado = 'cerrado';
      n.motivoCierre = accion.motivo;
      return n;

    case 'pasar': {
      const m = n.mensajes.find((x) => x.id === accion.mensajeId);
      exige(landu && m?.paso === 'pendiente', 'Ese mensaje ya está revisado.');
      m.paso = accion.pasa ? 'pasado' : 'retenido';
      return n;
    }

    case 'mensaje': {
      exige(vivo, 'Este reto ya no admite mensajes.');
      const hilo = quien.parte === 'proveedor' ? mia().id : 'candidaturaId' in accion ? accion.candidaturaId : null;
      if (hilo) {
        const c = candidatura(hilo);
        if (quien.parte === 'cliente')
          exige(
            presentada(c) || n.mensajes.some((m) => m.candidaturaId === hilo && m.paso === 'pasado'),
            'Ese proveedor no participa en este reto.',
          );
        // El proveedor puede decir quién es: antes de llegar al cliente lo lee Landu. El cliente, no.
        if (quien.parte === 'cliente') sinPistas([accion.texto], [n.cliente.nombre]);
      }
      n.mensajes.push({
        id: ctx.nuevoId(),
        candidaturaId: hilo,
        de: quien.parte,
        persona: ctx.persona,
        texto: accion.texto,
        at,
        paso: hilo ? 'pendiente' : 'pasado',
      });
      return n;
    }
  }
}

/** Lo que demuestra quien se presenta: su perfil de hoy y la prueba entera, con las preguntas tal como se le hicieron. */
function sePresenta(
  r: RetoZona,
  c: Candidatura,
  perfil: PerfilProveedor | null,
  { respuestas = [] }: { respuestas?: string[] },
): Candidato {
  exige(perfil, SIN_PERFIL);
  const preguntas = [
    ...r.persona!.preguntas.map((pregunta) => ({ pregunta, ia: false })),
    ...(c.repreguntas ?? []).map((pregunta) => ({ pregunta, ia: true })),
  ];
  exige(
    respuestas.length === preguntas.length && respuestas.every((x) => x.trim()),
    'Falta contestar alguna pregunta de la prueba.',
  );
  const { anos, habilidades, casos } = perfil;
  return { anos, habilidades, casos, respuestas: preguntas.map((p, i) => ({ ...p, respuesta: respuestas[i]! })) };
}

/** El acuerdo no llegó a aceptarse: el cliente puede elegir otra de las propuestas presentadas. */
export function reabrir(r: RetoZona): RetoZona {
  return { ...structuredClone(r), version: r.version + 1, estado: 'abierto', elegidaId: null, proyectoId: null };
}

/** Lo que se firma sale de la propuesta elegida, sin que nadie lo vuelva a escribir. */
export function acuerdoDe(r: RetoZona) {
  const p = presentada(r.candidaturas.find((c) => c.id === r.elegidaId)!)!;
  const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
  return {
    titulo: r.titulo,
    resumen: [r.descripcion, r.alcance].filter(Boolean).join('\n\n'),
    condiciones: [
      r.requisitos ? `Lo que tiene que cumplir el proveedor: ${r.requisitos}` : '',
      r.persona?.dedicacion ? `Dedicación: ${r.persona.dedicacion}` : '',
      `Solución propuesta: ${p.solucion}`,
      p.cuotaMesCent
        ? `Cuota de ${euros.format(p.cuotaMesCent / 100)} al mes desde que se apruebe la última entrega.`
        : '',
      p.condiciones,
    ]
      .filter(Boolean)
      .join('\n\n'),
    entregas: p.entregas,
  };
}

const OCULTO = { cliente: 'Cliente confidencial', proveedor: 'Proveedor' } as const;
/** Lo que le ha llegado a quien mira: lo suyo siempre; lo del otro, si Landu lo ha pasado, y sin decir quién es. */
const mensajesPara = (r: RetoZona, parte: Parte, tapa: (hilo: string) => boolean) =>
  r.mensajes
    .filter((m) => m.de === parte || m.paso === 'pasado')
    .map((m) =>
      m.candidaturaId && m.de !== parte && m.de !== 'landu' && tapa(m.candidaturaId)
        ? { ...m, persona: m.de === 'cliente' ? 'Cliente' : 'Proveedor' }
        : m,
    );

/**
 * Lo que sale del servicio hacia un proveedor: la ficha y lo suyo. De los demás, nada, ni cuántos son. Quién es
 * el cliente solo se dice al elegido. `null` si no puede verlo.
 */
export function vistaProveedor(r: RetoZona, empresaId: string, perfil: PerfilProveedor | null): RetoZona | null {
  const c = r.candidaturas.find((x) => x.proveedor.id === empresaId);
  if (r.estado === 'borrador' || (!c && !(r.paraTodos && r.estado === 'abierto' && encaja(r.criterios, perfil))))
    return null;
  const elegido = c !== undefined && r.elegidaId === c.id;
  return {
    ...r,
    // El contador delataría que otros se mueven.
    version: 0,
    cliente: elegido ? r.cliente : { id: '', nombre: OCULTO.cliente },
    candidaturas: c ? [c] : [],
    mensajes: c ? mensajesPara(r, 'proveedor', () => !elegido).filter((m) => m.candidaturaId === c.id) : [],
    elegidaId: elegido ? r.elegidaId : null,
    proyectoId: elegido ? r.proyectoId : null,
    motivoCierre: null,
    // Dirían dónde está el cliente.
    criterios: { ...r.criterios, provincias: [] },
  };
}

/** Lo que sale hacia el cliente: solo las propuestas presentadas, con una letra en vez del nombre hasta que elige. */
export function vistaCliente(r: RetoZona): RetoZona {
  const visibles = r.candidaturas.flatMap((c, i) => {
    const p = presentada(c);
    const elegido = c.id === r.elegidaId;
    const habla = r.mensajes.some((m) => m.candidaturaId === c.id && m.paso === 'pasado');
    if (!p && !habla) return [];
    const nombre = `${OCULTO.proveedor} ${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ''}`;
    return [
      {
        ...c,
        proveedor: elegido ? c.proveedor : { id: '', nombre },
        rechazo: null,
        retiradas: 0,
        repreguntas: null,
        propuestas: p ? [{ ...p, persona: elegido ? p.persona : '' }] : [],
      },
    ];
  });
  const hilos = new Set(visibles.map((c) => c.id));
  return {
    ...r,
    // Una vez publicado, el contador delataría propuestas que todavía no se han evaluado.
    version: r.estado === 'borrador' ? r.version : 0,
    candidaturas: visibles,
    mensajes: mensajesPara(r, 'cliente', (hilo) => hilo !== r.elegidaId).filter(
      (m) => !m.candidaturaId || hilos.has(m.candidaturaId),
    ),
  };
}

export interface TareaReto {
  retoId: string;
  reto: string;
  para: Autor;
  /** La empresa a la que le toca. `null` si es Landu. */
  empresaId: string | null;
  que: 'publicar' | 'comparar' | 'proponer' | 'corregir_propuesta' | 'evaluar' | 'pasar' | 'ampliar' | 'invitar';
  antesDe: string | null;
}
/** Un reto que ven todos no es una tarea: solo lo es para los invitados. */
export function tareasReto(r: RetoZona, ahora: Date): TareaReto[] {
  const lista: TareaReto[] = [];
  const pon = (para: Autor, que: TareaReto['que'], empresaId: string | null = null, antesDe: string | null = null) =>
    lista.push({ retoId: r.id, reto: r.titulo, para, empresaId, que, antesDe });
  if (r.estado === 'borrador') pon('cliente', 'publicar', r.cliente.id, r.proponerAntes);
  if (r.estado !== 'abierto') return lista;

  if (r.mensajes.some((m) => m.paso === 'pendiente')) pon('landu', 'pasar');
  if (r.candidaturas.some((c) => !c.rechazo && c.propuestas.length && !c.propuestas.at(-1)!.evaluacion))
    pon('landu', 'evaluar');
  if (r.candidaturas.some(presentada)) pon('cliente', 'comparar', r.cliente.id);
  else if (!admitePropuestas(r, ahora)) pon('landu', 'ampliar');
  // Nadie más que Landu puede hacer que le llegue a alguien.
  else if (!r.paraTodos && !r.candidaturas.length) pon('landu', 'invitar');
  for (const c of r.candidaturas.filter((x) => !x.rechazo)) {
    const ultima = c.propuestas.at(-1);
    if (ultima?.evaluacion?.resultado === 'devuelta') pon('proveedor', 'corregir_propuesta', c.proveedor.id);
    if (!ultima && c.invitada && admitePropuestas(r, ahora))
      pon('proveedor', 'proponer', c.proveedor.id, r.proponerAntes);
  }
  return lista;
}

export type SituacionReto =
  | 'por_publicar'
  | 'esperando'
  | 'por_elegir'
  | 'disponible'
  | 'invitado'
  | 'en_evaluacion'
  | 'devuelta'
  | 'descartada'
  | 'presentada'
  | 'no_presentada'
  | 'rechazado'
  | 'elegido'
  | 'no_elegido'
  | 'cerrado';
export type ResumenReto = Pick<
  RetoZona,
  'id' | 'titulo' | 'sector' | 'zona' | 'presupuesto' | 'proponerAntes' | 'proyectoId'
> & {
  situacion: SituacionReto;
  /** Las que puede ver quien mira. */
  propuestas: number;
};
/** Recibe lo que devuelven `vistaCliente` o `vistaProveedor`. */
export function resumirReto(r: RetoZona, parte: Parte, ahora: Date): ResumenReto {
  const delCliente = (): SituacionReto => {
    if (r.estado === 'borrador') return 'por_publicar';
    if (r.estado === 'abierto') return r.candidaturas.some(presentada) ? 'por_elegir' : 'esperando';
    return r.estado;
  };
  const delProveedor = (): SituacionReto => {
    const c = r.candidaturas[0];
    const ultima = c?.propuestas.at(-1);
    if (r.estado === 'elegido' && r.elegidaId) return 'elegido';
    if (c?.rechazo) return 'rechazado';
    if (!ultima) {
      if (r.estado !== 'abierto' || !admitePropuestas(r, ahora)) return 'no_presentada';
      return c?.invitada ? 'invitado' : 'disponible';
    }
    if (ultima.evaluacion?.resultado === 'descartada') return 'descartada';
    if (r.estado === 'elegido') return 'no_elegido';
    if (r.estado === 'cerrado') return 'cerrado';
    if (ultima.evaluacion?.resultado === 'devuelta') return 'devuelta';
    return ultima.evaluacion ? 'presentada' : 'en_evaluacion';
  };
  return {
    id: r.id,
    titulo: r.titulo,
    sector: r.sector,
    zona: r.zona,
    presupuesto: r.presupuesto,
    proponerAntes: r.proponerAntes,
    proyectoId: r.proyectoId,
    situacion: parte === 'cliente' ? delCliente() : delProveedor(),
    propuestas: r.candidaturas.filter((c) => c.propuestas.length).length,
  };
}
