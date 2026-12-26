import { DatosEstructurados } from '@/components/DatosEstructurados';
import { ListaLicitaciones } from '@/components/Licitaciones';
import { Marco } from '@/components/Marco';
import { estaAbierta, LICITACIONES, REVISADAS, rutaFicha } from '@/lib/licitaciones';
import { fechaLarga } from '@/lib/formato';
import { RUTAS } from '@/lib/rutas';
import { publica } from '@/lib/seo';

export const metadata = publica({
  ruta: '/licitaciones',
  titulo: 'Licitaciones de software, datos e IA en España · Landu',
  descripcion:
    'Contratos públicos de tecnología abiertos en España, elegidos a mano y explicados: qué piden, importe, plazo, qué puntúa y para qué proveedor encajan.',
});
/** Se regenera cada 10 minutos para retirar las que vencen. */
export const revalidate = 600;

const PREGUNTAS: [string, string][] = [
  [
    '¿Dónde se presenta la oferta?',
    'Siempre en la plataforma oficial del organismo, nunca en Landu. Cada ficha enlaza al anuncio. Para enviarla suele hacer falta un certificado digital de la empresa.',
  ],
  [
    '¿Cuánto cuesta consultarlas?',
    'Nada, y no hay que registrarse. Los anuncios son públicos; Landu los elige, los resume y explica para quién encajan.',
  ],
  [
    '¿Qué mirar antes de preparar una oferta?',
    'Tres cosas, por este orden: si cumples la experiencia y la facturación que piden, cuánto pesa el precio en la puntuación y si llegas al plazo. Si falla la primera, puedes presentarte con otra empresa.',
  ],
];

export default function Page() {
  const ahora = new Date();
  const cerradas = LICITACIONES.filter((l) => !estaAbierta(l, ahora));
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
              Contratos de organismos públicos que buscan software, datos o inteligencia artificial. Los elegimos a mano
              y te contamos qué piden y para quién encajan, para que decidas en dos minutos si te interesa.
            </p>
          </div>
        </header>
        <div className="ancho">
          <section aria-label="Abiertas">
            <ListaLicitaciones ahora={ahora.toISOString()} />
            <p className="fuentes">
              Revisadas el {fechaLarga(REVISADAS)}. Los plazos y requisitos pueden cambiar y manda siempre el anuncio
              oficial. Origen de los datos: Ministerio de Hacienda, Plataforma de Contratación del Sector Público.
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
