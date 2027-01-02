import type {
  Autor,
  Criterios,
  EstadoEntrega,
  EstadoIncidencia,
  Idea,
  IdLogro,
  Parte,
  PasoIdea,
  TextoIdea,
  Requisito,
  SituacionReto,
  Tarea,
  TareaReto,
  TipoIncidencia,
  PerfilProveedor,
  QuePaso,
} from '@landu/core';
import { FUERA_DE_ESPANA } from '@landu/core';
import type { NombreIcono } from '@/components/zona/Piezas';

export type Tono = 'bien' | 'ojo' | 'mal' | 'neutro';

const TZ = 'Europe/Madrid';
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, ...o });
const dia = fmt({ day: 'numeric', month: 'long' });
const diaConAno = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const ano = fmt({ year: 'numeric' });
const diaCorto = fmt({ day: 'numeric', month: 'short' });
const conHora = fmt({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const semana = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const hora = fmt({ hour: '2-digit', minute: '2-digit' });
/** Las fechas sin hora se leen a mediodía para que no cambien de día. */
const leer = (f: string) => new Date(f.length === 10 ? `${f}T12:00:00Z` : f);

/** Con el año cuando no es el actual: en un acuerdo no puede quedar la duda. */
export const fecha = (f: string) => {
  const d = leer(f);
  return (ano.format(d) === ano.format(new Date()) ? dia : diaConAno).format(d);
};
export const fechaCorta = (f: string) => diaCorto.format(leer(f));
export const fechaHora = (f: string) => conHora.format(leer(f));
export const mesCorto = (m: string) => fmt({ month: 'short' }).format(leer(`${m}-15`));

export function plazo(antesDe: string, vencida: boolean): string {
  const d = leer(antesDe);
  if (vencida) return `El plazo terminó el ${fecha(antesDe)}`;
  if (antesDe.length === 10) return `Para el ${fecha(antesDe)}`;
  if (dia.format(d) === dia.format(new Date())) return `Hoy, antes de las ${hora.format(d)}`;
  return `Hasta el ${semana.format(d)}${hora.format(d) === '23:59' ? '' : ` a las ${hora.format(d)}`}`;
}

export function dinero(cent: number): string {
  const n = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: cent % 100 ? 2 : 0,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  } as Intl.NumberFormatOptions);
  return `${n.format(cent / 100)}\u00A0€`;
}
export const nota = (n: number) => n.toFixed(1).replace('.', ',');
export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export const PARTE: Record<Autor, string> = { cliente: 'Cliente', proveedor: 'Proveedor', landu: 'Landu' };

export const ENTREGA: Record<EstadoEntrega, [string, Tono]> = {
  pendiente: ['Más adelante', 'neutro'],
  en_curso: ['En marcha', 'neutro'],
  enviada: ['En revisión', 'ojo'],
  cambios: ['Con cambios pedidos', 'ojo'],
  aprobada: ['Aprobada', 'bien'],
};
export const TIPO: Record<TipoIncidencia, string> = {
  fallo: 'Algo no funciona',
  incompleto: 'Falta parte de lo acordado',
  retraso: 'Va con retraso',
  sin_respuesta: 'No contestan',
  pago: 'Hay un problema con un pago',
  otro: 'Otra cosa',
};
export const INCIDENCIA: Record<EstadoIncidencia, [string, Tono]> = {
  abierta: ['Sin contestar', 'mal'],
  respondida: ['Contestada', 'ojo'],
  mediacion: ['Media Landu', 'ojo'],
  propuesta: ['Salida propuesta', 'ojo'],
  resuelta: ['Resuelta', 'bien'],
  sin_acuerdo: ['Cerrada sin solución', 'mal'],
};
export const CRITERIO: Record<string, string> = {
  plazos: 'Cumple los plazos',
  calidad: 'Calidad del trabajo',
  trato: 'Trato y claridad',
  respuesta: 'Responde cuando algo falla',
  explica: 'Explica bien lo que necesita',
  revisa: 'Revisa a tiempo',
  paga: 'Paga a tiempo',
};

