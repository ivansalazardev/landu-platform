import {
  cancelado,
  estaAbierta,
  firmado,
  otraParte,
  tareas,
  terminado,
  type EstadoEntrega,
  type Parte,
  type Proyecto,
} from './proyecto.js';

export interface ResumenProyecto {
  id: string;
  titulo: string;
  con: string;
  estado: 'por_aceptar' | 'en_marcha' | 'terminado' | 'cancelado';
  aprobadas: number;
  entregas: number;
  aprobadoCent: number;
  totalCent: number;
  incidenciasAbiertas: number;
  /** Si el siguiente paso es de quien mira. */
  teToca: boolean;
}

export function resumir(p: Proyecto, parte: Parte, ahora: Date): ResumenProyecto {
  const aprobadas = p.entregas.filter((e) => e.estado === 'aprobada');
  const suma = (l: Proyecto['entregas']) => l.reduce((s, e) => s + e.importeCent, 0);
  return {
    id: p.id,
    titulo: p.titulo,
    con: p[otraParte(parte)].nombre,
    estado: cancelado(p) ? 'cancelado' : !firmado(p) ? 'por_aceptar' : terminado(p) ? 'terminado' : 'en_marcha',
    aprobadas: aprobadas.length,
    entregas: p.entregas.length,
    aprobadoCent: suma(aprobadas),
    totalCent: suma(p.entregas),
    incidenciasAbiertas: p.incidencias.filter(estaAbierta).length,
    teToca: tareas(p, ahora).some((t) => t.para === parte),
  };
}

export interface Pago {
  entregaId: string;
  proyectoId: string;
  proyecto: string;
  con: string;
  entrega: string;
  importeCent: number;
  vence: string;
  estado: EstadoEntrega;
  autorizadoAt: string | null;
}

/** Un pago por entrega de los proyectos firmados: primero los pendientes, por fecha; después, los autorizados. */
export function pagosDe(proyectos: Proyecto[], parte: Parte): Pago[] {
  const lista = proyectos.filter(firmado).flatMap((p) =>
    p.entregas
      .filter((e) => e.estado === 'aprobada' || !cancelado(p))
      .map((e) => ({
        entregaId: e.id,
        proyectoId: p.id,
        proyecto: p.titulo,
        con: p[otraParte(parte)].nombre,
        entrega: e.titulo,
        importeCent: e.importeCent,
        vence: e.vence,
        estado: e.estado,
        autorizadoAt: e.estado === 'aprobada' ? e.envios.at(-1)!.revisadoAt : null,
      })),
  );
  const pendientes = lista.filter((x) => !x.autorizadoAt).sort((a, b) => a.vence.localeCompare(b.vence));
  const hechos = lista.filter((x) => x.autorizadoAt).sort((a, b) => b.autorizadoAt!.localeCompare(a.autorizadoAt!));
  return [...pendientes, ...hechos];
}
