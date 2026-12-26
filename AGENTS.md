# Cómo se trabaja en Landu

Reglas para cualquier persona o agente que cambie este repositorio. Lo que una máquina puede comprobar lo
comprueba la CI; aquí está lo demás.

## Producto y demo

- **Producto:** `apps/site` (web), el servicio que arranca en `apps/api/src/main-retos.ts` y lo que usan de `packages/`.
- **Demo:** `apps/web` y el servicio de `apps/api/src/main.ts` con sus `modules/`. No se publica ni se amplía. El
  producto no puede importar nada de ella; si algo sirve, se copia, se revisa y se prueba como código nuevo.

## Arquitectura

- **La web solo pinta páginas.** Ni reglas de negocio ni acceso a la base de datos. Todo pasa por el servicio.
- **Un único servicio NestJS, por módulos.** Es el único que lee y escribe en PostgreSQL.
- **`packages/core`:** reglas de negocio puras, sin red, base de datos ni frameworks.
- **`packages/contracts`:** la forma de los datos que viajan entre web y servicio, validada con Zod en el servicio.
- **Nunca se confía en lo que manda el navegador.** Importes, permisos y estados los calcula el servidor.
- **Dinero:** céntimos enteros, asientos de partida doble que suman cero y clave de idempotencia. Nada se borra ni se edita: se compensa.
- **Datos personales:** no van a registros, a errores ni a modelos de IA. En pruebas y ejemplos, siempre inventados.
- **El repositorio es público.** Ni claves, ni nombres de clientes, ni datos de negocio en código, commits o PR.

## De la idea a `main`

1. **Acordar el resultado.** Antes de programar, se escribe qué podrá hacer quién y cómo se sabrá que funciona. Si hay
   pantallas nuevas, primero un prototipo con datos inventados que valide el responsable del producto.
2. **Rama desde `main` y PR en borrador pronto.** Un PR, un resultado. Orientación: hasta 600 líneas sin contar
   pruebas. Una función grande se parte en pasos que funcionan por separado.
3. **Probar lo que importa** (abajo) y pasar `pnpm verificar`.
4. **Revisar según el riesgo** (abajo) y rellenar la ficha del PR en lenguaje llano.
5. **Fusionar** con «Squash and merge», CI en verde y el sí del responsable del producto. Fusionar no es publicar: son dos permisos distintos.

## Riesgo

| Riesgo | Qué es                                                     | Qué exige, además de la CI                                                                                            |
| ------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Bajo   | Textos, estilos, documentación                             | Mirar las capturas en móvil y ordenador                                                                               |
| Medio  | Comportamiento nuevo o cambiado                            | Pruebas del cambio y revisión de quien no lo ha escrito (persona o agente con contexto limpio, p. ej. `/code-review`) |
| Alto   | Dinero, datos personales, permisos, migraciones, contratos | Lo anterior, PR aparte, cómo volver atrás y aprobación expresa del responsable del producto para ese riesgo           |

Ante la duda, el riesgo superior.

## Pruebas

- Regla de negocio: prueba en `packages/core`, con los casos límite.
- Ruta del servicio: prueba contra PostgreSQL real, con lo que debe rechazar (sin sesión, de otra empresa, datos falsos).
- Recorrido completo de una persona: prueba en navegador en `e2e/site`.
- **Fallo corregido: primero una prueba que lo reproduzca**, después el arreglo.
- No se omite, borra ni relaja una prueba para poner la CI en verde. Si una prueba falla a veces, es un fallo.

## Migraciones

Una migración que está en `main` no se edita: se corrige con otra. Cada tabla nueva activa `ROW LEVEL SECURITY`. Los
cambios que rompen (borrar o renombrar) van en dos pasos: primero convive lo nuevo con lo antiguo y, en otro PR, se retira.

## Comandos

```bash
pnpm verificar          # formato, límites entre módulos, tipos, estilo, pruebas y compilación
pnpm formato:arreglar   # aplica el formato a lo que has cambiado
pnpm test:ci            # todas las pruebas; necesita DATABASE_URL con las migraciones aplicadas
pnpm test:navegador     # la web en Chromium; necesita DATABASE_URL y la compilación con
                        # NEXT_PUBLIC_API_URL=http://127.0.0.1:3201
```

## Terminado

El resultado acordado se cumple, la CI está en verde, lo ha revisado quien tocaba, la ficha del PR dice cómo
comprobarlo y lo que no se ha hecho o probado está escrito en ella.
