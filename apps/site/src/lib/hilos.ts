/**
 * Formas que dibujan los mismos hilos. El nudo es el problema; las demás, una solución ordenada.
 * Cada punto lleva x, y, z y un color de 0 (coral, problema) a 1 (verde, resuelto).
 */
export const HILOS = 180;
export const PUNTOS = 140;

const TAU = Math.PI * 2;
type Punto = [number, number, number, number];
/** `h`: qué hilo, de 0 a 1. `u`: a qué altura del hilo, de 0 a 1. `i`: número de hilo. */
type Forma = (h: number, u: number, i: number) => Punto;

/** Azar repetible: la misma forma en cada visita. */
const azar = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const esfera = (radio: number, lat: number, lon: number): [number, number, number] => [
  radio * Math.cos(lat) * Math.cos(lon),
  radio * Math.sin(lat),
  radio * Math.cos(lat) * Math.sin(lon),
];

const FORMAS = {
  nudo: (_h, u, i) => {
    const eje = (k: number) => {
      const f = [1, 2, 3].map(
        (n) => Math.sin(TAU * (u * n + azar(i * 9 + k * 3 + n))) * (0.35 + azar(i + k * 50 + n * 7) * 0.65),
      );
      return (f[0]! * 0.62 + f[1]! * 0.42 + f[2]! * 0.24) * 1.05;
    };
    return [eje(1) * 1.15, eje(2), eje(3), azar(i) * 0.22];
  },
  /** Documentos: planos apilados. */
  capas: (_h, u, i) => {
    const capa = i % 6;
    const linea = Math.floor(i / 6) / (HILOS / 6 - 1);
    return [(u - 0.5) * 2, (capa - 2.5) * 0.3, (linea - 0.5) * 1.5, capa === 3 ? 1 : 0.72];
  },
  /** Previsión: una superficie continua. */
  superficie: (h, u) => {
    const [x, z] = [(u - 0.5) * 2.8, (h - 0.5) * 2.2];
    const y =
      Math.sin(x * 2.3 + 0.6) * 0.32 * Math.cos(z * 1.5) + Math.exp(-((x - 0.7) ** 2 + z ** 2) * 3.2) * 0.85 - 0.25;
    return [x, y, z, 0.62 + Math.max(0, y) * 0.6];
  },
  /** Asistente: un núcleo con capas de control alrededor. */
  nucleo: (_h, u, i) => {
    const dentro = i % 3 === 0;
    const n = Math.floor(i / 3) / (HILOS / 3 - 1);
    if (dentro) return [...esfera(0.46, TAU * u, Math.PI * n), 1];
    const giro = i % 3 === 1 ? 0 : Math.PI / 2;
    const [x, y, z] = esfera(1.15, (n - 0.5) * Math.PI * 0.94, TAU * u);
    return [x * Math.cos(giro) - y * Math.sin(giro), x * Math.sin(giro) + y * Math.cos(giro), z, 0.7];
  },
  /** Vigilancia: un ciclo que no se corta. */
  anillo: (h, u) => {
    const a = TAU * u;
    const b = TAU * h + a * 2;
    const r = 0.86 + Math.cos(b) * 0.3;
    return [r * Math.cos(a), r * Math.sin(a), Math.sin(b) * 0.33, 0.85];
  },
  /** Elegir: tres opciones, una destacada. */
  opciones: (_h, u, i) => {
    const g = (i % 3) - 1;
    const n = Math.floor(i / 3) / (HILOS / 3);
    const [x, y, z] = esfera(g === 0 ? 0.56 : 0.36, Math.PI * (u - 0.5), TAU * n);
    return [x + g * 1.02, y + (g === 0 ? 0.12 : -0.12), z + (g === 0 ? 0.4 : -0.1), g === 0 ? 0.95 : 0.55];
  },
  /** Firmar: dos partes que se trenzan en una. */
  trenza: (_h, u, i) => {
    const lado = i % 2 ? Math.PI : 0;
    const n = TAU * (Math.floor(i / 2) / (HILOS / 2));
    const a = TAU * 1.4 * u + lado;
    const abre = 0.36 + Math.abs(u - 0.5) * 0.35;
    return [
      (u - 0.5) * 2.6,
      Math.cos(a) * abre + Math.cos(n) * 0.15,
      Math.sin(a) * abre + Math.sin(n) * 0.15,
      lado ? 1 : 0.6,
    ];
  },
  /** Avanzar: entregas, una tras otra y cada vez más arriba. */
  entregas: (_h, u, i) => {
    const paso = i % 4;
    const n = Math.floor(i / 4) / (HILOS / 4 - 1);
    const r = 0.36 * Math.sqrt(1 - (n * 0.86) ** 2);
    return [
      (paso - 1.5) * 0.76 + Math.cos(TAU * u) * r,
      (paso - 1.5) * 0.4 + (n - 0.5) * 0.3,
      Math.sin(TAU * u) * r,
      0.5 + paso * 0.17,
    ];
  },
} satisfies Record<string, Forma>;

export type NombreForma = keyof typeof FORMAS;

export function trazarForma(nombre: NombreForma): Float32Array {
  const forma: Forma = FORMAS[nombre];
  const datos = new Float32Array(HILOS * PUNTOS * 4);
  for (let i = 0; i < HILOS; i += 1) {
    for (let j = 0; j < PUNTOS; j += 1) {
      datos.set(forma(i / HILOS, j / (PUNTOS - 1), i), (i * PUNTOS + j) * 4);
    }
  }
  return datos;
}
