'use client';

import { useEffect, useRef, useState } from 'react';
import { ESCENARIOS, type ClaveEscenario } from '@/lib/escenarios';
import { caja, enFachada, enLateral, enPlano, punto, puntos, type Colores } from '@/lib/isometria';

const BLANCO: Colores = ['#ffffff', '#e4f1ef', '#a9cdcf'];
const ARENA: Colores = ['#fff4e2', '#f6e3c8', '#cdb592'];
const CORAL: Colores = ['#ff9b7d', '#ff7f5c', '#d25a3b'];
const CRISTAL: Colores = ['#e6fbf5', '#bfe9e2', '#7dbdc0'];
const AZUL: Colores = ['#8fd3d6', '#2b95a3', '#187a8a'];
const SENAL: Colores = ['#a5f3dc', '#6fe3c4', '#3cae91'];

const VISTA = { x: -465, y: -160, ancho: 930, alto: 705 };
/** Adelanta la clínica y la tienda para que no tapen la plaza. */
const ADELANTE = punto(0.9, 0.9, 0).join(' ');
const LANDU_MS = 1700;
const TURNO_MS = 4800;

function Caja({ en, tam, c }: { en: [number, number, number]; tam: [number, number, number]; c: Colores }) {
  return caja(en, tam).map((p, i) => <polygon key={i} points={p} fill={c[i]} />);
}

function Arbol({ x, y }: { x: number; y: number }) {
  const [cx, cy] = punto(x, y, 0);
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx="13" ry="6.5" fill="#0b3f49" />
      <path d={`M${cx - 2} ${cy}v-14h4v14z`} fill="#8a6a4f" />
      <path d={`M${cx} ${cy - 50}l15 38q-15 8-30 0z`} fill="#38a488" />
      <path d={`M${cx} ${cy - 50}l15 38q-7 4-15 4z`} fill="#24806a" />
    </g>
  );
}

function Furgoneta({ clase, eje, c }: { clase: string; eje: 'x' | 'y'; c: Colores }) {
  const largo = (a: number, b: number): [number, number, number] => (eje === 'x' ? [a, 0.55, b] : [0.55, a, b]);
  const en = (a: number, z: number): [number, number, number] => (eje === 'x' ? [a, -0.27, z] : [-0.27, a, z]);
  return (
    <g className={`furgoneta ${clase}`}>
      <Caja en={en(0, 0.1)} tam={largo(0.85, 0.62)} c={c} />
      <Caja en={en(0.85, 0.1)} tam={largo(0.32, 0.4)} c={CRISTAL} />
    </g>
  );
}

function Oficinas() {
  const pisos = [0.6, 1.6, 2.6];
  return (
    <>
      <Caja en={[0.5, 0.5, 0]} tam={[2.8, 2.8, 3.7]} c={AZUL} />
      {pisos.map((z, i) => (
        <g key={z}>
          {[0.75, 1.6, 2.45].map((a, j) => (
            <g key={a}>
              <polygon className={`ventana v${(i * 2 + j) % 5}`} points={enFachada(3.3, a, z, 0.6, 0.62)} fill="#0b424d" />
              <polygon className={`ventana v${(i + j * 2) % 5}`} points={enLateral(3.3, a, z, 0.6, 0.62)} fill="#0a3a43" />
            </g>
          ))}
        </g>
      ))}
      <Caja en={[1.1, 1.1, 3.7]} tam={[1, 1, 0.45]} c={SENAL} />
    </>
  );
}

function Almacen() {
  return (
    <>
      <Caja en={[7.6, 1, 0]} tam={[4, 3, 1.9]} c={ARENA} />
      {[7.95, 9.2, 10.45].map((a) => (
        <g key={a}>
          <polygon points={enFachada(4, a, 0, 0.85, 1.1)} fill="#d25a3b" />
          <polygon points={enFachada(4, a, 0.35, 0.85, 0.07)} fill="#ff9b7d" />
          <polygon points={enFachada(4, a, 0.7, 0.85, 0.07)} fill="#ff9b7d" />
        </g>
      ))}
      <polygon points={enFachada(4, 7.6, 1.45, 4, 0.22)} fill="#0e4d58" />
      <Caja en={[11.75, 1.4, 0]} tam={[0.6, 0.6, 0.55]} c={SENAL} />
      <Caja en={[11.75, 2.2, 0]} tam={[0.6, 0.6, 0.55]} c={CORAL} />
      <Caja en={[11.75, 2.2, 0.55]} tam={[0.6, 0.6, 0.5]} c={BLANCO} />
    </>
  );
}

