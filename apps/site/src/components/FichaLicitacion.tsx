import type { FichaLicitacion as Datos } from '@landu/contracts';
import { diaMadrid, type Licitacion } from '@landu/core';
import type { ReactNode } from 'react';
import { euros, fechaLarga } from '@/lib/formato';
import { plazo, punto, quedan, rutaFicha } from '@/lib/licitaciones';

const CERRADA = {
  abierta: 'Ya no admite ofertas',
  cerrada: 'Ya no admite ofertas',
  adjudicada: 'Ya no admite ofertas: está adjudicada',
  anulada: 'Ya no admite ofertas: está anulada',
};
const enAnuncio = 'Consúltalo en el anuncio oficial.';

/** Una licitación por dentro. La misma en la web pública y en la zona del proveedor: solo cambia adónde enlaza. */
export function FichaLicitacion({
  ficha: { licitacion: l, parecidas: otras },
  ahora,
  migas,
  acciones,
  Enlace,
}: {
  ficha: Datos;
  ahora: Date;
  migas: ReactNode;
  /** Lo que se puede hacer con ella además de abrir el anuncio. */
  acciones?: ReactNode;
  Enlace: (p: { a: string; children: ReactNode }) => ReactNode;
}) {
  // Lo guardado puede tener unos minutos: el plazo se mira en el momento.
  const abierta = l.situacion === 'abierta' && new Date(l.cierra) > ahora;
  return (
    <>
      {migas}
      <header>
        <h1 className={l.titulo.length > 90 ? 'largo' : undefined}>{l.titulo}</h1>
        <p className="entrada">
          {punto(l.organismo)} {l.zona}
        </p>
      </header>
      <aside aria-label="Datos principales">
        <p className={abierta ? 'estado' : 'estado cerrada'}>
          {abierta ? quedan(l.cierra, ahora.toISOString()) : CERRADA[l.situacion]}
        </p>
        <dl>
          <div>
            <dt>Importe sin IVA</dt>
            <dd>{l.importe === null ? 'Sin indicar' : euros(l.importe)}</dd>
          </div>
          {l.estimado !== null && l.estimado > (l.importe ?? 0) ? (
            <div>
              <dt>Con prórrogas y cambios</dt>
              <dd>{euros(l.estimado)}</dd>
            </div>
          ) : null}
          {l.cierra ? (
            <div>
              <dt>{abierta ? 'Ofertas hasta' : 'Plazo'}</dt>
              <dd>{plazo(l.cierra)}, hora peninsular</dd>
            </div>
          ) : null}
          {l.duracion ? (
            <div>
              <dt>Duración</dt>
              <dd>{l.duracion}</dd>
            </div>
          ) : null}
        </dl>
        <a className="boton" href={l.enlace} rel="noopener">
          {abierta ? 'Ver anuncio oficial y presentar oferta' : 'Ver qué ha pasado en el anuncio oficial'}
        </a>
        {acciones}
        <p className="fuentes">Contrato de un organismo público. No es un cliente de Landu.</p>
      </aside>
      <div className="cuerpo">
        {l.aportacion ? (
          <>
            <section>
              <h2>Qué piden</h2>
              <p>{l.aportacion.piden}</p>
            </section>
            <section>
              <h2>Para quién encaja</h2>
              <p>Puede encajar con {l.encaja}.</p>
              <h3>Qué lo complica</h3>
              <p>{l.aportacion.complica}</p>
            </section>
          </>
        ) : null}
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
              <dd>{fechaLarga(diaMadrid(l.actualizado))}</dd>
            </div>
          </dl>
          <p className="fuentes">
            Origen de los datos: Ministerio de Hacienda.{' '}
            {l.aportacion
              ? `El resumen y el encaje son de Landu, revisados el ${fechaLarga(l.aportacion.revisada)} sin leer los pliegos completos.`
              : 'Son los del anuncio, sin revisar por Landu.'}{' '}
            Manda siempre el anuncio oficial.
          </p>
        </section>
        {otras.length ? (
          <section>
            <h2>Otras parecidas, abiertas ahora</h2>
            <ul>
              {otras.map((o) => (
                <li key={o.ruta}>
                  <Enlace a={rutaFicha(o)}>{o.titulo}</Enlace>, {punto(o.organismo)}
                  {o.importe === null ? '' : ` ${euros(o.importe)}`}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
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