const QUE: Record<Tarea['que'], string> = {
  aceptar: 'Leer y aceptar el acuerdo',
  enviar: 'Enviar la entrega',
  corregir: 'Corregir la entrega y volver a enviarla',
  revisar: 'Revisar la entrega',
  responder: 'Contestar a una incidencia',
  confirmar: 'Decir si la incidencia está resuelta',
  contestar_medida: 'Contestar a la salida que propone Landu',
  mediar: 'Buscar una salida a la incidencia',
  contestar_cancelacion: 'Contestar a la petición de cancelar',
  valorar: 'Valorar cómo ha ido',
};
export const tareaEn = (t: Tarea) => QUE[t.que];

export const QUE_RETO: Record<TareaReto['que'], string> = {
  publicar: 'Revisar la ficha de tu reto y publicarla',
  comparar: 'Comparar propuestas y elegir',
  proponer: 'Preparar una propuesta',
  corregir_propuesta: 'Corregir tu propuesta',
  evaluar: 'Evaluar propuestas',
  pasar: 'Revisar mensajes',
  ampliar: 'Sin propuestas y sin plazo: ampliar o cerrar',
  invitar: 'Solo con invitación y sin invitados: elegir a quién le llega',
};
/** Lo que falta para poder guardarla. El navegador no avisa si el texto ya venía escrito. */
export function faltaEnIdea({ titulo, descripcion }: TextoIdea): string {
  if (titulo.trim().length < 3) return 'Ponle un título de unas palabras.';
  return descripcion.trim().length < 20 ? 'Cuenta un poco más qué pasa: con una frase completa basta.' : '';
}
export function situacionIdea(i: Idea): [string, Tono] {
  if (i.reto && i.reto.estado !== 'borrador')
    return i.reto.estado === 'cerrado'
      ? ['Reto cerrado', 'neutro']
      : [i.reto.estado === 'elegido' ? 'Con proveedor elegido' : 'Publicada como reto', 'bien'];
  return i.archivada ? ['Landu no la lleva adelante', 'ojo'] : SITUACION_IDEA[i.estado];
}
const DESDE = { zona: '', asistente: ', con el asistente', conexion: ', desde Claude o ChatGPT' } as const;
export const quienYCuando = (i: Idea) => `${i.autor.nombre}, ${fecha(i.at)}${DESDE[i.origen]}`;
const SITUACION_IDEA: Record<Idea['estado'], [string, Tono]> = {
  recibida: ['Madurando la idea', 'ojo'],
  aceptada: ['Aceptada, falta decidir cómo', 'ojo'],
  enviada: ['Buscando fuera, Landu prepara la ficha', 'bien'],
  interna: ['Se resuelve en la empresa', 'neutro'],
  resuelta: ['Resuelta en la empresa', 'bien'],
  descartada: ['No sigue adelante', 'neutro'],
  retirada: ['Retirada', 'neutro'],
};
export const PASO_IDEA: Record<PasoIdea['que'], string> = {
  mejorada: 'Texto mejorado',
  aceptada: 'Idea aceptada',
  enviada: 'Se busca a alguien de fuera',
  interna: 'Lo resuelve la empresa',
  resuelta: 'Resuelta en la empresa',
  descartada: 'No sigue adelante',
  retirada: 'Retirada por quien la propuso',
  reabierta: 'Vuelve al paso anterior',
};
/** Lo que se puede elegir al buscar fuera, con las mismas palabras en todas las pantallas. */
type Opciones<T extends string> = readonly (readonly [T, string])[];
export const CRITERIOS = {
  solucion: [
    ['cualquiera', 'Lo que mejor encaje'],
    ['aplicacion', 'Una aplicación ya hecha'],
    ['proyecto', 'Un proyecto a medida'],
  ],
  ambito: [
    ['zona', 'De unas provincias'],
    ['nacional', 'De toda España'],
    ['internacional', 'De cualquier país'],
  ],
  trabajo: [
    ['cualquiera', 'Da igual'],
    ['remoto', 'En remoto'],
    ['presencial', 'Presencial'],
  ],
  tipo: [
    ['cualquiera', 'Da igual'],
    ['empresa', 'Empresa'],
    ['freelance', 'Freelance'],
  ],
  experiencia: [
    ['cualquiera', 'Abierto a todos'],
    ['senior', 'Sénior, 8 años o más'],
  ],
  inicio: [
    ['cualquiera', 'Sin prisa'],
    ['pronto', 'Cuanto antes'],
    ['trimestre', 'En los próximos 3 meses'],
  ],
} as const satisfies { [K in Exclude<keyof Criterios, 'provincias'>]: Opciones<Criterios[K]> };
const elegido = (k: keyof typeof CRITERIOS, c: Criterios) =>
  (CRITERIOS[k] as Opciones<string>).find(([v]) => v === c[k])![1];
