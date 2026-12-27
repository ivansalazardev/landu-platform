import { z } from 'zod';

/** Lo que publica Claude o ChatGPT sobre sí mismo (Client ID Metadata Document). */
const Documento = z.object({
  client_id: z.string(),
  client_name: z.string().trim().min(1).max(120),
  redirect_uris: z.array(z.string().max(2000)).min(1).max(20),
});
export interface Cliente {
  id: string;
  nombre: string;
  vuelveA: string[];
}
export type LeerCliente = (id: string) => Promise<Cliente | null>;

const MAXIMO = 64 * 1024;
const PLAZO_MS = 5_000;
const GUARDA_MS = 60 * 60_000;
const TOPE_GUARDADOS = 100;

/**
 * Solo se lee de los sitios de `permitidos` y sin seguir desvíos: la dirección la escribe quien llama, y no puede
 * servir para que este servicio visite otras.
 */
export function crearLector(permitidos: string[]): LeerCliente {
  const guardados = new Map<string, { cliente: Cliente; hasta: number }>();
  return async (id) => {
    const url = URL.canParse(id) ? new URL(id) : null;
    if (!url || !permitidos.includes(url.origin) || url.username || url.password || url.hash || id.length > 500)
      return null;
    const guardado = guardados.get(id);
    if (guardado && guardado.hasta > Date.now()) return guardado.cliente;
    try {
      const r = await fetch(url, {
        redirect: 'error',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(PLAZO_MS),
      });
      if (!r.ok || !r.body) return null;
      const trozos: Uint8Array[] = [];
      let leido = 0;
      for await (const t of r.body as unknown as AsyncIterable<Uint8Array>) {
        leido += t.length;
        if (leido > MAXIMO) return null;
        trozos.push(t);
      }
      const d = Documento.safeParse(JSON.parse(Buffer.concat(trozos).toString('utf8')));
      if (!d.success || d.data.client_id !== id) return null;
      const cliente = { id, nombre: d.data.client_name, vuelveA: d.data.redirect_uris };
      if (guardados.size >= TOPE_GUARDADOS) guardados.clear();
      guardados.set(id, { cliente, hasta: Date.now() + GUARDA_MS });
      return cliente;
    } catch {
      return null;
    }
  };
}

const LOCALES = ['localhost', '127.0.0.1', '[::1]'];
/** Tiene que ser exactamente una de las suyas. Un programa del propio ordenador puede cambiar de puerto. */
export function vuelveBien(c: Cliente, destino: string): boolean {
  if (c.vuelveA.includes(destino)) return !/^(javascript|data):/i.test(destino);
  const sinPuerto = (u: string) => {
    if (!URL.canParse(u)) return null;
    const x = new URL(u);
    if (x.protocol !== 'http:' || !LOCALES.includes(x.hostname) || x.username || x.password || x.hash) return null;
    return `${x.hostname}${x.pathname}${x.search}`;
  };
  const suyo = sinPuerto(destino);
  return suyo !== null && c.vuelveA.some((u) => sinPuerto(u) === suyo);
}