function Fabrica() {
  return (
    <>
      <Caja en={[1.1, 7.8, 0]} tam={[0.6, 0.6, 4.1]} c={CORAL} />
      {[0, 1, 2].map((i) => {
        const [cx, cy] = punto(1.4, 8.1, 4.3);
        return <circle key={i} className={`humo h${i}`} cx={cx} cy={cy} r="11" fill="#d8efec" />;
      })}
      <Caja en={[1, 8.5, 0]} tam={[3.6, 3, 1.5]} c={BLANCO} />
      {[8.5, 9.5, 10.5].map((y) => (
        <g key={y}>
          <polygon points={puntos([1, y, 1.5], [4.6, y, 1.5], [4.6, y, 2.4], [1, y, 2.4])} fill="#7dbdc0" />
          <polygon points={puntos([1, y, 2.4], [4.6, y, 2.4], [4.6, y + 1, 1.5], [1, y + 1, 1.5])} fill="#ff9b7d" />
          <polygon points={puntos([4.6, y, 1.5], [4.6, y, 2.4], [4.6, y + 1, 1.5])} fill="#d25a3b" />
        </g>
      ))}
      <polygon points={enFachada(11.5, 1.35, 0, 0.9, 1)} fill="#187a8a" />
      <polygon points={enFachada(11.5, 2.65, 0.45, 1.6, 0.55)} fill="#187a8a" />
      <polygon className="ventana v1" points={enLateral(4.6, 8.9, 0.45, 0.8, 0.55)} fill="#0e5a66" />
      <polygon className="ventana v3" points={enLateral(4.6, 10.2, 0.45, 0.8, 0.55)} fill="#0e5a66" />
    </>
  );
}

function Tienda() {
  const tiras = [0, 1, 2, 3, 4, 5];
  return (
    <>
      <Caja en={[7.4, 9.3, 0]} tam={[2.2, 2.2, 1.6]} c={ARENA} />
      <polygon points={enFachada(11.5, 7.55, 0, 0.55, 0.95)} fill="#0e4d58" />
      <polygon points={enFachada(11.5, 8.25, 0.25, 1.15, 0.7)} fill="#6fe3c4" />
      <polygon points={enLateral(9.6, 9.6, 0.25, 1.5, 0.7)} fill="#3cae91" />
      {tiras.map((i) => {
        const a = 7.4 + (i * 2.2) / 6;
        const b = a + 2.2 / 6;
        return (
          <polygon
            key={i}
            points={puntos([a, 11.5, 1.45], [b, 11.5, 1.45], [b, 12, 1], [a, 12, 1])}
            fill={i % 2 ? '#ffffff' : '#ff7f5c'}
          />
        );
      })}
      <Caja en={[7.7, 9.6, 1.6]} tam={[0.6, 0.6, 0.35]} c={BLANCO} />
    </>
  );
}

function Clinica() {
  return (
    <>
      <Caja en={[9.7, 7.2, 0]} tam={[2, 1.9, 2.3]} c={BLANCO} />
      <polygon points={enFachada(9.1, 10.45, 0, 0.55, 0.9)} fill="#187a8a" />
      <polygon points={enFachada(9.1, 10.5, 1.2, 0.4, 0.85)} fill="#1fa383" />
      <polygon points={enFachada(9.1, 10.28, 1.44, 0.84, 0.37)} fill="#1fa383" />
      {[0.4, 1.3].map((z) =>
        [7.45, 8.25].map((a) => (
          <polygon key={`${z}${a}`} className={`ventana v${z > 1 ? 2 : 4}`} points={enLateral(11.7, a, z, 0.55, 0.55)} fill="#0e5a66" />
        )),
      )}
      <Caja en={[10.1, 7.6, 2.3]} tam={[1.1, 1, 0.25]} c={SENAL} />
    </>
  );
}

/** El isotipo, en pie sobre su plaza. */
function Plaza() {
  const [x, y] = punto(6, 6, 0.55);
  return (
    <>
      <Caja en={[4.9, 4.9, 0]} tam={[2.2, 2.2, 0.25]} c={BLANCO} />
      <Caja en={[5.2, 5.2, 0.25]} tam={[1.6, 1.6, 0.25]} c={SENAL} />
      <g className="isotipo">
        <g transform={`translate(${x - 98} ${y - 176}) scale(0.84)`}>
          <polygon points="42,74.94 70,51.98 70,180 42,208" fill="#ffffff" />
          <polygon points="81,42.96 109,20 109,141 81,169" fill="#ffffff" />
          <polygon points="117.6,148 202,148 186.32,176 89.6,176" fill="#1fa383" />
          <polygon points="78.6,187 180.16,187 164.48,215 50.6,215" fill="#1fa383" />
        </g>
      </g>
    </>
  );
}

/** Recorrido por el suelo, desde Landu hasta la puerta de cada empresa. */
const RUTA: Record<ClaveEscenario, [number, number][]> = {
  oficinas: [[6, 6], [6, 4.4], [2, 4.4], [2, 3.3]],
  almacen: [[6, 6], [6, 4.8], [9.6, 4.8], [9.6, 4]],
  fabrica: [[6, 6], [5, 6], [5, 10], [4.6, 10]],
  tienda: [[6, 6], [6, 13], [9.3, 13], [9.3, 12.4]],
  clinica: [[6, 6], [7.4, 6], [7.4, 10.2], [11.6, 10.2]],
};
const trazo = (clave: ClaveEscenario) => `M${RUTA[clave].map(([x, y]) => punto(x, y, 0).join(' ')).join('L')}`;

