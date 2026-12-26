import fs from 'node:fs';
import path from 'node:path';
import type { Pool } from 'pg';
import { createDbConnection } from './client.js';

function resolveMigrationsDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'supabase/migrations'),
    path.resolve(process.cwd(), '../supabase/migrations'),
    path.resolve(process.cwd(), '../../supabase/migrations'),
    path.resolve(process.cwd(), '../../../supabase/migrations'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error(`Could not locate supabase/migrations directory from ${process.cwd()}`);
}

export async function runMigrations(pool: Pool): Promise<string[]> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS _landu_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const migrationsDir = resolveMigrationsDir();
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const appliedNow: string[] = [];
  for (const file of files) {
    const existing = await pool.query('SELECT 1 FROM _landu_migrations WHERE filename = $1', [file]);
    if (existing.rowCount && existing.rowCount > 0) {
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO _landu_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      appliedNow.push(file);
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
    } finally {
      client.release();
    }
  }

  return appliedNow;
}

if (process.argv[1]?.endsWith('migrate.ts') || process.argv[1]?.endsWith('migrate.js')) {
  const conn = createDbConnection();
  void runMigrations(conn.pool)
    .then((applied) => {
      console.log(`Migrations applied (${applied.length}):`, applied);
    })
    .finally(() => conn.close());
}
