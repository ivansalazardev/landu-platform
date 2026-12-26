// Lanza todas las pruebas y falla también si alguna se omite: una prueba omitida parece verde sin serlo.
import { spawnSync } from 'node:child_process';
import { terminar } from './git.mjs';

if (!process.env.DATABASE_URL)
  terminar(['Falta DATABASE_URL: hace falta un PostgreSQL con las migraciones aplicadas.']);

const errores = [];
for (const args of [
  ['turbo', 'test', '--force', '--ui=stream'],
  ['exec', 'tsx', '--tsconfig', 'apps/api/tsconfig.json', '--test', 'e2e/*.test.ts'],
]) {
  const { status, stdout, stderr } = spawnSync('pnpm', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  process.stdout.write(stdout + stderr);
  if (status !== 0) errores.push(`Ha fallado: pnpm ${args.join(' ')}`);
  if (/# skipped [1-9]/.test(stdout) || /ℹ skipped [1-9]/.test(stdout))
    errores.push(`Hay pruebas omitidas en: pnpm ${args.join(' ')}`);
}
terminar(errores);
