import { execFileSync } from 'node:child_process';

export const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
export const lineas = (texto) => texto.split('\n').filter(Boolean);

/** Punto del que sale la rama: BASE_SHA en CI, `origin/main` en local. */
export function base() {
  const pedida = process.env.BASE_SHA;
  const ref = pedida && !/^0+$/.test(pedida) ? pedida : process.env.CI ? 'HEAD~1' : 'origin/main';
  return git('merge-base', ref, 'HEAD');
}

export function terminar(errores) {
  for (const e of errores) console.error(process.env.CI ? `::error::${e}` : `✖ ${e}`);
  if (errores.length > 0) process.exit(1);
}
