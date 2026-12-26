import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DatosEstructurados } from '@/components/DatosEstructurados';
import { Marco } from '@/components/Marco';
import { euros, fechaLarga } from '@/lib/formato';
import {
  estaAbierta,
  LICITACIONES,
  paraBuscadores,
  parecidas,
  plazo,
  quedan,
  REVISADAS,
  rutaFicha,
  type Licitacion,
} from '@/lib/licitaciones';
import { RUTAS } from '@/lib/rutas';
import { publica, SITIO } from '@/lib/seo';

/** Se regenera cada 10 minutos para que diga cuándo ha vencido. */
export const revalidate = 600;
export const dynamicParams = false;
export const generateStaticParams = () => LICITACIONES.map((l) => ({ ficha: l.ruta }));

interface Props {
  params: Promise<{ ficha: string }>;
}
const buscar = async ({ params }: Props) => {
  const { ficha } = await params;
  return LICITACIONES.find((l) => l.ruta === ficha) ?? notFound();
};
export async function generateMetadata(props: Props): Promise<Metadata> {
  const l = await buscar(props);
  return publica({ ruta: rutaFicha(l), ...paraBuscadores(l) });
}

const enAnuncio = 'Consúltalo en el anuncio oficial.';

export default async function Page(props: Props) {
  const l = await buscar(props);
  const ahora = new Date();
  const abierta = estaAbierta(l, ahora);
  const otras = parecidas(l, ahora);
  const migas = [
    ['Licitaciones', RUTAS.licitaciones],
    [l.titulo, rutaFicha(l)],
  ];
  return (
    <Marco>
      <DatosEstructurados
        datos={{
          '@type': 'BreadcrumbList',
          itemListElement: migas.map(([name, ruta], i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: `${SITIO}${ruta}`,
          })),
        }}
      />
      <article className="ancho licitacion">
        <nav aria-label="Dónde estás">
          <a href={RUTAS.licitaciones}>Licitaciones</a>
        </nav>
        <header>
          <h1>{l.titulo}</h1>
          <p className="entrada">
            {l.organismo}. {l.zona}
          </p>
        </header>
        <aside aria-label="Datos principales">
          <p className={abierta ? 'estado' : 'estado cerrada'}>
            {abierta ? quedan(l.cierra, ahora.toISOString()) : 'Ya no admite ofertas'}
          </p>
          <dl>
            <div>
              <dt>Importe sin IVA</dt>
              <dd>{euros(l.importe)}</dd>
            </div>
            {l.estimado > l.importe ? (
              <div>
                <dt>Con prórrogas y cambios</dt>
                <dd>{euros(l.estimado)}</dd>
              </div>
            ) : null}
            <div>
              <dt>{abierta ? 'Ofertas hasta' : 'Cerró'}</dt>
              <dd>{plazo(l.cierra)}, hora peninsular</dd>
            </div>
            <div>
              <dt>Duración</dt>
              <dd>{l.duracion}</dd>
            </div>
          </dl>
          <a className="boton" href={l.enlace} rel="noopener">
            {abierta ? 'Ver anuncio oficial y presentar oferta' : 'Ver qué ha pasado en el anuncio oficial'}
          </a>
          <p className="fuentes">Contrato de un organismo público. No es un cliente de Landu.</p>
        </aside>
        <div className="cuerpo">
          <section>
            <h2>Qué piden</h2>
            <p>{l.piden}</p>
          </section>
          <section>
            <h2>Para quién encaja</h2>
            <p>Puede encajar con {l.encaja}.</p>
            <h3>Qué lo complica</h3>
            <p>{l.complica}</p>
          </section>
          <section>
            <h2>Qué puntúa</h2>
            {l.criterios.length ? <Criterios l={l} /> : <p>La fuente de datos no trae los criterios. {enAnuncio}</p>}
          </section>
          <section>
            <h2>Qué hay que acreditar</h2>
            {l.solvencia.length ? (
              <ul>
                {l.solvencia.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            ) : (
              <p>La fuente de datos no detalla la experiencia ni la facturación que piden. {enAnuncio}</p>
            )}
          </section>
          <section>
            <h2>Datos del anuncio</h2>
            <dl>
              <div>
                <dt>Nombre oficial</dt>
                <dd>{l.oficial}</dd>
              </div>
              <div>
                <dt>Expediente</dt>
                <dd>{l.expediente}</dd>
              </div>
              <div>
                <dt>Códigos CPV</dt>
                <dd>{l.cpv.join(', ')}</dd>
              </div>
              <div>
                <dt>Última actualización oficial</dt>
                <dd>{fechaLarga(l.actualizado)}</dd>
              </div>
            </dl>
            <p className="fuentes">
              Origen de los datos: Ministerio de Hacienda. El resumen y el encaje son de Landu, revisados el{' '}
              {fechaLarga(REVISADAS)} sin leer los pliegos completos. Manda siempre el anuncio oficial.
            </p>
          </section>
          {otras.length ? (
            <section>
              <h2>Otras parecidas, abiertas ahora</h2>
              <ul>
                {otras.map((o) => (
                  <li key={o.ruta}>
                    <a href={rutaFicha(o)}>{o.titulo}</a>, {o.organismo}. {euros(o.importe)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </article>
    </Marco>
  );
}

const Criterios = ({ l }: { l: Licitacion }) => (
  <ul className="puntos">
    {l.criterios.map(([nombre, peso]) => (
      <li key={nombre}>
        <span>{nombre}</span>
        <b>{peso} puntos</b>
        <i aria-hidden="true" style={{ width: `${peso}%` }} />
      </li>
    ))}
  </ul>
);
