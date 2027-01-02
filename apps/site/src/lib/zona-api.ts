import { FALTAN_CONDICIONES } from '@landu/contracts';
import type {
  Ajustes,
  CondicionesZona,
  ConexionZona,
  DatosEmpresa,
  FichaLicitacion,
  GuardadasZona,
  IdeasZona,
  InicioZona,
  ListaLicitaciones,
  NuevaIdea,
  NuevaPersona,
  PersonasZona,
  PeticionAsistente,
  ProyectoZona,
  RelacionZona,
  RespuestaAsistente,
  TextoLeido,
  RetoAbierto,
  Registro,
  SolicitudAlta,
  SolicitudConexion,
} from '@landu/contracts';
import type { Accion, AccionIdea, AccionReto, Idea, Pago, Papel, PerfilProveedor } from '@landu/core';

/** `mensaje` solo viene cuando el servicio explica el motivo a la persona. */
export class ErrorZona extends Error {
  constructor(
    readonly estado: number,
    mensaje = '',
  ) {
    super(mensaje);
  }
}

/** Ya no se puede seguir en la zona: la sesión ha terminado o hay condiciones nuevas por aceptar. */
export const zonaCerrada = (e: unknown) => e instanceof ErrorZona && [401, FALTAN_CONDICIONES].includes(e.estado);

