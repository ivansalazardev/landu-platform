import { diaMadrid } from '@landu/core';
import { DatosEstructurados } from '@/components/DatosEstructurados';
import { connection } from 'next/server';
import { BuscarLicitaciones } from '@/components/Licitaciones';
import { Marco } from '@/components/Marco';
import { atrasada, leerLista, rutaFicha } from '@/lib/licitaciones';
import { fechaLarga } from '@/lib/formato';
import { RUTAS } from '@/lib/rutas';
import { publica } from '@/lib/seo';

export const metadata = publica({
  ruta: '/licitaciones',
  titulo: 'Licitaciones de software, datos e IA en España · Landu',
  descripcion:
    'Contratos públicos de tecnología abiertos en toda España, en un solo sitio y al día. Busca por zona, importe y plazo, y lee qué piden y para quién encajan.',
});
const PREGUNTAS: [string, string][] = [
  [
    '¿Dónde se presenta la oferta?',
    'Siempre en la plataforma oficial del organismo, nunca en Landu. Cada ficha enlaza al anuncio. Para enviarla suele hacer falta un certificado digital de la empresa.',
  ],
  [
    '¿Cuánto cuesta consultarlas?',
    'Nada, y no hay que registrarse. Los anuncios son públicos; Landu los reúne y explica algunos con detalle.',
  ],
  [
    '¿Qué mirar antes de preparar una oferta?',
    'Tres cosas, por este orden: si cumples la experiencia y la facturación que piden, cuánto pesa el precio en la puntuación y si llegas al plazo. Si falla la primera, puedes presentarte con otra empresa.',
  ],
];

export default async function Page() {
  await connection();
  const ahora = new Date();
  const { abiertas, cerradas, comprobada } = await leerLista(ahora);
  return (
    <Marco>
      <DatosEstructurados
        datos={{ '@type': 'CollectionPage', name: 'Licitaciones de tecnología abiertas en España' }}
      />
      <div className="oportunidades">
        <header>
          <div className="ancho">
            <h1>Licitaciones de tecnología abiertas en España</h1>
            <p className="entrada">
              {comprobada
                ? `Ahora hay ${abiertas.length} contratos públicos de software, datos o inteligencia artificial que admiten ofertas. Los reunimos cada día para que no tengas que mirar plataforma por plataforma.`
                : `Una selección de ${abiertas.length} contratos públicos de software, datos o inteligencia artificial, hecha a mano. No son todos los que hay abiertos en España.`}
            </p>
          </div>
        </header>
        <div className="ancho">
          <section aria-label="Abiertas">
            {comprobada && atrasada(comprobada, ahora) ? (
              <p className="consejo">
                No hemos podido leer la fuente oficial desde el {fechaLarga(diaMadrid(new Date(comprobada)))}. Puede
                faltar alguna reciente.
              </p>
            ) : null}
            <BuscarLicitaciones lista={abiertas} ahora={ahora.toISOString()} />
            <p className="fuentes">
              {comprobada ? `Comprobadas el ${fechaLarga(diaMadrid(new Date(comprobada)))}. ` : ''}
              Entran las que por su título o su código oficial son de tecnología; puede faltar alguna mal clasificada en
              origen. Los plazos y requisitos pueden cambiar y manda siempre el anuncio oficial. Origen de los datos:
              Ministerio de Hacienda, Plataforma de Contratación del Sector Público.
            </p>
          </section>
          {cerradas.length ? (
            <section aria-labelledby="cerradas">
              <h2 id="cerradas">Ya cerradas</h2>
              <ul>
                {cerradas.map((l) => (
                  <li key={l.ruta}>
                    <a href={rutaFicha(l)}>
                      {l.titulo}, {l.organismo}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section aria-labelledby="preguntas">
            <h2 id="preguntas">Antes de presentarte</h2>
            <dl className="preguntas">
              {PREGUNTAS.map(([q, r]) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{r}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="privados">
            <h2 id="privados">También hay empresas buscando proveedor</h2>
            <p className="entrada">
              Los retos de Landu son de empresas privadas y no son públicos: los ven los proveedores dados de alta, sin
              el nombre de la empresa.
            </p>
            <a className="boton" href={RUTAS.proveedores}>
              Cómo entrar como proveedor
            </a>
          </section>
        </div>
      </div>
    </Marco>
  );
}
