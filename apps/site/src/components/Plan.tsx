import type { ReactNode } from 'react';
import { calcularCosteAnual } from '@landu/core';
import { euros } from '@/lib/formato';
import { PROBLEMAS } from '@/lib/problemas';
import { RUTAS } from '@/lib/rutas';
import { coste, JORNADA, rutaSolucion, semanas, SOLUCIONES, type Solucion } from '@/lib/soluciones';
import { Demo } from './Demos';
import { PedirPlan } from './PedirPlan';

/** El plan de proyecto de un reto. Cuenta cómo se haría, nunca que Landu ya lo haya hecho. */
export function Plan({ solucion: s, infoDatos }: { solucion: Solucion; infoDatos: ReactNode }) {
  const { campos, calculo } = PROBLEMAS[s.tipo];
  const [desde, hasta] = coste(s);
  const sitio = SOLUCIONES.indexOf(s);
  const otras = [1, 2, 3].map((n) => SOLUCIONES[(sitio + n) % SOLUCIONES.length]!);
  return (
    <article>
      <div className="ancho bloque plan">
        <div>
          <nav aria-label="Dónde estás">
            <a href={RUTAS.soluciones}>Cómo se resuelve</a>
          </nav>
          <h1>{s.reto}</h1>
          <p className="entrada">{s.respuesta}</p>
          <dl className="claves">
            <div>
              <dt>Plazo</dt>
              <dd>Unas {semanas(s)} semanas</dd>
            </div>
            <div>
              <dt>Coste del proyecto</dt>
              <dd>
                De {euros(desde)} a {euros(hasta)}
              </dd>
            </div>
          </dl>
          <div className="plan-acciones">
            <a className="boton" href={RUTAS.calcular}>
              Contar mi reto
            </a>
            <a className="boton suave" href="#completo">
              Recibir el plan completo
            </a>
          </div>
          <p className="nota">
            Plazo y coste son estimaciones de Landu para empresas de 30 a 150 personas: de {s.jornadas[0]} a{' '}
            {s.jornadas[1]} jornadas de un equipo especializado, a entre {JORNADA[0]} y {JORNADA[1]} € cada una, sin IVA
            ni cuotas. El precio real lo da cada proveedor.
          </p>
        </div>
        <div className="solucion">
          <h2>{s.solucion}</h2>
          <Demo de={s.muestra} />
          <p className="nota">Pantalla orientativa, con datos inventados.</p>
        </div>
      </div>

      <div className="plan-detalle">
        <div className="ancho bloque">
          <section>
            <h2>Cómo saber si te pasa</h2>
            <ul>
              {s.senales.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Cuánto cuesta no resolverlo</h2>
            <p>
              Con estas cifras, <b>{euros(calcularCosteAnual(s.tipo, s.cifras)!)} al año</b>. Cámbialas por las tuyas en{' '}
              <a href={RUTAS.calcular}>la calculadora</a>.
            </p>
            <dl>
              {campos.map((c) => (
                <div key={c.clave}>
                  <dt>{c.etiqueta}</dt>
                  <dd>
                    {s.cifras[c.clave]} {c.unidad}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="nota">Cálculo: {calculo}.</p>
          </section>
          {s.fuente ? (
            <section className="fuente">
              <p>{s.fuente.texto}</p>
              <p className="nota">
                Fuente:{' '}
                <a href={s.fuente.enlace} target="_blank" rel="noreferrer">
                  {s.fuente.de}
                </a>
                . Comprobado el 2 de enero de 2027.
              </p>
            </section>
          ) : null}
        </div>
      </div>

      <section className="ancho bloque">
        <h2>El proyecto, por fases</h2>
        <ol className="plan-fases">
          {s.fases.map(([que, como, n]) => (
            <li key={que}>
              <span>{n === 1 ? '1 semana' : `${n} semanas`}</span>
              <h3>{que}</h3>
              <p>{como}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="ancho plan-listas">
        <section>
          <h2>Qué recibes</h2>
          <ul>
            {s.recibes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Quién hace falta</h2>
          <dl>
            {s.equipo.map(([perfil, aporta]) => (
              <div key={perfil}>
                <dt>{perfil}</dt>
                <dd>{aporta}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>Cómo sabrás que funciona</h2>
          <p>Son objetivos para pactar antes de firmar, no resultados garantizados.</p>
          <ul>
            {s.medir.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Qué preguntar al proveedor</h2>
          <ul>
            {s.preguntas.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="ancho bloque" id="completo">
        <div className="plan-correo">
          <div>
            <h2>Llévate el plan completo</h2>
            <p>En PDF, para trabajarlo con tu equipo o pedir precio con él. Además de lo que ves aquí, trae:</p>
            <ul>
              <li>Qué pone tu empresa y con qué entrega se cierra cada fase</li>
              <li>El coste repartido en pagos</li>
              <li>Qué puede salir mal y cómo evitarlo</li>
              <li>Cómo suena una buena respuesta del proveedor</li>
              <li>Qué dejar por escrito antes de firmar</li>
            </ul>
          </div>
          <PedirPlan plan={s.ruta} infoDatos={infoDatos} />
        </div>
      </section>

      <section className="ancho bloque plan-otros">
        <h2>Otros retos</h2>
        <ul className="planes">
          {otras.map((o) => (
            <li key={o.ruta}>
              <h3>
                <a href={rutaSolucion(o)}>{o.reto}</a>
              </h3>
              <p>{o.solucion}</p>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