export interface ZonaApi {
  entrar(enlace: string): Promise<void>;
  /** Manda el enlace si ese correo está dado de alta. No dice si lo está. */
  pedirEnlace(correo: string): Promise<void>;
  salir(): Promise<void>;
  /** Las que hay que aceptar por la empresa antes de usar la zona. */
  condiciones(): Promise<CondicionesZona>;
  aceptarCondiciones(version: string): Promise<void>;
  ajustar(a: Ajustes): Promise<void>;
  preguntar(p: PeticionAsistente): Promise<RespuestaAsistente>;
  /** Lo que dice un audio. */
  escuchar(audio: File): Promise<TextoLeido>;
  /** El texto de un documento que todavía no está en ninguna idea. */
  leerDocumento(archivo: File): Promise<TextoLeido>;
  ideas(): Promise<Idea[]>;
  idea(id: string): Promise<Idea>;
  /** `envioId` lo crea la página: repetir el envío no duplica la idea. */
  crearIdea(i: NuevaIdea): Promise<Idea>;
  actuarIdea(id: string, version: number, accion: AccionIdea): Promise<Idea>;
  conversar(id: string, texto: string): Promise<Idea>;
  /** `avance` va de 0 a 1. */
  adjuntar(id: string, archivo: File, avance: (parte: number) => void): Promise<Idea>;
  quitarArchivo(id: string, archivoId: string): Promise<Idea>;
  /** Dónde se abre o se descarga. Vale con la sesión, sin nada más. */
  urlArchivo(archivoId: string): string;
  guardarPerfil(p: PerfilProveedor): Promise<void>;
  guardarDatos(d: DatosEmpresa): Promise<void>;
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
  /** La IA lee la prueba y puede preguntar más. */
  entrevistar(id: string, respuestas: string[]): Promise<RetoAbierto>;
  inicio(): Promise<InicioZona>;
  pagos(): Promise<Pago[]>;
  relaciones(): Promise<RelacionZona[]>;
  confiar(empresaId: string, confianza: boolean): Promise<RelacionZona[]>;
  proyecto(id: string): Promise<ProyectoZona>;
  actuar(id: string, version: number, accion: Accion): Promise<ProyectoZona>;
  /** Las mismas de la web pública. */
  licitaciones(): Promise<ListaLicitaciones>;
  licitacion(ruta: string): Promise<FichaLicitacion>;
  /** Las que ha guardado la empresa. */
  guardadas(): Promise<GuardadasZona>;
  guardar(ruta: string, si: boolean): Promise<GuardadasZona>;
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

/** Manda un archivo y espera lo que se ha sacado de él. */
async function sacarTexto(ruta: string, archivo: File): Promise<TextoLeido> {
  if (!BASE) throw new ErrorZona(0);
  const res = await fetch(`${BASE}/zona/asistente/${ruta}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/octet-stream', 'X-Nombre': encodeURIComponent(archivo.name) },
    body: archivo,
  });
  if (res.ok) return (await res.json()) as TextoLeido;
  const { message } = (await res.json().catch(() => ({}))) as { message?: unknown };
  // 409: ahora no, quizá luego. 422: con ese archivo, nunca.
  throw new ErrorZona(res.status, [409, 422].includes(res.status) && typeof message === 'string' ? message : '');
}

/** `fetch` no dice cuánto lleva subido, y un vídeo tarda. */
function subir(ruta: string, archivo: File, avance: (parte: number) => void): Promise<Idea> {
  return new Promise((bien, mal) => {
    if (!BASE) return mal(new ErrorZona(0));
    const x = new XMLHttpRequest();
    x.open('POST', `${BASE}/zona${ruta}`);
    x.withCredentials = true;
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.setRequestHeader('X-Nombre', encodeURIComponent(archivo.name));
    x.upload.onprogress = (e) => e.lengthComputable && avance(e.loaded / e.total);
    x.onerror = () => mal(new ErrorZona(0));
    x.onload = () => {
      let cuerpo: unknown = null;
      try {
        cuerpo = JSON.parse(x.responseText);
      } catch {
        // Sin explicación: se cuenta con las palabras de siempre.
      }
      if (x.status === 201) return bien(cuerpo as Idea);
      const { message } = (cuerpo ?? {}) as { message?: unknown };
      mal(new ErrorZona(x.status, x.status !== 401 && typeof message === 'string' ? message : ''));
    };
    x.send(archivo);
  });
}

export const zonaApi: ZonaApi = {
  entrar: (enlace) => pedir('POST', '/entrar', { enlace }),
  pedirEnlace: (correo) => pedir('POST', '/pedir-enlace', { correo }),
  salir: () => pedir('POST', '/salir'),
  condiciones: () => pedir('GET', '/condiciones'),
  aceptarCondiciones: (version) => pedir('POST', '/condiciones', { version }),
  ajustar: (a) => pedir('PUT', '/ajustes', a),
  escuchar: (a) => sacarTexto('voz', a),
  leerDocumento: (a) => sacarTexto('leer', a),
  preguntar: (p) => pedir('POST', '/asistente', p),
  ideas: async () => (await pedir<IdeasZona>('GET', '/ideas')).ideas,
  idea: (id) => pedir('GET', `/ideas/${encodeURIComponent(id)}`),
  crearIdea: (i) => pedir('POST', '/ideas', i),
  actuarIdea: (id, version, accion) => pedir('POST', `/ideas/${encodeURIComponent(id)}/acciones`, { version, accion }),
  conversar: (id, texto) => pedir('POST', `/ideas/${encodeURIComponent(id)}/mensajes`, { texto }),
  adjuntar: (id, archivo, avance) => subir(`/ideas/${encodeURIComponent(id)}/archivos`, archivo, avance),
  quitarArchivo: (id, archivoId) =>
    pedir('DELETE', `/ideas/${encodeURIComponent(id)}/archivos/${encodeURIComponent(archivoId)}`),
  urlArchivo: (archivoId) => `${BASE}/zona/archivos/${encodeURIComponent(archivoId)}`,
  guardarPerfil: (p) => pedir('PUT', '/perfil', p),
  guardarDatos: (d) => pedir('PUT', '/empresa', d),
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
  entrevistar: (id, respuestas) => pedir('POST', `/retos/${encodeURIComponent(id)}/entrevista`, { respuestas }),
  inicio: () => pedir('GET', '/inicio'),
  pagos: () => pedir('GET', '/pagos'),
  relaciones: () => pedir('GET', '/relaciones'),
  confiar: (id, confianza) => pedir('PUT', `/relaciones/${encodeURIComponent(id)}`, { confianza }),
  proyecto: (id) => pedir('GET', `/proyectos/${encodeURIComponent(id)}`),
  actuar: (id, version, accion) => pedir('POST', `/proyectos/${encodeURIComponent(id)}/acciones`, { version, accion }),
  licitaciones: () => pedir('GET', '', undefined, '/licitaciones'),
  licitacion: (ruta) => pedir('GET', `/${encodeURIComponent(ruta)}`, undefined, '/licitaciones'),
  guardadas: () => pedir('GET', '/licitaciones'),
  guardar: (ruta, si) => pedir(si ? 'PUT' : 'DELETE', `/licitaciones/${encodeURIComponent(ruta)}`),
};

/** Si cualquiera puede registrarse. Ante la duda, no. */
export const registroAbierto = (): Promise<boolean> =>
  pedir<{ abierto: boolean }>('GET', '/registro/abierto').then(
    (r) => r.abierto,
    () => false,
  );
export const registrarse = (r: Registro) => pedir<void>('POST', '/registro', r);
export const pedirAlta = (s: SolicitudAlta) => pedir<unknown>('POST', '/altas', s, '');
