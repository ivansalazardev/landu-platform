import { RUTAS } from '@/lib/rutas';
import { AlVer } from './AlVer';
import { Constructor } from './Constructor';
import { PASOS } from './Dibujos';
import { Escena } from './Escena';

const DUDAS = [
  [
    '¿Es para empresas como la mía?',
    'Sí, sea cual sea el sector. Lo que importa es que el reto se pueda resolver con tecnología. Si no es así, o no conocemos a nadie que encaje, os lo decimos.',
  ],
  [
    '¿Qué me cuesta?',
    'Nada. Ni la hoja ni las opciones. Landu cobra una comisión al proveedor cuando hay contrato y él cobra.',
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

export function Inicio() {
  return (
    <>
      <section className="portada">
        <div className="ancho">
          <div className="portada-texto">
            <h1>¿Qué reto tiene tu empresa sin resolver?</h1>
            <p>
              Calcula lo que os cuesta hoy, compara dos o tres proveedores tecnológicos y sigue con Landu cuando el
              proyecto ya está en marcha.
            </p>
            <div className="acciones">
              <a className="boton claro" href={RUTAS.calcular}>
                Calcular el coste
              </a>
              <a href={RUTAS.ejemplo}>Ver una hoja de ejemplo</a>
            </div>
          </div>
          <Escena />
        </div>
      </section>

      <section className="ancho bloque" id="tu-reto">
        <h2>Vuestro reto, en una hoja</h2>
        <p className="entrada">
          Se va rellenando mientras escribes. Puedes quedarte ahí. Si la envías, una persona la revisa y te la devuelve
          en 3 días laborables, con las ayudas públicas que podrían encajar.
        </p>
        <Constructor />
      </section>

      <section className="despues">
        <div className="ancho bloque">
          <h2>Encontrar proveedor es la parte fácil</h2>
          <p className="entrada">
            Lo difícil llega después: plazos que se mueven, entregas a medias y soporte que no contesta. Landu sigue ahí
            durante toda la relación.
          </p>
          <ol>
            {PASOS.map((p) => (
              <li key={p.titulo}>
                <AlVer className="dibujo">
                  <svg viewBox="0 0 400 300" style={{ background: p.fondo }} aria-hidden="true">
                    {p.dibujo}
                  </svg>
                </AlVer>
                <div>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ancho bloque dudas">
        <h2>Dudas razonables</h2>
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
          <h2>¿Tienes una solución tecnológica para empresas?</h2>
          <div>
            <p>
              De momento hablamos con cada proveedor uno a uno y solo le llamamos cuando hay un reto que encaja, con
              tres candidatos como máximo. Sin cuota y sin preparar propuestas a ciegas.
            </p>
            <a className="boton" href={RUTAS.oportunidades}>
              Ver retos y licitaciones públicas
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
