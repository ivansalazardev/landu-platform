'use client';

import { useEffect, useRef } from 'react';
import { HILOS, PUNTOS, trazarForma, type NombreForma } from '@/lib/hilos';

const CAMBIO_MS = 2200;
/** Parte del cambio que cada hilo puede esperar antes de moverse. La misma cuenta está en el sombreador. */
const ESPERA = 0.45;

const VERTICES = `
attribute vec4 desde, hasta;
attribute vec2 hilo;
uniform float cambio, tiempo, aspecto, escala, punto;
uniform vec2 giro;
varying float color, luz, fondo;
void main() {
  float m = clamp((cambio - hilo.x * ${ESPERA}) / ${1 - ESPERA}, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec4 p = mix(desde, hasta, m);
  float medio = m * (1.0 - m) * 4.0;
  p.xyz += medio * 0.22 * vec3(sin(p.y * 5.0 + hilo.x * 40.0), cos(p.z * 5.0 + hilo.x * 31.0), sin(p.x * 5.0 + hilo.x * 23.0));
  p.xyz += 0.014 * sin(vec3(tiempo * 0.9, tiempo * 0.7, tiempo * 0.8) + hilo.x * 60.0 + hilo.y * 9.0);
  float a = giro.x, b = giro.y;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz;
  float z = 4.2 - p.z;
  gl_Position = vec4(p.x * escala / aspecto, p.y * escala, 0.0, z);
  float paso = fract(hilo.y - tiempo * (0.10 + hilo.x * 0.08) + hilo.x * 7.0);
  luz = smoothstep(0.90, 1.0, paso) * step(fract(hilo.x * 45.0), 0.3);
  color = p.w;
  fondo = clamp((p.z + 1.4) / 2.8, 0.0, 1.0);
  gl_PointSize = punto * (0.55 + luz * 1.1) * (0.5 + fondo);
}`;
const COLORES = `
precision mediump float;
uniform float lineas;
varying float color, luz, fondo;
void main() {
  if (lineas < 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
  vec3 c = mix(vec3(1.0, 0.42, 0.28), vec3(0.16, 0.56, 0.68), smoothstep(0.15, 0.55, color));
  c = mix(c, vec3(0.40, 0.92, 0.79), smoothstep(0.55, 0.85, color));
  c = mix(c, vec3(0.95, 1.0, 0.99), max(luz, smoothstep(0.85, 1.05, color) * 0.6));
  float alfa = (0.12 + 0.88 * fondo * fondo) * mix(0.32 + luz * 0.68, 0.42 + luz * 0.58, lineas);
  gl_FragColor = vec4(c * alfa, alfa);
}`;

/** Cuánto ha avanzado un hilo cuando el cambio va por `t`. */
function avance(t: number, hilo: number) {
  const m = Math.min(1, Math.max(0, (t - hilo * ESPERA) / (1 - ESPERA)));
  return m * m * (3 - 2 * m);
}

function preparar(gl: WebGLRenderingContext) {
  const programa = gl.createProgram()!;
  for (const [tipo, codigo] of [
    [gl.VERTEX_SHADER, VERTICES],
    [gl.FRAGMENT_SHADER, COLORES],
  ] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  const atributo = (nombre: string, tam: number) => {
    const memoria = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, memoria);
    const sitio = gl.getAttribLocation(programa, nombre);
    gl.enableVertexAttribArray(sitio);
    gl.vertexAttribPointer(sitio, tam, gl.FLOAT, false, 0, 0);
    return (datos: Float32Array) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, memoria);
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW);
    };
  };
  const poner = { desde: atributo('desde', 4), hasta: atributo('hasta', 4), hilo: atributo('hilo', 2) };
  const hilo = new Float32Array(HILOS * PUNTOS * 2);
  const tramos = new Uint16Array(HILOS * (PUNTOS - 1) * 2);
  for (let i = 0, t = 0; i < HILOS; i += 1) {
    for (let j = 0; j < PUNTOS; j += 1) {
      hilo.set([i / HILOS, j / PUNTOS], (i * PUNTOS + j) * 2);
      if (j < PUNTOS - 1) {
        tramos[t++] = i * PUNTOS + j;
        tramos[t++] = i * PUNTOS + j + 1;
      }
    }
  }
  poner.hilo(hilo);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tramos, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const u = (nombre: string) => gl.getUniformLocation(programa, nombre);
  const sitios = {
    cambio: u('cambio'),
    tiempo: u('tiempo'),
    aspecto: u('aspecto'),
    escala: u('escala'),
    punto: u('punto'),
    giro: u('giro'),
    lineas: u('lineas'),
  };
  return { poner, sitios, tramos: tramos.length };
}

