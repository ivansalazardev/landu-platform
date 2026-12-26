# @landu/site

Web pública para empresas industriales. No depende de `apps/web`.

- `/`: elegir un problema de planta, calcular su coste anual y enviar el reto.
- `/hoja-ejemplo`: hoja completa de una empresa inventada, para enseñar.

`pnpm --filter @landu/site dev` la abre en http://localhost:3100.

El formulario hace `POST {NEXT_PUBLIC_API_URL}/retos` con `RetoEntranteSchema` (`@landu/contracts`).
Ese punto de la API todavía no existe. Sin la variable, la web avisa de que no se ha enviado nada.

Antes de publicarla: guardar los retos en base de datos, avisar por correo, añadir aviso legal y
política de privacidad, y quitar `robots: noindex` de `src/app/layout.tsx`.
