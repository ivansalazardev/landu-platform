/**
 * Lo que cada empresa cuenta de sí misma va en la misma columna de `empresas` (`e`): el proveedor, su perfil; el
 * cliente, los datos de su empresa. Aquí se separan, para que nadie lea lo uno como lo otro.
 */
/** Los guardados antes de que hubiera casos no los llevan. */
export const PERFIL = `CASE WHEN e.parte = 'proveedor' THEN '{"habilidades":[],"casos":[]}'::jsonb || e.perfil END`;
export const DECLARADO = `${PERFIL} AS perfil, CASE WHEN e.parte = 'cliente' THEN e.perfil END AS datos,
  e.por_revisar AS "enRevision"`;
