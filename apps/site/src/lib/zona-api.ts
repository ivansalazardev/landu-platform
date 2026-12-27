import type {
  Ajustes,
  ConexionZona,
  IdeasZona,
  InicioZona,
  NuevaIdea,
  NuevaPersona,
  PersonasZona,
  PeticionAsistente,
  ProyectoZona,
  RelacionZona,
  RespuestaAsistente,
  RetoAbierto,
  SolicitudAlta,
  SolicitudConexion,
} from '@landu/contracts';
import type { Accion, AccionIdea, AccionReto, Idea, Pago, Papel } from '@landu/core';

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
  /** Manda el enlace si ese correo está dado de alta. No dice si lo está. */
  pedirEnlace(correo: string): Promise<void>;
  salir(): Promise<void>;
  ajustar(a: Ajustes): Promise<void>;
  preguntar(p: PeticionAsistente): Promise<RespuestaAsistente>;
  ideas(): Promise<Idea[]>;
  idea(id: string): Promise<Idea>;
  /** `envioId` lo crea la página: repetir el envío no duplica la idea. */
  crearIdea(i: NuevaIdea): Promise<Idea>;
  actuarIdea(id: string, version: number, accion: AccionIdea): Promise<Idea>;
  personas(): Promise<PersonasZona>;
  invitar(p: NuevaPersona): Promise<PersonasZona>;
  /** Sin papel, deja de tener acceso. */
  cambiarPersona(id: string, papel: Papel | null): Promise<PersonasZona>;
  compartirDominio(activo: boolean): Promise<PersonasZona>;
  conexiones(): Promise<ConexionZona[]>;
  quitarConexion(id: string): Promise<ConexionZona[]>;
  verSolicitud(solicitud: string): Promise<SolicitudConexion>;
  decidirConexion(solicitud: string, acepta: boolean): Promise<{ ir: string }>;
  reto(id: string): Promise<RetoAbierto>;
  actuarReto(id: string, accion: AccionReto): Promise<RetoAbierto>;
  inicio(): Promise<InicioZona>;
  pagos(): Promise<Pago[]>;
  relaciones(): Promise<RelacionZona[]>;
  confiar(empresaId: string, confianza: boolean): Promise<RelacionZona[]>;
  proyecto(id: string): Promise<ProyectoZona>;
  actuar(id: string, version: number, accion: Accion): Promise<ProyectoZona>;
}

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown, raiz = '/zona'): Promise<T> {
  if (!BASE) throw new ErrorZona(0);
  const res = await fetch(`${BASE}${raiz}${ruta}`, {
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
  pedirEnlace: (correo) => pedir('POST', '/pedir-enlace', { correo }),
  salir: () => pedir('POST', '/salir'),
  ajustar: (a) => pedir('PUT', '/ajustes', a),
  preguntar: (p) => pedir('POST', '/asistente', p),
  ideas: async () => (await pedir<IdeasZona>('GET', '/ideas')).ideas,
  idea: (id) => pedir('GET', `/ideas/${encodeURIComponent(id)}`),
  crearIdea: (i) => pedir('POST', '/ideas', i),
  actuarIdea: (id, version, accion) => pedir('POST', `/ideas/${encodeURIComponent(id)}/acciones`, { version, accion }),
  personas: () => pedir('GET', '/personas'),
  invitar: (p) => pedir('POST', '/personas', p),
  cambiarPersona: (id, papel) => pedir('PUT', `/personas/${encodeURIComponent(id)}`, { papel }),
  compartirDominio: (activo) => pedir('PUT', '/dominio', { activo }),
  conexiones: () => pedir('GET', '/conexiones'),
  quitarConexion: (id) => pedir('POST', `/conexiones/${encodeURIComponent(id)}/quitar`),
  verSolicitud: (solicitud) => pedir('POST', '/conectar', { solicitud }),
  decidirConexion: (solicitud, acepta) => pedir('POST', '/conectar/decidir', { solicitud, acepta }),
  reto: (id) => pedir('GET', `/retos/${encodeURIComponent(id)}`),
  actuarReto: (id, accion) => pedir('POST', `/retos/${encodeURIComponent(id)}/acciones`, accion),
  inicio: () => pedir('GET', '/inicio'),
  pagos: () => pedir('GET', '/pagos'),
  relaciones: () => pedir('GET', '/relaciones'),
  confiar: (id, confianza) => pedir('PUT', `/relaciones/${encodeURIComponent(id)}`, { confianza }),
  proyecto: (id) => pedir('GET', `/proyectos/${encodeURIComponent(id)}`),
  actuar: (id, version, accion) => pedir('POST', `/proyectos/${encodeURIComponent(id)}/acciones`, { version, accion }),
};

export const pedirAlta = (s: SolicitudAlta) => pedir<unknown>('POST', '/altas', s, '');
