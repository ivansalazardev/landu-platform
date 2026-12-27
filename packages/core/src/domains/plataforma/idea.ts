import { pistas, type Pista } from './contacto.js';
import { exige, type Contexto } from './proyecto.js';
import type { EstadoReto } from './reto.js';

/** `equipo` solo propone ideas y ve las suyas. Todo lo demás de la zona es de los responsables. */
export type Papel = 'responsable' | 'equipo';
export type EstadoIdea = 'recibida' | 'enviada' | 'interna' | 'resuelta' | 'descartada' | 'retirada';
export type OrigenIdea = 'zona' | 'asistente' | 'conexion';

export interface TextoIdea {
  titulo: string;
  descripcion: string;
  /** Herramientas, volúmenes, límites… */
  alcance: string;
}
/** Lo que ha ido pasando con la idea. No se borra: es el registro de quién decidió qué y por qué. */
export interface PasoIdea {
  que: 'mejorada' | 'enviada' | 'interna' | 'resuelta' | 'descartada' | 'retirada' | 'reabierta';
  persona: string;
  at: string;
  /** El motivo, quién se encarga o cómo quedó. */
  nota: string;
}
export interface Idea extends TextoIdea {
  id: string;
  version: number;
  estado: EstadoIdea;
  origen: OrigenIdea;
  autor: { id: string | null; nombre: string };
  at: string;
  pasos: PasoIdea[];
  /** El reto en el que se ha convertido, cuando Landu ya ha preparado la ficha. */
  reto: { id: string; estado: EstadoReto } | null;
  /** Landu la recibió y no la va a llevar adelante. */
  archivada: boolean;
}

export type AccionIdea =
  | ({ tipo: 'mejorar' } & TextoIdea)
  /** Se manda a Landu, que prepara la ficha sin el nombre de la empresa. */
  | { tipo: 'aprobar' }
  /** No hace falta nadie de fuera. `nota`: quién se encarga o cómo. */
  | { tipo: 'interna'; nota: string }
  | { tipo: 'resolver'; nota: string }
  | { tipo: 'descartar'; motivo: string }
  | { tipo: 'reabrir' }
  | { tipo: 'retirar' };

export interface QuienIdea {
  id: string | null;
  papel: Papel;
}
const esSuya = (i: Idea, q: QuienIdea) => q.id !== null && i.autor.id === q.id;
export const puedeVerIdea = (i: Idea, q: QuienIdea) => q.papel === 'responsable' || esSuya(i, q);

/** Qué puede hacer cada uno ahora mismo. La pantalla lo usa para sus botones y el servicio, para decidir. */
export function accionesIdea(i: Idea, q: QuienIdea): AccionIdea['tipo'][] {
  if (!puedeVerIdea(i, q)) return [];
  const manda = q.papel === 'responsable';
  if (i.estado === 'recibida')
    return [
      'mejorar',
      ...(manda ? (['aprobar', 'interna', 'descartar'] as const) : []),
      ...(esSuya(i, q) ? (['retirar'] as const) : []),
    ];
  if (!manda) return [];
  if (i.estado === 'interna') return ['resolver', 'reabrir'];
  return i.estado === 'descartada' || (i.estado === 'enviada' && i.archivada) ? ['reabrir'] : [];
}

const YA_NO = 'Esta idea ya está decidida o ha cambiado. Vuelve a mirarla.';

export function actuarIdea(
  i: Idea,
  quien: QuienIdea,
  accion: AccionIdea,
  ctx: Pick<Contexto, 'persona' | 'ahora'>,
): Idea {
  exige(accionesIdea(i, quien).includes(accion.tipo), YA_NO);
  const n = structuredClone(i);
  n.version += 1;
  const paso = (que: PasoIdea['que'], nota = '') =>
    n.pasos.push({ que, persona: ctx.persona, at: ctx.ahora.toISOString(), nota });
  switch (accion.tipo) {
    case 'mejorar': {
      const { titulo, descripcion, alcance } = accion;
      Object.assign(n, { titulo, descripcion, alcance });
      paso('mejorada');
      return n;
    }
    case 'aprobar':
      n.estado = 'enviada';
      paso('enviada');
      return n;
    case 'interna':
      n.estado = 'interna';
      paso('interna', accion.nota);
      return n;
    case 'resolver':
      n.estado = 'resuelta';
      paso('resuelta', accion.nota);
      return n;
    case 'descartar':
      n.estado = 'descartada';
      paso('descartada', accion.motivo);
      return n;
    case 'retirar':
      n.estado = 'retirada';
      paso('retirada');
      return n;
    case 'reabrir':
      n.estado = 'recibida';
      n.archivada = false;
      paso('reabierta');
      return n;
  }
}

/** Lo que conviene quitar antes de enviarla: dice qué empresa es o lleva datos de contacto. */
export const pistasIdea = (i: TextoIdea, empresa: string): Pista[] =>
  pistas([i.titulo, i.descripcion, i.alcance].join('\n'), [empresa]);

// ---------- Correo de la empresa ----------

/** Dan correo a cualquiera: compartir el dominio no significa trabajar en el mismo sitio. */
const DE_CUALQUIERA =
  /^((gmail|googlemail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|mac|aol|gmx|proton|protonmail|pm|zoho|mail|yandex|tutanota|tuta|fastmail|hey|duck|terra|telefonica|movistar|ono|orange|vodafone|jazztel|euskaltel|telecable|wanadoo|ya|hispavista|lycos|inbox|web|libero|free|laposte|rocketmail|hushmail|btinternet|posteo|mailbox|sapo|qq|163|126|naver|rediffmail|seznam|wp|onet|t-online|bluewin|virgilio|tiscali|uol|bol|terra|skynet|telenet|ziggo|kpnmail|comcast|verizon|att|sbcglobal|cox|earthlink|juno|startmail|runbox|disroot|riseup|skiff|passmail|simplelogin|mailfence|email|usa|consultant|engineer)\.(com?\.)?[a-z]{2,4}|euskalnet\.net|mundo-r\.com|privaterelay\.appleid\.com|users\.noreply\.github\.com)$/;
/** El dominio de un correo si puede ser de una sola empresa. */
export function dominioPropio(correo: string): string | null {
  const dominio = correo.trim().toLowerCase().split('@')[1] ?? '';
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dominio) && !DE_CUALQUIERA.test(dominio) ? dominio : null;
}
export const SIN_NOMBRE = 'Sin nombre';
/** Buzones que comparte un departamento: «pedidos» no es nadie. */
const DE_VARIOS =
  /^(info|informacion|contacto|contact|hola|hello|admin|administracion|oficina|office|recepcion|secretaria|gerencia|direccion|compras|ventas|comercial|pedidos|facturas|facturacion|contabilidad|finanzas|almacen|logistica|produccion|calidad|mantenimiento|taller|fabrica|planta|rrhh|personal|marketing|soporte|support|sales|informatica|sistemas|it|web|tienda|clientes|proveedores|proyectos|ingenieria|tecnico|tecnica|equipo|empresa|correo|mail|noreply|test)$/;
/** «ana.lopez@…» es Ana Lopez, hasta que la persona lo corrija. */
export function nombreDeCorreo(correo: string): string {
  const partes = correo
    .split('@')[0]!
    .split('+')[0]!
    .split(/[._-]+/)
    .filter((p) => /\p{L}/u.test(p) && !DE_VARIOS.test(p.toLowerCase()));
  return partes.map((p) => p[0]!.toUpperCase() + p.slice(1)).join(' ') || SIN_NOMBRE;
}
