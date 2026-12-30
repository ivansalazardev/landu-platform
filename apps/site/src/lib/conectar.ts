/** Recuerda qué conexión estaba aceptando mientras va a su correo a por el enlace para entrar. */
const CLAVE = 'landu-conectar';
const HORA = 3_600_000;

export function recordarSolicitud(solicitud: string): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ solicitud, hasta: Date.now() + HORA }));
  } catch {
    // Sin almacenamiento, al entrar tendrá que volver a pulsar «Conectar».
  }
}
export function olvidarSolicitud(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // No había nada guardado.
  }
}
/** Adónde ir después de entrar: a la conexión que tenía a medias o a su zona. */
export function trasEntrar(): string {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as { solicitud: string; hasta: number } | null;
    if (g && g.hasta > Date.now() && /^[\w-]{43}$/.test(g.solicitud)) return `/conectar#${g.solicitud}`;
  } catch {
    // Lo guardado no se entiende: a su zona.
  }
  return '/zona';
}
