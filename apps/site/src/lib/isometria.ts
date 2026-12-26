/** Dibujo isométrico: `x` va hacia abajo a la derecha, `y` hacia abajo a la izquierda y `z` hacia arriba. */
const U = 38;
const red = (n: number) => Math.round(n * 10) / 10;

/** Colores de la cara de arriba, la de la izquierda (con luz) y la de la derecha (en sombra). */
export type Colores = [string, string, string];
type P3 = [number, number, number];

export const punto = (x: number, y: number, z: number): [number, number] => [
  red((x - y) * U * 0.866),
  red((x + y) * U * 0.5 - z * U),
];
export const puntos = (...ps: P3[]) => ps.map((p) => punto(...p).join(',')).join(' ');

/** Las tres caras que se ven de una caja, en el orden de `Colores`. */
export function caja([x, y, z]: P3, [w, d, h]: P3): [string, string, string] {
  const [X, Y, Z] = [x + w, y + d, z + h];
  return [
    puntos([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]),
    puntos([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]),
    puntos([X, Y, z], [X, y, z], [X, y, Z], [X, Y, Z]),
  ];
}
/** Rectángulo pegado a la cara izquierda, que está en `y`. */
export const enFachada = (y: number, x: number, z: number, w: number, h: number) =>
  puntos([x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]);
/** Rectángulo pegado a la cara derecha, que está en `x`. */
export const enLateral = (x: number, y: number, z: number, d: number, h: number) =>
  puntos([x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]);
export const enPlano = (x: number, y: number, w: number, d: number) =>
  puntos([x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]);
