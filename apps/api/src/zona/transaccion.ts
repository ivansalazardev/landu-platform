import type { Conexion, DbConnection } from '@landu/db';

export async function transaccion<T>(db: DbConnection, hacer: (c: Conexion) => Promise<T>): Promise<T> {
  const c = await db.pool.connect();
  // Mientras está reservada, un corte de la base de datos avisa aquí; sin esto, tiraría el servicio.
  let corte: Error | undefined;
  const alCortarse = (e: Error) => (corte = e);
  c.on('error', alCortarse);
  try {
    await c.query('BEGIN');
    const r = await hacer(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch((error: Error) => (corte = error));
    throw e;
  } finally {
    c.off('error', alCortarse);
    c.release(corte);
  }
}

/** Para juntar cada fila con su padre sin una consulta por cada uno. */
export function agrupar<T>(filas: T[], clave: (f: T) => string): (id: string) => T[] {
  const mapa = new Map<string, T[]>();
  for (const f of filas) {
    const lista = mapa.get(clave(f));
    if (lista) lista.push(f);
    else mapa.set(clave(f), [f]);
  }
  return (id) => mapa.get(id) ?? [];
}
