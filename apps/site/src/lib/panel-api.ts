import type { HojaEntregada, Interesado, PedirPlan, PlanAbierto, RetoPanel, RevisionReto } from '@landu/contracts';

export class ErrorApi extends Error {
  /** `motivo` solo viene cuando el servicio lo explica para que lo lea una persona. */
  constructor(
    readonly estado: number,
    readonly motivo = '',
  ) {
    super(`API ${estado}`);
  }
}

export interface PanelApi {
  entrar(clave: string): Promise<string>;
  listar(sesion: string): Promise<RetoPanel[]>;
  revisar(sesion: string, id: string, revision: RevisionReto): Promise<RetoPanel>;
  archivar(sesion: string, id: string, archivado: boolean): Promise<RetoPanel>;
  entregar(sesion: string, id: string, revision: RevisionReto): Promise<RetoPanel>;
  interesados(sesion: string): Promise<Interesado[]>;
}

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

export async function pedir<T>(metodo: string, ruta: string, sesion?: string, cuerpo?: unknown): Promise<T> {
  if (!BASE) throw new ErrorApi(0);
  const res = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: {
      ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(sesion ? { Authorization: `Bearer ${sesion}` } : {}),
    },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (!res.ok) {
    const { message } = (await res.json().catch(() => ({}))) as { message?: unknown };
    throw new ErrorApi(res.status, typeof message === 'string' && [400, 409].includes(res.status) ? message : '');
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const panelApi: PanelApi = {
  entrar: async (clave) => (await pedir<{ sesion: string }>('POST', '/panel/entrar', undefined, { clave })).sesion,
  listar: (s) => pedir('GET', '/panel/retos', s),
  revisar: (s, id, r) => pedir('PUT', `/panel/retos/${id}/revision`, s, r),
  archivar: (s, id, archivado) => pedir('PUT', `/panel/retos/${id}/archivado`, s, { archivado }),
  entregar: (s, id, r) => pedir('POST', `/panel/retos/${id}/hoja`, s, r),
  interesados: (s) => pedir('GET', '/panel/interesados', s),
};

export const leerHoja = (token: string) => pedir<HojaEntregada>('GET', `/hojas/${encodeURIComponent(token)}`);

export const pedirPlan = (p: PedirPlan) => pedir<unknown>('POST', '/planes', undefined, p);
export const abrirPlan = (enlace: string) => pedir<PlanAbierto>('POST', '/planes/abrir', undefined, { enlace });
export const novedadesPlan = (enlace: string, quiere: boolean) =>
  pedir<PlanAbierto>('POST', '/planes/novedades', undefined, { enlace, quiere });
