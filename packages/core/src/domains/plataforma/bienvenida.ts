import type { PerfilProveedor } from './busqueda.js';
import type { Papel } from './idea.js';
import type { Parte } from './proyecto.js';

interface Quien {
  parte: Parte;
  papel: Papel;
  perfil: PerfilProveedor | null;
  /** Landu aún no la ha admitido: no puede invitar a nadie. */
  enRevision?: boolean;
  /** Lo que un cliente ha contado de su empresa. */
  datos: { sector: string; provincia: string } | null;
}

const conDatos = (d: Quien['datos']) => Boolean(d?.sector && d.provincia);

/** Una pantalla de la bienvenida. */
export type PantallaBienvenida = 'empresa' | 'reto' | 'perfil' | 'habilidades' | 'oportunidades' | 'ideas';

/** Solo se pregunta lo que falta. La última pantalla es siempre algo que ya se puede hacer. */
export function pantallasBienvenida({ parte, papel, perfil, datos }: Quien): PantallaBienvenida[] {
  if (papel === 'equipo') return ['ideas'];
  if (parte === 'cliente') return conDatos(datos) ? ['reto'] : ['empresa', 'reto'];
  const faltan: PantallaBienvenida[] = [];
  if (!perfil) faltan.push('perfil');
  if (!perfil?.habilidades.length) faltan.push('habilidades');
  return [...faltan, 'oportunidades'];
}

/** Lo que ya ha pasado en la empresa, lo haya hecho quien mira o un compañero. */
export interface Hechos {
  /** Ideas propias y retos, también los que ha abierto Landu. */
  retos: number;
  /** Personas con acceso o invitadas, o toda la empresa por su dominio. */
  hayEquipo: boolean;
  /** Propuestas enviadas y licitaciones guardadas. */
  oportunidades: number;
}
export type QuePaso = 'empresa' | 'reto' | 'equipo' | 'perfil' | 'caso' | 'oportunidad';
export interface PrimerPaso {
  que: QuePaso;
  hecho: boolean;
}

/** La guía del inicio. Vacía cuando ya no hace falta: todo hecho, o quien solo propone ideas. */
export function primerosPasos(q: Quien, h: Hechos): PrimerPaso[] {
  if (q.papel === 'equipo') return [];
  const pasos: PrimerPaso[] =
    q.parte === 'cliente'
      ? [
          { que: 'empresa', hecho: conDatos(q.datos) },
          { que: 'reto', hecho: h.retos > 0 },
          ...(q.enRevision ? [] : [{ que: 'equipo' as const, hecho: h.hayEquipo }]),
        ]
      : [
          { que: 'perfil', hecho: Boolean(q.perfil?.habilidades.length) },
          { que: 'caso', hecho: Boolean(q.perfil?.casos.length) },
          { que: 'oportunidad', hecho: h.oportunidades > 0 },
        ];
  return pasos.every((p) => p.hecho) ? [] : pasos;
}
