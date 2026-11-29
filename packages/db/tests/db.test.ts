import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  AUTOMATION_AI_ES_SEED,
  DEFAULT_LEDGER_ACCOUNTS,
  createDbConnection,
  ledgerEntries,
  ledgerTransactions,
  runMigrations,
  runSeed,
} from '../src/index.js';

test('Drizzle schema exports core tables and base ledger accounts sum structure', () => {
  assert.ok(ledgerTransactions);
  assert.ok(ledgerEntries);
  assert.equal(DEFAULT_LEDGER_ACCOUNTS.length, 6);
  assert.equal(AUTOMATION_AI_ES_SEED.id, 'automation-ai-es');
  const weightSum = AUTOMATION_AI_ES_SEED.defaultMilestonesBlueprint.reduce(
    (sum, item) => sum + item.weightPct,
    0,
  );
  assert.equal(weightSum, 100);
});

test('SQL migration 0001 contains deferred zero-sum constraint trigger and RLS policies', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    '../../supabase/migrations/0001_landu_core_and_ledger.sql',
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.ok(sql.includes('verify_ledger_transaction_balanced'));
  assert.ok(sql.includes('DEFERRABLE INITIALLY DEFERRED'));
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'));
});

test('PostgreSQL 16 + pgvector integration: migrations, idempotent seed, and unbalanced ledger COMMIT rejection', async (t) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    t.skip('DATABASE_URL not set — skipping live Postgres integration test');
    return;
  }

  const conn = createDbConnection(databaseUrl);
  try {
    await runMigrations(conn.pool);
    const seed1 = await runSeed(conn.pool);
    const seed2 = await runSeed(conn.pool);
    assert.equal(seed1.verticalPackId, 'automation-ai-es');
    assert.equal(seed2.accountsSeeded, 6);

    // 1. Unbalanced ledger transaction MUST fail at COMMIT via trg_ledger_balanced
    const unbalancedClient = await conn.pool.connect();
    try {
      await unbalancedClient.query('BEGIN');
      const txRes = await unbalancedClient.query<{ id: string }>(
        `INSERT INTO ledger_transactions (idempotency_key, description)
         VALUES ($1, 'Intentional unbalanced test tx') RETURNING id`,
        [`test-unbalanced-${Date.now()}`],
      );
      const txId = txRes.rows[0]!.id;
      await unbalancedClient.query(
        `INSERT INTO ledger_entries (transaction_id, account_code, amount_cents)
         VALUES ($1, 'PSP_ESCROW_CASH', 500000), ($1, 'CLIENT_ESCROW_LIABILITY', -450000)`,
        [txId],
      );
      await assert.rejects(
        async () => {
          await unbalancedClient.query('COMMIT');
        },
        /unbalanced/i,
      );
      await unbalancedClient.query('ROLLBACK');
    } finally {
      unbalancedClient.release();
    }

    // 2. Balanced double-entry transaction MUST commit cleanly
    const balancedClient = await conn.pool.connect();
    try {
      await balancedClient.query('BEGIN');
      const txRes = await balancedClient.query<{ id: string }>(
        `INSERT INTO ledger_transactions (idempotency_key, description)
         VALUES ($1, 'Balanced escrow test tx') RETURNING id`,
        [`test-balanced-${Date.now()}`],
      );
      const txId = txRes.rows[0]!.id;
      await balancedClient.query(
        `INSERT INTO ledger_entries (transaction_id, account_code, amount_cents)
         VALUES ($1, 'PSP_ESCROW_CASH', 500000), ($1, 'CLIENT_ESCROW_LIABILITY', -500000)`,
        [txId],
      );
      await balancedClient.query('COMMIT');

      const sumRes = await balancedClient.query<{ sum: string }>(
        `SELECT SUM(amount_cents)::text AS sum FROM ledger_entries WHERE transaction_id = $1`,
        [txId],
      );
      assert.equal(sumRes.rows[0]?.sum, '0');
    } finally {
      balancedClient.release();
    }
  } finally {
    await conn.close();
  }
});