/** Escena decorativa. Sin WebGL queda vacía y la página se entiende igual. */
export function Hilos({ forma, quieta = false }: { forma: NombreForma; quieta?: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const control = useRef({ cambiar: (_: NombreForma) => {}, quieta: (_: boolean) => {} });

  useEffect(() => {
    const el = lienzo.current!;
    const gl = el.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
    const listo = gl && preparar(gl);
    if (!gl || !listo) return;
    const { poner, sitios } = listo;
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let actual: NombreForma | null = null;
    let desde = trazarForma('nudo');
    let hasta = desde;
    let cambio = 1;
    let tiempo = 0;
    let anterior = 0;
    let id = 0;
    let visible = false;
    let parada = reducido;
    const raton = { x: 0, y: 0, gx: 0, gy: 0 };
    poner.desde(desde);
    poner.hasta(hasta);

    const pintar = () => {
      const [ancho, alto] = [el.clientWidth, el.clientHeight];
      if (!ancho || !alto) return;
      const densidad = Math.min(devicePixelRatio, 2);
      const [w, h] = [Math.round(ancho * densidad), Math.round(alto * densidad)];
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(sitios.cambio, cambio);
      gl.uniform1f(sitios.tiempo, tiempo);
      gl.uniform1f(sitios.aspecto, w / h);
      // Encaja la forma en el lado corto.
      gl.uniform1f(sitios.escala, 2.75 * Math.min(1, w / h / 1.1));
      gl.uniform1f(sitios.punto, 1.7 * densidad);
      gl.uniform2f(sitios.giro, Math.sin(tiempo * 0.16) * 0.5 - 0.45 + raton.gx, 0.34 + raton.gy);
      gl.uniform1f(sitios.lineas, 1);
      gl.drawElements(gl.LINES, listo.tramos, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(sitios.lineas, 0);
      gl.drawArrays(gl.POINTS, 0, HILOS * PUNTOS);
    };
    const paso = (ahora: number) => {
      const ms = Math.min(50, ahora - (anterior || ahora));
      anterior = ahora;
      cambio = Math.min(1, cambio + ms / CAMBIO_MS);
      if (!parada) tiempo += ms / 1000;
      raton.gx += (raton.x - raton.gx) * 0.06;
      raton.gy += (raton.y - raton.gy) * 0.06;
      pintar();
      id = visible && (!parada || cambio < 1) ? requestAnimationFrame(paso) : 0;
    };
    const arrancar = () => {
      if (id || !visible) return;
      anterior = 0;
      id = requestAnimationFrame(paso);
    };
    control.current = {
      cambiar: (nueva) => {
        if (nueva === actual) return;
        actual = nueva;
        if (cambio < 1) {
          // Se sale de donde esté cada hilo, aunque el cambio anterior no haya terminado.
          const parcial = new Float32Array(desde.length);
          for (let k = 0; k < parcial.length; k += 1) {
            const m = avance(cambio, Math.floor(k / 4 / PUNTOS) / HILOS);
            parcial[k] = desde[k]! + (hasta[k]! - desde[k]!) * m;
          }
          desde = parcial;
        } else {
          desde = hasta;
        }
        hasta = trazarForma(nueva);
        poner.desde(desde);
        poner.hasta(hasta);
        cambio = reducido ? 1 : 0;
        arrancar();
      },
      quieta: (q) => {
        parada = q || reducido;
        arrancar();
      },
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e!.isIntersecting;
      if (visible) arrancar();
      else {
        cancelAnimationFrame(id);
        id = 0;
      }
    });
    io.observe(el);
    const ro = new ResizeObserver(pintar);
    ro.observe(el);
    const mover = (e: PointerEvent) => {
      if (parada || e.pointerType === 'touch') return;
      raton.x = (e.clientX / innerWidth - 0.5) * 0.7;
      raton.y = (e.clientY / innerHeight - 0.5) * 0.4;
    };
    addEventListener('pointermove', mover, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      id = 0;
      visible = false;
      io.disconnect();
      ro.disconnect();
      removeEventListener('pointermove', mover);
    };
  }, []);

  useEffect(() => control.current.cambiar(forma), [forma]);
  useEffect(() => control.current.quieta(quieta), [quieta]);

  return <canvas ref={lienzo} className="hilos" aria-hidden="true" />;
}
