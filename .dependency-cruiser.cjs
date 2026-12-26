/** Límites entre las partes del proyecto. La explicación está en AGENTS.md. */
const WEB = '^apps/(site|web)/';

module.exports = {
  forbidden: [
    {
      name: 'sin-ciclos',
      comment: 'Dos ficheros que se importan entre sí no se pueden cambiar por separado.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'web-sin-datos',
      comment: 'La web solo pinta páginas y llama al servicio: nunca accede a la base de datos ni a su código.',
      severity: 'error',
      from: { path: WEB },
      to: { path: '(^packages/db/|^@landu/(db|api)|^apps/api/|(^|node_modules/)(pg|drizzle-orm|postgres|@nestjs)/)' },
    },
    {
      name: 'core-puro',
      comment: 'Las reglas de negocio no dependen de la base de datos, la red ni ningún framework.',
      severity: 'error',
      from: { path: '^packages/core/src/' },
      to: { pathNot: '(^packages/core/src/|(^|node_modules/)zod)' },
    },
    {
      name: 'contratos-ligeros',
      comment: 'Los contratos los usan la web y el servicio: solo pueden depender de core y zod.',
      severity: 'error',
      from: { path: '^packages/contracts/src/' },
      to: { pathNot: '(^packages/(contracts|core)/|^@landu/core$|(^|node_modules/)zod)' },
    },
    {
      name: 'demo-aislada',
      comment: 'El producto no puede apoyarse en la demo: apps/web, ni el servicio de apps/api/src/main.ts.',
      severity: 'error',
      from: {
        path: '^apps/(site/|api/src/)',
        pathNot: '^apps/api/src/(main\\.ts|app\\.module\\.ts|modules/|common/|infrastructure/)',
      },
      to: { path: '^apps/(web/|api/src/(app\\.module\\.ts|modules/|common/|infrastructure/))' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|\\.next)/' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'require', 'node', 'default'],
    },
  },
};