/** Lo que se pide a quien se presente, para la ficha. Lo que da igual no se dice. */
export const condiciones = (c: Criterios): [string, string][] =>
  (
    [
      ['Se busca', 'solucion'],
      ['Proveedores', 'ambito'],
      ['Trabajo', 'trabajo'],
      ['Perfil', 'tipo'],
      ['Experiencia', 'experiencia'],
      ['Empezar', 'inicio'],
    ] as const
  )
    .filter(([, k]) => c[k] !== 'cualquiera')
    .map(([titulo, k]) => [
      titulo,
      k === 'ambito' && c.ambito === 'zona' ? c.provincias.join(', ') || 'Cerca del cliente' : elegido(k, c),
    ]);

/** Las mismas condiciones en una línea. Solo baja la primera letra: España y las provincias llevan mayúscula. */
export const condicionesEnLinea = (c: Criterios) =>
  condiciones(c)
    .map(([k, v]) => `${k}: ${c.ambito === 'zona' && k === 'Proveedores' ? v : v.charAt(0).toLowerCase() + v.slice(1)}`)
    .join('. ');

/** Lo que un proveedor cuenta de sí mismo. */
export const PERFIL = {
  ofrece: [
    ['proyectos', 'Proyectos y desarrollo a medida'],
    ['software', 'Software propio'],
    ['ambos', 'Las dos cosas'],
  ],
  tipo: [
    ['empresa', 'Una empresa'],
    ['freelance', 'Freelance'],
  ],
  trabajo: [
    ['ambos', 'En remoto y en casa del cliente'],
    ['remoto', 'Solo en remoto'],
    ['presencial', 'Solo en casa del cliente'],
  ],
} as const;
export const resumenPerfil = (p: PerfilProveedor) =>
  [
    ...(['tipo', 'ofrece', 'trabajo'] as const).map(
      (k) => (PERFIL[k] as Opciones<string>).find(([v]) => v === p[k])![1],
    ),
    p.provincia === FUERA_DE_ESPANA ? 'Fuera de España' : p.provincia,
    cuantos(p.anos, 'año de experiencia', 'años de experiencia'),
  ].join('. ');

export function peso(bytes: number): string {
  const [n, unidad] = bytes < 1_048_576 ? [bytes / 1024, 'KB'] : [bytes / 1_048_576, 'MB'];
  return `${n < 10 ? n.toFixed(1).replace('.', ',') : Math.round(n)} ${unidad}`;
}

export const SITUACION: Record<SituacionReto, [string, Tono]> = {
  por_publicar: ['Falta que lo publiques', 'ojo'],
  esperando: ['Buscando propuestas', 'neutro'],
  por_elegir: ['Elige propuesta', 'ojo'],
  disponible: ['Abierto', 'neutro'],
  invitado: ['Landu te invita', 'ojo'],
  en_evaluacion: ['Landu la está evaluando', 'neutro'],
  devuelta: ['Te pedimos cambios', 'ojo'],
  descartada: ['No sigue adelante', 'neutro'],
  presentada: ['El cliente ya la ve', 'bien'],
  no_presentada: ['Plazo terminado', 'neutro'],
  rechazado: ['Dijiste que no', 'neutro'],
  elegido: ['Elegida', 'bien'],
  no_elegido: ['Eligió otra propuesta', 'neutro'],
  cerrado: ['Cerrado', 'neutro'],
};

export const TOP = 'Top Landu';

export function requisito(r: Requisito, parte: Parte): string {
  switch (r.que) {
    case 'valoraciones':
      return `${r.meta} valoraciones en el último año`;
    case 'nota':
      return `Nota media de ${nota(r.meta)} o más`;
    case 'a_tiempo':
      return parte === 'proveedor' ? `${r.meta} % de entregas a tiempo` : `${r.meta} % de revisiones a tiempo`;
    case 'sin_solucion':
      return 'Ninguna incidencia sin solución por tu parte';
  }
}
export function avance(r: Requisito): string {
  if (r.que === 'sin_solucion') return r.cumple ? 'Ninguna' : String(r.actual);
  if (r.actual === null) return 'Sin datos';
  return r.que === 'nota' ? nota(r.actual) : r.que === 'a_tiempo' ? `${r.actual} %` : `${r.actual} de ${r.meta}`;
}

