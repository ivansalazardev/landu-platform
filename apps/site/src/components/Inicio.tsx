import { calcularCosteAnual } from '@landu/core';
import { EJEMPLO } from '@/lib/ejemplo';
import { RUTAS } from '@/lib/rutas';
import { Constructor } from './Constructor';
import { Hoja } from './Hoja';

const DESPUES = [
  ['Eliges', 'Dos o tres opciones comparadas por lo mismo: coste a tres años, plazo y resultado comprometido.'],
  ['Firmas', 'Un acuerdo con entregas, fechas y qué ocurre si algo no se cumple.'],
  ['Se pone en marcha', 'Cada pago va ligado a una entrega que tú das por buena.'],
  ['Funciona, o se arregla', 'Si el servicio falla o se queda a medias, mediamos con el proveedor y, si no tiene arreglo, buscamos sustituto.'],
];

const DUDAS = [
  ['¿Es para empresas como la mía?', 'Sí, sea cual sea el sector. Lo que importa es que el reto se pueda resolver con tecnología. Si no es así, o no conocemos a nadie que encaje, os lo decimos.'],
  ['¿Qué me cuesta?', 'Nada. Ni la hoja ni las opciones. Landu cobra una comisión al proveedor cuando hay contrato y él cobra.'],
  ['¿Quién ve mis datos?', 'Solo Landu. Si quieres pedir ofertas, primero te enseñamos lo que verá cada proveedor y tú decides.'],
  ['¿Tengo que contratar algo?', 'No. La hoja es tuya y te sirve también para hablar con proveedores que ya conozcas.'],
  ['¿Cuántas empresas trabajan ya con Landu?', 'Estamos empezando y buscamos a las primeras. A cambio, os dedicamos mucho más tiempo del que podremos dedicar después.'],
];

export function Inicio() {
  return (
    <>
      <section className="portada">
        <div className="ancho">
          <div>
            <h1>¿Cuánto os cuesta no resolver ese reto?</h1>
            <p>
              Pon unos datos y llévate una hoja con su coste, qué tecnología suele encajar y qué preguntar a un
              proveedor. Si queréis resolverlo, os traemos dos o tres opciones comparables.
            </p>
            <div className="acciones">
              <a className="boton claro" href={RUTAS.calcular}>
                Calcular el coste
              </a>
              <a href={RUTAS.ejemplo}>Ver una hoja de ejemplo</a>
            </div>
          </div>
          <div className="mesa">
            <Hoja
              titulo="Hoja de ejemplo"
              problema={EJEMPLO.problema}
              descripcion={EJEMPLO.descripcion}
              valores={EJEMPLO.valores}
              coste={calcularCosteAnual(EJEMPLO.problema, EJEMPLO.cifras)}
              resumida
            />
          </div>
        </div>
      </section>

      <section className="ancho bloque" id="tu-reto">
        <h2>Vuestro reto, en una hoja</h2>
        <p className="entrada">
          Se va rellenando mientras escribes. Puedes quedarte ahí. Si la envías, una persona la revisa y te
          la devuelve en 3 días laborables, con las ayudas públicas que podrían encajar.
        </p>
        <Constructor />
      </section>

      <section className="despues">
        <div className="ancho bloque">
          <h2>Encontrar proveedor es la parte fácil</h2>
          <p className="entrada">
            Lo difícil llega después: plazos que se mueven, entregas a medias y soporte que no contesta.
            Landu sigue ahí durante toda la relación.
          </p>
          <ol>
            {DESPUES.map(([t, d]) => (
              <li key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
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
          <p>
            De momento hablamos con cada proveedor uno a uno y solo le llamamos cuando hay un reto que
            encaja, con tres candidatos como máximo. Sin cuota y sin preparar propuestas a ciegas.{' '}
            <a href={RUTAS.oportunidades}>Ver retos y licitaciones públicas</a>
          </p>
        </div>
      </section>
    </>
  );
}
