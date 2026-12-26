// Comprueba que el PR se entiende sin leer el código.
import { base, git, lineas, terminar } from './git.mjs';

const { TITULO = '', CUERPO = '' } = process.env;
const APARTADOS = ['Qué cambia', 'Cómo comprobarlo', 'Riesgo', 'Sin hacer o sin probar'];
const LIMITE = 600;
const errores = [];

if (!/^(feat|fix|perf|refactor|test|docs|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: \S.{4,}/.test(TITULO)) {
  errores.push(
    'El título debe ser como «feat(panel): archivar un reto». Tipos: feat, fix, perf, refactor, test, docs, build, ci, chore, revert.',
  );
}
const cuerpo = CUERPO.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '');
for (const apartado of APARTADOS) {
  const texto = cuerpo
    .split(/^## /m)
    .find((s) => s.startsWith(`${apartado}\n`))
    ?.slice(apartado.length)
    .trim();
  if (!texto) errores.push(`Falta rellenar el apartado «${apartado}» de la descripción.`);
}

// El tamaño avisa y no bloquea: partir mal un cambio es peor que revisarlo entero.
const total = lineas(git('diff', '--numstat', base(), 'HEAD'))
  .map((l) => l.split('\t'))
  .filter(
    ([mas, , f]) =>
      mas !== '-' && !/(^|\/)(pnpm-lock\.yaml|docs\/.*|tests?\/.*|e2e\/.*|[^/]*\.(test|spec)\.tsx?)$/.test(f),
  )
  .reduce((n, [mas, menos]) => n + Number(mas) + Number(menos), 0);
if (total > LIMITE)
  console.log(`::warning::${total} líneas de código sin contar pruebas (orientación: ${LIMITE}). ¿Se puede partir?`);

terminar(errores);
