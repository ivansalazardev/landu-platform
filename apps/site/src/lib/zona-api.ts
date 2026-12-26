import type { InicioZona, ProyectoZona, RelacionZona } from '@landu/contracts';
import type { Accion, Pago } from '@landu/core';

/** `mensaje` solo viene cuando el servicio explica el motivo a la persona. */
export class ErrorZona extends Error {
  constructor(
    readonly estado: number,
    mensaje = '',
  ) {
    super(mensaje);
  }
}

export interface ZonaApi {
  entrar(enlace: string): Promise<void>;
  salir(): Promise<void>;
  inicio(): Promise<InicioZona>;
  pagos(): Promise<Pago[]>;
  relaciones(): Promise<RelacionZona[]>;
  confiar(empresaId: string, confianza: boolean): Promise<RelacionZona[]>;
  proyecto(id: string): Promise<ProyectoZona>;
  actuar(id: string, version: number, accion: Accion): Promise<ProyectoZona>;
}

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  if (!BASE) throw new ErrorZona(0);
  const res = await fetch(`${BASE}/zona${ruta}`, {
    method: metodo,
    // La sesión va en una cookie que esta página no puede leer.
    credentials: 'include',
    headers: cuerpo === undefined ? {} : { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const { message } = (await res.json().catch(() => ({}))) as { message?: unknown };
    throw new ErrorZona(res.status, res.status === 409 && typeof message === 'string' ? message : '');
  }
  return (await res.json()) as T;
}

export const zonaApi: ZonaApi = {
  entrar: (enlace) => pedir('POST', '/entrar', { enlace }),
  salir: () => pedir('POST', '/salir'),
  inicio: () => pedir('GET', '/inicio'),
  pagos: () => pedir('GET', '/pagos'),
  relaciones: () => pedir('GET', '/relaciones'),
  confiar: (id, confianza) => pedir('PUT', `/relaciones/${encodeURIComponent(id)}`, { confianza }),
  proyecto: (id) => pedir('GET', `/proyectos/${encodeURIComponent(id)}`),
  actuar: (id, version, accion) => pedir('POST', `/proyectos/${encodeURIComponent(id)}/acciones`, { version, accion }),
};
