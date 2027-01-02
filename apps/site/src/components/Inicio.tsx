import type { ReactNode } from 'react';
import { RUTAS } from '@/lib/rutas';
import { Constructor } from './Constructor';
import { Portada } from './Portada';
import { Relato } from './Relato';

const EXIGENCIAS = [
  ['Que ya haya resuelto algo parecido', 'Nos enseña el caso y hablamos con quien lo encargó.'],
  ['Que funcione con tus datos', 'Empieza con una prueba pequeña y un resultado que se puede medir.'],
  ['Que entienda tu negocio', 'Si el reto pide también a alguien de fuera de la tecnología, forma parte del equipo.'],
];

const DUDAS = [
  [
    '¿Qué es Landu?',
    'Landu es un intermediario entre empresas con un reto tecnológico y los proveedores que pueden resolverlo, en toda España. Ayuda a definir el reto y lo que cuesta, presenta dos o tres opciones comparables y media entre las dos partes durante el proyecto.',
  ],
  [
    '¿Es para empresas como la mía?',
    'Sí, sea cual sea el sector. Lo que importa es que el reto se pueda resolver con tecnología. Si no es así, o no conocemos a nadie que encaje, os lo decimos.',
  ],
  [
    '¿Qué me cuesta?',
    'Landu, nada: ni la hoja ni las opciones. Si contratas, el proveedor te factura su trabajo y se lo pagas directamente a él. Landu le cobra una comisión al proveedor cuando hay contrato y él cobra.',
  ],
  [
    '¿Quién ve mis datos?',
    'Solo Landu. Si quieres pedir ofertas, primero te enseñamos lo que verá cada proveedor y tú decides.',
  ],
  ['¿Tengo que contratar algo?', 'No. La hoja es tuya y te sirve también para hablar con proveedores que ya conozcas.'],
  [
    '¿Cuántas empresas trabajan ya con Landu?',
    'Estamos empezando y buscamos a las primeras. A cambio, os dedicamos mucho más tiempo del que podremos dedicar después.',
  ],
];

export function Inicio({ infoDatos }: { infoDatos?: ReactNode }) {
  return (
    <>
      <Portada />

      <section className="exigencia">
        <div className="ancho">
          <h2>Qué le exigimos a cada especialista</h2>
          <ul>
            {EXIGENCIAS.map(([t, d]) => (
              <li key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ancho bloque" id="tu-reto">
        <h2>Empieza por ponerle cifra</h2>
        <p className="entrada">
          Tu hoja se va rellenando mientras escribes. Puedes quedarte ahí. Si la envías, una persona la revisa y te la
          devuelve en 3 días laborables, con las ayudas públicas que podrían encajar.
        </p>
        <p className="ver-planes">
          <a className="boton suave" href={RUTAS.soluciones}>
            Ver cómo se resuelven otros retos
          </a>
        </p>
        <Constructor infoDatos={infoDatos} />
      </section>

      <section className="despues">
        <div className="ancho bloque">
          <h2>Encontrar proveedor es la parte fácil</h2>
          <p className="entrada">
            Lo difícil llega después: plazos que se mueven, entregas a medias y soporte que no contesta. Landu sigue ahí
            durante toda la relación. Así sería con un proyecto inventado.
          </p>
          <Relato />
        </div>
      </section>

      <section className="ancho bloque dudas">
        <h2>Preguntas frecuentes sobre Landu</h2>
        <dl>
          {DUDAS.map(([q, r]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{r}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="proveedores">
        <div className="ancho">
          <h2>¿Tu equipo resuelve retos así?</h2>
          <div>
            <p>
              Los proveedores dados de alta ven los retos con todo lo que hace falta para preparar una solución, sin el
              nombre de la empresa. Landu revisa cada propuesta antes de presentarla.
            </p>
            <a className="boton" href={RUTAS.proveedores}>
              Pedir acceso como proveedor
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
