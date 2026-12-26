import type { CSSProperties, ReactNode } from 'react';

const tras = (s: number) => ({ animationDelay: `${s}s` }) as CSSProperties;

/** Ventas de 14 semanas y previsión de las 6 siguientes, inventadas. */
const VENTAS = [42, 47, 44, 52, 58, 55, 63, 60, 68, 74, 70, 77, 82, 79];
const PREVISION = [79, 88, 97, 112, 121, 109, 98];
const px = (i: number) => 20 + i * 27;
const py = (v: number) => 210 - v * 1.45;
const linea = (vs: number[], desde: number) => vs.map((v, i) => `${i ? 'L' : 'M'}${px(i + desde)} ${py(v)}`).join('');

function Demanda() {
  const banda = `${linea(
    PREVISION.map((v, i) => v + i * 3),
    13,
  )}${PREVISION.map((v, i) => `L${px(19 - i)} ${py(PREVISION[6 - i]! - (6 - i) * 3)}`).join('')}Z`;
  return (
    <div className="demo demanda">
      <svg
        viewBox="0 0 560 236"
        role="img"
        aria-label="Gráfico: las ventas suben y la previsión avisa de que en la semana 18 se venderá más de lo que hay en almacén"
      >
        <path d={`M20 ${py(105)}H540`} className="tope" />
        <text x="20" y={py(105) - 8}>
          Lo que hay en almacén
        </text>
        <path d={banda} className="banda" />
        <path d={linea(VENTAS, 0)} pathLength={1} className="ventas" />
        <path d={linea(PREVISION, 13)} className="prevision" />
        <path d={`M${px(13)} 40V212`} className="hoy" />
        <text x={px(13) - 8} y="208" textAnchor="end">
          Hoy
        </text>
        <circle cx={px(17)} cy={py(121)} r="8" className="alerta" />
      </svg>
      <p className="resultado" style={tras(1.9)}>
        <b>En 4 semanas faltará producto.</b> Conviene pedir 160 unidades antes del viernes.
      </p>
    </div>
  );
}

function Gestiones() {
  const horas = ['9:00', '10:30', '12:00', '16:15', '17:00', '18:30'];
  return (
    <div className="demo gestiones">
      <div className="movil">
        <b>Cambiar mi cita</b>
        <span>Jueves, 14 de enero</span>
        <div>
          {horas.map((h) => (
            <i key={h} className={h === '16:15' ? 'elegida' : undefined}>
              {h}
            </i>
          ))}
        </div>
        <em>Confirmar</em>
      </div>
      <div className="agenda">
        <b>La agenda del equipo</b>
        <span>
          10:30 <u>Revisión, sala 2</u>
        </span>
        <span className="nueva" style={tras(1.7)}>
          16:15 <u>Cita cambiada por el cliente</u>
        </span>
        <span>
          18:30 <u>Primera visita, sala 1</u>
        </span>
        <p className="resultado" style={tras(2.3)}>
          <b>Hecho, sin llamadas.</b> El hueco anterior vuelve a estar libre.
        </p>
      </div>
    </div>
  );
}

function Asistente() {
  return (
    <div className="demo chat">
      <p className="cliente" style={tras(0.1)}>
        ¿Puedo devolver un pedido que ya he abierto?
      </p>
      <p className="asistente" style={tras(0.9)}>
        Sí, durante 14 días si está completo. ¿Preparo la recogida?
        <small>Sale de: Condiciones de venta, punto 6</small>
      </p>
      <p className="cliente" style={tras(1.9)}>
        ¿Y me hacéis un descuento por el retraso?
      </p>
      <p className="asistente persona" style={tras(2.7)}>
        Eso no puedo decidirlo yo. Te paso con Marta, que ya tiene tu caso.
        <small>No hay respuesta escrita: pasa a una persona</small>
      </p>
    </div>
  );
}

function Contratos() {
  const anchos = [92, 100, 84, 96];
  return (
    <div className="demo contratos">
      <div className="pagina">
        <b>Contrato de suministro</b>
        {anchos.map((a, i) => (
          <i key={i} style={{ width: `${a}%` }} />
        ))}
        <mark>Se renovará por tres años si no se avisa con 90 días.</mark>
        {anchos.map((a, i) => (
          <i key={i} style={{ width: `${a - 8}%` }} />
        ))}
        <span className="lector" />
      </div>
      <div>
        <p className="cuenta">
          <b>1.240</b> contratos leídos
        </p>
        <p className="cuenta">
          <b>17</b> con una renovación que os ata
        </p>
        <p className="resultado" style={tras(1.8)}>
          <b>Este vence el 30 de junio.</b> Hay que avisar antes del 1 de abril.
        </p>
      </div>
    </div>
  );
}

export interface Ejemplo {
  reto: string;
  equipo: [perfil: string, aporta: string][];
  demo: ReactNode;
}

/** Soluciones posibles, con datos inventados. No son clientes ni trabajos hechos; la página lo dice. */
export const EJEMPLOS: Ejemplo[] = [
  {
    reto: 'Nos quedamos sin producto y no lo vemos venir',
    equipo: [
      ['Ciencia de datos', 'Calcula la previsión'],
      ['Integración', 'Une ventas y almacén'],
      ['Compras', 'Decide cuánto pedir'],
    ],
    demo: <Demanda />,
  },
  {
    reto: 'Cada cambio de cita nos cuesta una llamada',
    equipo: [
      ['Diseño de producto', 'Lo hace fácil de usar'],
      ['Desarrollo de software', 'Construye la aplicación'],
      ['Atención al cliente', 'Marca las normas'],
    ],
    demo: <Gestiones />,
  },
  {
    reto: 'El equipo responde cien veces lo mismo',
    equipo: [
      ['Inteligencia artificial', 'Responde y cita la fuente'],
      ['Ciberseguridad', 'Protege los datos'],
      ['Atención al cliente', 'Resuelve lo delicado'],
    ],
    demo: <Asistente />,
  },
  {
    reto: 'Nadie sabe qué hemos firmado en mil contratos',
    equipo: [
      ['Inteligencia artificial', 'Lee y clasifica'],
      ['Desarrollo de software', 'Avisa a tiempo'],
      ['Derecho', 'Define qué es un riesgo'],
    ],
    demo: <Contratos />,
  },
];
