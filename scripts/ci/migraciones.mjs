// Una migración publicada puede estar aplicada en una base de datos real: se corrige con otra nueva.
import fs from 'node:fs';
import { base, git, lineas, terminar } from './git.mjs';

const CARPETA = 'supabase/migrations';
const desde = base();
const publicadas = lineas(git('ls-tree', '--name-only', desde, `${CARPETA}/`));
const errores = lineas(
  git('diff', '--name-only', '--no-renames', '--diff-filter=MD', desde, 'HEAD', '--', CARPETA),
).map((f) => `${f} ya está publicada. Deja el fichero como estaba y añade una migración nueva.`);

const numero = (f) => f.split('/').pop().slice(0, 4);
const ultima = publicadas.map(numero).sort().at(-1) ?? '';
const vistos = new Set();
for (const f of lineas(git('diff', '--name-only', '--no-renames', '--diff-filter=A', desde, 'HEAD', '--', CARPETA))) {
  if (!/^\d{4}_[a-z0-9_]+\.sql$/.test(f.split('/').pop()))
    errores.push(`${f}: el nombre debe ser como 0005_descripcion.sql.`);
  else if (numero(f) <= ultima || vistos.has(numero(f)))
    errores.push(`${f}: el número debe ser único y mayor que ${ultima}.`);
  vistos.add(numero(f));
  const sql = fs.readFileSync(f, 'utf8').replace(/--.*$/gm, '');
  for (const [, tabla] of sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?([\w."]+)/gi)) {
    if (!new RegExp(`ALTER TABLE ${tabla}\\s+ENABLE ROW LEVEL SECURITY`, 'i').test(sql)) {
      errores.push(
        `${f}: la tabla ${tabla} no activa ROW LEVEL SECURITY, así que cualquiera con acceso a la base la vería entera.`,
      );
    }
  }
}
terminar(errores);
