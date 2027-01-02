# @landu/site

Web pública para empresas de cualquier sector. No depende de `apps/web`.

- `/`: elegir un tipo de reto, calcular su coste anual y enviar el reto.
  La portada lleva un montaje de vídeos de Pexels (`public/portada.mp4`; clips 4293548, 3248994, 6804109 y 6558514).
- `/soluciones`: un plan de proyecto por reto habitual (`src/lib/soluciones.ts`): qué se construye, fases, coste
  orientativo y qué exigir. No cuentan trabajos hechos por Landu. Cada dato de fuera enlaza a su fuente.
- `/hoja-ejemplo`: hoja completa de una empresa inventada, para enseñar.
- `/oportunidades`: para proveedores. Retos de Landu y licitaciones públicas, siempre separados. Las
  licitaciones se eligen a mano en `src/lib/licitaciones.ts` y desaparecen al vencer su plazo.
- `/panel`: uso interno. Revisar cada reto, añadir ayudas y preparar la hoja del cliente.
- `/hoja#<token>`: la hoja que abre el cliente. Quien tenga el enlace puede verla.

`pnpm --filter @landu/site dev` la abre en http://localhost:3100.

El formulario hace `POST {NEXT_PUBLIC_API_URL}/retos` con `RetoEntranteSchema` (`@landu/contracts`).
Sin esa variable, la web avisa de que no se ha enviado nada.

Lo recibe `apps/api/src/main-retos.ts`, un servicio aparte de la demo:

```bash
pnpm --filter @landu/db migrate      # crea la tabla retos_entrantes
DATABASE_URL=... CORS_ORIGIN=http://localhost:3100 pnpm --filter @landu/api dev:retos
```

Guarda primero y avisa después. El aviso por correo necesita `SMTP_URL`, `AVISOS_DE` y `AVISOS_PARA`;
mientras falten, los retos quedan guardados con el aviso pendiente. Detrás de un proxy hay que indicar
en `IP_HEADER` la cabecera con la IP real, o el límite de envíos se aplicará a todos a la vez.

El panel se abre con `PANEL_CLAVE` (16 caracteres o más); sin ella está cerrado. La sesión dura 12 horas y
cambiar la clave cierra las abiertas. Las ayudas se mantienen a mano en `src/lib/ayudas.ts`.

Antes de publicarla: aviso legal y política de privacidad, y quitar `robots: noindex` de
`src/app/layout.tsx`.
