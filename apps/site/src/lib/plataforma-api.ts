import type { AltaEmpresa, AltaProyecto, PlataformaPanel } from '@landu/contracts';
import type { AccionLandu } from '@landu/core';
import { panelApi, pedir } from './panel-api';

export interface PlataformaApi {
  entrar(clave: string): Promise<string>;
  ver(sesion: string): Promise<PlataformaPanel>;
  crearEmpresa(sesion: string, alta: AltaEmpresa): Promise<unknown>;
  /** Devuelve el secreto del enlace; solo se puede ver esta vez. */
  crearAcceso(sesion: string, empresaId: string, persona: string): Promise<string>;
  crearProyecto(sesion: string, alta: AltaProyecto): Promise<unknown>;
  actuar(sesion: string, id: string, version: number, accion: AccionLandu): Promise<unknown>;
}

const BASE = '/panel/plataforma';
export const plataformaApi: PlataformaApi = {
  entrar: panelApi.entrar,
  ver: (s) => pedir('GET', BASE, s),
  crearEmpresa: (s, alta) => pedir('POST', `${BASE}/empresas`, s, alta),
  crearAcceso: async (s, id, persona) =>
    (await pedir<{ enlace: string }>('POST', `${BASE}/empresas/${id}/accesos`, s, { persona })).enlace,
  crearProyecto: (s, alta) => pedir('POST', `${BASE}/proyectos`, s, alta),
  actuar: (s, id, version, accion) => pedir('POST', `${BASE}/proyectos/${id}/acciones`, s, { version, accion }),
};
