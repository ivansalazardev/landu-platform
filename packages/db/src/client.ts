import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolClient } from 'pg';
import * as schema from './schema.js';

export type LanduDatabase = NodePgDatabase<typeof schema>;

/** Una conexión reservada, para usar dentro de una transacción. */
export type Conexion = PoolClient;

export interface DbConnection {
  pool: Pool;
  db: LanduDatabase;
  close: () => Promise<void>;
}

export function createDbConnection(
  connectionString: string = process.env.DATABASE_URL ??
    'postgresql://landu:landu_dev_password@127.0.0.1:5432/landu_platform',
): DbConnection {
  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });

  return {
    pool,
    db,
    close: async () => {
      await pool.end();
    },
  };
}

/**
 * Executes a callback within a PostgreSQL transaction where `app.current_user_id`
 * and `app.current_org_id` are propagated via SET LOCAL so Row Level Security (RLS)
 * policies enforce strict multi-tenant isolation.
 */
export async function withTenantTransaction<T>(
  pool: Pool,
  tenant: { userId: string; organizationId: string },
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [tenant.userId]);
    await client.query("SELECT set_config('app.current_org_id', $1, true)", [tenant.organizationId]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
