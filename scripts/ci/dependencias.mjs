// Falla si el cambio añade una dependencia de producción con un fallo grave conocido.
// Los fallos que ya estaban se muestran como aviso, para no parar trabajo que no los ha traído.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { base, git, terminar } from './git.mjs';

function graves(carpeta) {
  const { stdout } = spawnSync('pnpm', ['audit', '--prod', '--json'], {
    cwd: carpeta,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const { advisories } = JSON.parse(stdout);
  if (!advisories) throw new Error(`No se ha podido consultar el registro de fallos: ${stdout.slice(0, 300)}`);
  return new Map(
    Object.values(advisories)
      .filter((a) => a.severity === 'high' || a.severity === 'critical')
      .map((a) => [`${a.github_advisory_id} ${a.module_name}`, `${a.module_name}: ${a.title} (${a.url})`]),
  );
}

const ahora = graves('.');
let antes = ahora;
const desde = base();
if (git('diff', '--name-only', desde, 'HEAD', '--', 'pnpm-lock.yaml') !== '') {
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'landu-base-'));
  git('worktree', 'add', '--detach', copia, desde);
  try {
    antes = graves(copia);
  } finally {
    git('worktree', 'remove', '--force', copia);
  }
}

const heredados = [...ahora.keys()].filter((k) => antes.has(k)).length;
if (heredados > 0)
  console.log(`${process.env.CI ? '::warning::' : ''}${heredados} fallos graves conocidos que ya estaban en la base.`);
terminar([...ahora].filter(([k]) => !antes.has(k)).map(([, texto]) => texto));