const ALTURA: Record<ClaveEscenario, [number, number, number]> = {
  oficinas: [1.6, 1.6, 4.8],
  almacen: [9.6, 2.5, 2.7],
  fabrica: [2.8, 10, 3.2],
  tienda: [9.4, 11.3, 2.5],
  clinica: [11.6, 9, 3.3],
};
const posicion = (clave: ClaveEscenario) => {
  const [x, y] = punto(...ALTURA[clave]);
  return {
    left: `${(((x - VISTA.x) / VISTA.ancho) * 100).toFixed(2)}%`,
    top: `${(((y - VISTA.y) / VISTA.alto) * 100).toFixed(2)}%`,
  };
};

export function Escena() {
  const [activo, setActivo] = useState(0);
  const [resueltos, setResueltos] = useState<number[]>([]);
  // Arranca en pausa: así quien pide menos movimiento nunca lo ve moverse solo.
  const [enMarcha, setEnMarcha] = useState(false);
  const [visible, setVisible] = useState(true);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEnMarcha(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    const io = new IntersectionObserver(([e]) => setVisible(e!.isIntersecting));
    io.observe(raiz.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const resolver = setTimeout(() => setResueltos((r) => [...new Set([...r, activo])]), LANDU_MS);
    const pasar = enMarcha
      ? setTimeout(() => {
          const sig = (activo + 1) % ESCENARIOS.length;
          if (sig === 0) setResueltos([]);
          setActivo(sig);
        }, TURNO_MS)
      : undefined;
    return () => {
      clearTimeout(resolver);
      clearTimeout(pasar);
    };
  }, [activo, enMarcha, visible]);

  const actual = ESCENARIOS[activo]!;
  const resuelto = resueltos.includes(activo);
  const clase = (clave: ClaveEscenario) => `edificio${actual.clave === clave ? ' activo' : ''}`;

  return (
    <div className={`escena${enMarcha && visible ? '' : ' quieta'}`} ref={raiz}>
      <div className="maqueta">
        <svg viewBox={`${VISTA.x} ${VISTA.y} ${VISTA.ancho} ${VISTA.alto}`} aria-hidden="true">
          <Caja en={[-0.4, -0.4, -0.7]} tam={[14, 14, 0.7]} c={['#1c6f7a', '#0a3a43', '#072d35']} />
          <polygon points={enPlano(-0.4, 5.3, 14, 1.4)} fill="#0b424d" />
          <polygon points={enPlano(5.3, -0.4, 1.4, 14)} fill="#0b424d" />
          <path d={`M${punto(-0.4, 6, 0)}L${punto(13.6, 6, 0)}M${punto(6, -0.4, 0)}L${punto(6, 13.6, 0)}`} className="calzada" />
          {ESCENARIOS.map(({ clave }) => (
            <path key={clave} d={trazo(clave)} pathLength={1} className={`conexion${actual.clave === clave ? ' activa' : ''}`} />
          ))}
          <Arbol x={4.6} y={0.6} />
          <Arbol x={0.5} y={4.5} />
          <g className={clase('oficinas')}><Oficinas /></g>
          <Furgoneta clase="por-x atras" eje="x" c={CORAL} />
          <Furgoneta clase="por-y atras" eje="y" c={BLANCO} />
          <Arbol x={7.4} y={0.4} />
          <g className={clase('almacen')}><Almacen /></g>
          <Arbol x={0.4} y={7.4} />
          <g className={clase('fabrica')}><Fabrica /></g>
          <Plaza />
          <Furgoneta clase="por-x delante" eje="x" c={SENAL} />
          <Furgoneta clase="por-y delante" eje="y" c={ARENA} />
          <g transform={`translate(${ADELANTE})`}>
          <g className={clase('clinica')}><Clinica /></g>
          <g className={clase('tienda')}><Tienda /></g>
          <Arbol x={12} y={10} />
          <Arbol x={10.6} y={11.6} />
          </g>
        </svg>
        {ESCENARIOS.map((e, i) => (
          <button
            key={e.clave}
            type="button"
            className={`chincheta${i === activo ? ' activa' : ''}${resueltos.includes(i) ? ' resuelta' : ''}`}
            style={posicion(e.clave)}
            aria-label={`Ver un reto de ${e.nombre.toLowerCase()}`}
            aria-pressed={i === activo}
            onClick={() => {
              setEnMarcha(false);
              setResueltos((r) => r.filter((x) => x !== i));
              setActivo(i);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {resueltos.includes(i) ? <path d="M6 12.5l4 4 8-9" /> : <path d="M12 5.5v8M12 18v.2" />}
            </svg>
          </button>
        ))}
      </div>
      <div className="rotulo">
        <p key={actual.clave} className="rotulo-texto">
          <b>{actual.nombre}, por ejemplo</b>
          <span>{actual.reto}</span>
          <span className={resuelto ? 'solucion lista' : 'solucion'}>{actual.solucion}</span>
        </p>
        <button type="button" className="pausa" onClick={() => setEnMarcha((m) => !m)}>
          {enMarcha ? 'Pausar' : 'Animar'}
        </button>
      </div>
    </div>
  );
}
