import type { RetoEntrante } from '@landu/contracts';

export type ResultadoEnvio = 'enviado' | 'sin_conexion' | 'error';

/**
 * Envía el reto a la API. Si la web no tiene API configurada, lo dice:
 * nunca se muestra como enviado algo que no ha llegado a ninguna parte.
 */
export async function enviarReto(
  reto: RetoEntrante,
  apiUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL,
  pedir: typeof fetch = fetch,
): Promise<ResultadoEnvio> {
  if (!apiUrl) return 'sin_conexion';
  try {
    const res = await pedir(`${apiUrl.replace(/\/$/, '')}/retos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reto),
    });
    return res.ok ? 'enviado' : 'error';
  } catch {
    return 'error';
  }
}
