import type {
  AltaAcceso,
  AltaEmpresa,
  AltaProyecto,
  AltaReto,
  PeticionRetoLandu,
  PlataformaPanel,
} from '@landu/contracts';
import type { AccionLandu } from '@landu/core';
import { ErrorApi, panelApi, pedir } from './panel-api';

export interface PlataformaApi {
  entrar(clave: string): Promise<string>;
  ver(sesion: string): Promise<PlataformaPanel>;
  crearEmpresa(sesion: string, alta: AltaEmpresa): Promise<unknown>;
  /** Devuelve el secreto del enlace; solo se puede ver esta vez. */
  crearAcceso(sesion: string, empresaId: string, acceso: AltaAcceso): Promise<string>;
  crearProyecto(sesion: string, alta: AltaProyecto): Promise<unknown>;
  resolverAlta(sesion: string, id: string, acepta: boolean): Promise<unknown>;
  crearReto(sesion: string, alta: AltaReto): Promise<unknown>;
  actuarReto(sesion: string, id: string, accion: PeticionRetoLandu): Promise<unknown>;
  /** El contenido de un archivo de un cliente. */
  abrirArchivo(sesion: string, id: string): Promise<Blob>;
  /** Con qué nombre lo ven los proveedores. `null`: no lo ven. */
  compartir(sesion: string, id: string, nombre: string | null): Promise<unknown>;
  actuar(sesion: string, id: string, version: number, accion: AccionLandu): Promise<unknown>;
}

const BASE = '/panel/plataforma';
export const plataformaApi: PlataformaApi = {
  entrar: panelApi.entrar,
  ver: (s) => pedir('GET', BASE, s),
  crearEmpresa: (s, alta) => pedir('POST', `${BASE}/empresas`, s, alta),
  crearAcceso: async (s, id, acceso) =>
    (await pedir<{ enlace: string }>('POST', `${BASE}/empresas/${id}/accesos`, s, acceso)).enlace,
  crearProyecto: (s, alta) => pedir('POST', `${BASE}/proyectos`, s, alta),
  resolverAlta: (s, id, acepta) => pedir('POST', `${BASE}/altas/${id}`, s, { acepta }),
  crearReto: (s, alta) => pedir('POST', `${BASE}/retos`, s, alta),
  actuarReto: (s, id, accion) => pedir('POST', `${BASE}/retos/${id}/acciones`, s, accion),
  abrirArchivo: async (s, id) => {
    // La sesión del panel no va en una cookie: un enlace normal no podría abrirlo.
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')}${BASE}/archivos/${id}`, {
      headers: { Authorization: `Bearer ${s}` },
    });
    if (!res.ok) throw new ErrorApi(res.status);
    return res.blob();
  },
  compartir: (s, id, nombre) => pedir('POST', `${BASE}/archivos/${id}/compartir`, s, { nombre }),
  actuar: (s, id, version, accion) => pedir('POST', `${BASE}/proyectos/${id}/acciones`, s, { version, accion }),
};
