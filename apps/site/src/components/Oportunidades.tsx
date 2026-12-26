'use client';

import { useState } from 'react';
import { euros } from '@/lib/formato';
import { abiertas, parte, plazo, quedan, REVISADAS } from '@/lib/licitaciones';

const TODAS = 'Todas';
const revisadas = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(REVISADAS));

/** `ahora` llega del servidor para que el navegador pinte lo mismo que él. */
export function Oportunidades({ ahora }: { ahora: string }) {
  const [zona, setZona] = useState(TODAS);
  const lista = abiertas(new Date(ahora));
  const zonas = [...new Set(lista.map((l) => l.zona))].sort((a, b) => a.localeCompare(b, 'es'));
  const visibles = lista.filter((l) => zona === TODAS || l.zona === zona);

  return (
    <div className="oportunidades">
      <header>
        <div className="ancho">
          <h1>Oportunidades para proveedores</h1>
          <p className="entrada">
            Hay dos tipos y no funcionan igual. Los retos los traen a Landu empresas de cualquier sector. Las
            licitaciones son contratos de organismos públicos, ajenos a Landu.
          </p>
        </div>
      </header>
      <div className="ancho">
        <section aria-labelledby="retos">
          <h2 id="retos">Retos de Landu</h2>
          <p className="entrada">
            Ahora mismo no hay ninguno publicado. Cuando una empresa acepte pedir ofertas, su reto aparecerá aquí sin su
            nombre.
          </p>
        </section>

        <section aria-labelledby="licitaciones">
          <h2 id="licitaciones">Licitaciones públicas</h2>
          <p className="entrada">
            Una selección hecha a mano de contratos tecnológicos. La oferta se presenta en la plataforma oficial, no en
            Landu.
          </p>
          {lista.length === 0 ? (
            <p className="consejo">Las de la última selección ya han cerrado. Estamos preparando la siguiente.</p>
          ) : (
            <>
              <div className="campo filtro">
                <label htmlFor="zona">Zona</label>
                <select id="zona" value={zona} onChange={(e) => setZona(e.target.value)}>
                  <option>{TODAS}</option>
                  {zonas.map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </div>
              <p role="status" className="cuantas">
                {visibles.length === 1 ? '1 licitación abierta' : `${visibles.length} licitaciones abiertas`}
              </p>
              <ul className="licitaciones">
                {visibles.map((l) => (
                  <li key={l.enlace}>
                    <div>
                      <h3>
                        <a href={l.enlace}>{l.titulo}</a>
                      </h3>
                      <p className="organismo">
                        {l.organismo}. {l.zona}
                      </p>
                      <p>
                        {l.detalle} Podría encajar con {l.encaja}.
                      </p>
                    </div>
                    <dl>
                      <div className="queda">
                        <dt>{quedan(l.cierra, ahora)}</dt>
                        <dd aria-hidden="true">
                          <i style={{ width: `${parte(l.cierra, ahora)}%` }} />
                        </dd>
                      </div>
                      <div>
                        <dt>Importe sin IVA</dt>
                        <dd>{euros(l.importe)}</dd>
                      </div>
                      <div>
                        <dt>Duración</dt>
                        <dd>{l.duracion}</dd>
                      </div>
                      <div>
                        <dt>Ofertas hasta</dt>
                        <dd>{plazo(l.cierra)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="fuentes">
            Revisadas el {revisadas}, sin leer los pliegos: el encaje es orientativo. Los plazos y requisitos pueden
            cambiar y manda siempre el anuncio oficial. Fuentes: Plataforma de Contratación del Sector Público (origen
            de los datos: Ministerio de Hacienda), KontratazioA y TED.
          </p>
        </section>
      </div>
    </div>
  );
}
