// Prettier solo sobre lo que cambia: el código antiguo se ordena cuando se toca.
import { spawnSync } from 'node:child_process';
import { base, git, lineas } from './git.mjs';

const arreglar = process.argv.includes('--arreglar');
const nuevos = arreglar ? lineas(git('ls-files', '--others', '--exclude-standard')) : [];
const ficheros = [...lineas(git('diff', '--name-only', '--diff-filter=ACMR', base())), ...nuevos];
if (ficheros.length > 0) {
  const { status } = spawnSync(
    'pnpm',
    [
      'exec',
      'prettier',
      arreglar ? '--write' : '--check',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...ficheros,
    ],
    { stdio: 'inherit' },
  );
  if (status !== 0) console.error('Se arregla con: pnpm formato:arreglar');
  process.exit(status ?? 1);
}