export const LOGRO: Record<IdLogro, Record<Parte, [string, string]>> = {
  primera: {
    proveedor: ['Primera a tiempo', 'Envía una entrega en su fecha'],
    cliente: ['Primera revisión', 'Revisa una entrega dentro del plazo'],
  },
  racha: {
    proveedor: ['Cinco seguidas', 'Cinco entregas seguidas a tiempo'],
    cliente: ['Cinco seguidas', 'Cinco revisiones seguidas a tiempo'],
  },
  responde: {
    proveedor: ['Siempre contesta', 'Cinco incidencias contestadas en plazo'],
    cliente: ['Siempre contesta', 'Cinco incidencias contestadas en plazo'],
  },
  sin_mediar: {
    proveedor: ['Hablando se arregla', 'Tres incidencias resueltas sin mediación'],
    cliente: ['Hablando se arregla', 'Tres incidencias resueltas sin mediación'],
  },
  repiten: {
    proveedor: ['Repiten contigo', 'Dos proyectos con el mismo cliente'],
    cliente: ['Equipo de siempre', 'Dos proyectos con el mismo proveedor'],
  },
  pleno: {
    proveedor: ['Pleno', 'Un cinco en todos los apartados'],
    cliente: ['Pleno', 'Un cinco en todos los apartados'],
  },
};

/** Cómo funciona Landu para cada uno, en la bienvenida. */
export const ASI_FUNCIONA: Record<Parte | 'equipo', [icono: NombreIcono, que: string, como: string][]> = {
  cliente: [
    ['bombilla', 'Cuentas el reto', 'Con una frase basta para empezar.'],
    ['candado', 'Buscamos sin decir quién eres', 'Solo lo sabrá el proveedor que elijas.'],
    ['columnas', 'Comparas y eliges', 'Landu revisa cada propuesta antes de que te llegue.'],
    ['visto', 'Sigues el proyecto aquí', 'Entregas, incidencias y valoraciones. Si algo va mal, Landu media.'],
  ],
  proveedor: [
    ['brujula', 'Te llegan retos que encajan', 'Lo ves todo menos el nombre de la empresa.'],
    ['carpeta', 'Preparas tu solución', 'Con entregas, fechas y precio.'],
    ['estrella', 'Landu la evalúa', 'Si le falta algo, te decimos qué.'],
    ['visto', 'El cliente elige', 'Sabes quién es y tu propuesta pasa a ser el acuerdo.'],
  ],
  equipo: [
    ['bombilla', 'Propones una idea', 'No hace falta saber la solución.'],
    ['bocadillo', 'La revisa un responsable', 'Puede preguntarte algo más.'],
    ['visto', 'Ves qué pasa con ella', 'Te avisamos de lo que se decida.'],
  ],
};
/** Problemas corrientes, para quien no sabe por dónde empezar. */
export const EJEMPLOS_RETO = [
  'Copiamos pedidos del correo al programa de gestión',
  'Los presupuestos tardan una semana en salir',
  'Juntamos cinco hojas para saber qué se ha vendido',
  'Una máquina se para sin avisar',
] as const;
export const PRIMER_PASO: Record<QuePaso, { titulo: string; porque: string; ruta: string; icono: NombreIcono }> = {
  empresa: {
    titulo: 'Di cómo es tu empresa',
    porque: 'Verás las ayudas que os tocan',
    ruta: 'perfil',
    icono: 'edificio',
  },
  reto: { titulo: 'Cuenta tu primer reto', porque: 'Con una frase basta', ruta: 'ideas', icono: 'bombilla' },
  equipo: {
    titulo: 'Invita a tu equipo',
    porque: 'Ellos también ven qué falla',
    ruta: 'perfil/equipo',
    icono: 'persona',
  },
  perfil: { titulo: 'Completa tu perfil', porque: 'Decide qué retos te llegan', ruta: 'perfil', icono: 'persona' },
  caso: {
    titulo: 'Cuenta un caso resuelto',
    porque: 'Demuestra lo que sabes hacer',
    ruta: 'perfil',
    icono: 'estrella',
  },
  oportunidad: {
    titulo: 'Elige tu primera oportunidad',
    porque: 'Envía una propuesta o guarda una licitación',
    ruta: 'retos',
    icono: 'brujula',
  },
};
