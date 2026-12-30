import type { RetoAbierto } from '@landu/contracts';
import { afinidad, presentada, primerAnoCent, totalCent } from '@landu/core';
import { useState, type ReactNode } from 'react';
import { cuantos, dinero, fecha, TOP } from '@/lib/zona-textos';
import { Titular } from './Ayuda';
import { CharlaReto } from './CharlaReto';
import type { HacerReto } from './contexto';
import { Marca, MarcaTop, Vacio } from './Piezas';
import { VerCandidato } from './VerCandidato';
import { VerPropuesta } from './VerPropuesta';

/** Las propuestas, una al lado de otra y con las mismas filas. */
export function Comparar({ z, hacer, ocupado }: { z: RetoAbierto; hacer: HacerReto; ocupado: boolean }) {
  const { reto: r } = z;
  const [elige, setElige] = useState<string | null>(null);
  const filas = r.candidaturas.flatMap((c) => {
    const p = presentada(c);
    return p ? [{ c, p, top: z.proveedoresTop.includes(c.id) }] : [];
  });
  // Quien pregunta antes de proponer, o se ha retirado: también hay que poder contestarle.
  const preguntas = r.candidaturas
    .filter((c) => !presentada(c))
    .map((c) => (
      <section key={c.id} aria-label={`Preguntas de ${c.proveedor.nombre}`} className="estrecha">
        <h2>{c.proveedor.nombre} pregunta</h2>
        <CharlaReto
          r={r}
          hilo={c.id}
          parte="cliente"
          etiqueta={`Respuesta para ${c.proveedor.nombre}`}
          enviar={(texto) => hacer({ tipo: 'mensaje', candidaturaId: c.id, texto })}
          ocupado={ocupado}
        />
      </section>
    ));
  if (!filas.length)
    return (
      <>
        <Vacio>
          {r.estado === 'abierto'
            ? 'Todavía no hay propuestas. Landu las revisa primero y te avisa cuando puedas verlas.'
            : 'Este reto se cerró sin propuestas.'}
        </Vacio>
        {preguntas}
      </>
    );
  const fechas = filas.map(({ p }) => p.entregas.at(-1)!.vence).sort();
  const costes = filas.map(({ p }) => primerAnoCent(p)).sort((a, b) => a - b);
  // Un empate no destaca a nadie.
  const pronto = fechas[0] === fechas[1] ? null : fechas[0];
  const barata = costes[0] === costes[1] ? null : costes[0];
  type Fila = (typeof filas)[number];
  const varias = filas.length > 1;
  const pedidas = r.persona?.habilidades ?? [];
  const deLaPersona: [string, (f: Fila) => ReactNode][] = [
    ['Experiencia', ({ p }) => cuantos(p.candidato?.anos ?? 0, 'año', 'años')],
    [
      'De lo que pedís, sabe hacer',
      ({ p }) => {
        const { habilidades } = afinidad(r, p.candidato);
        return `${habilidades.length} de ${pedidas.length}${habilidades.length ? `: ${habilidades.join(', ')}` : ''}`;
      },
    ],
    [
      'Casos parecidos',
      ({ p }) => {
        const { casos } = afinidad(r, p.candidato);
        return casos.length ? casos.map((c) => c.problema).join('. ') : 'Ninguno que se parezca en las palabras';
      },
    ],
  ];
  const datos: [string, (f: Fila) => ReactNode][] = [
    ...(r.persona ? deLaPersona : []),
    [
      'Coste del primer año',
      ({ p }) => (
        <>
          <b className="precio">{dinero(primerAnoCent(p))}</b>
          {varias && primerAnoCent(p) === barata ? <Marca tono="bien">El más bajo</Marca> : null}
        </>
      ),
    ],
    [
      'Cómo se paga',
      ({ p }) =>
        `${dinero(totalCent(p))} en ${cuantos(p.entregas.length, 'entrega', 'entregas')}${p.cuotaMesCent ? ` y ${dinero(p.cuotaMesCent)} al mes` : ', sin cuota'}`,
    ],
    [
      'Todo listo',
      ({ p }) => (
        <>
          {fecha(p.entregas.at(-1)!.vence)}
          {varias && p.entregas.at(-1)!.vence === pronto ? <Marca tono="bien">El primero</Marca> : null}
        </>
      ),
    ],
  ];
  return (
    <section aria-label="Propuestas">
      {r.estado === 'abierto' ? (
        <>
          <Titular
            nivel={2}
            ayuda={`Landu las ha revisado. Al elegir sabréis quién es cada uno.${
              filas.some((f) => f.top)
                ? ` ${TOP} es quien tiene mejores notas de otros clientes, entrega a tiempo y no deja incidencias sin resolver.`
                : ''
            }${r.persona ? ' La experiencia y los casos son lo que cuenta cada uno: nadie los ha comprobado.' : ''}`}
          >
            {cuantos(filas.length, 'propuesta', 'propuestas')}
          </Titular>
          <p className="entradilla">Precios sin IVA. Nada empieza hasta que los dos aceptéis el acuerdo.</p>
        </>
      ) : (
        <h2>{cuantos(filas.length, 'propuesta', 'propuestas')}</h2>
      )}
      <div className="comparar" style={{ '--n': filas.length } as React.CSSProperties}>
        {filas.map((f) => (
          <article key={f.c.id} className={r.elegidaId === f.c.id ? 'elegida' : ''} aria-label={f.c.proveedor.nombre}>
            <h3>
              {f.c.proveedor.nombre} {f.top ? <MarcaTop /> : null}
            </h3>
            <dl>
              {datos.map(([k, valor]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{valor(f)}</dd>
                </div>
              ))}
            </dl>
            {r.estado === 'abierto' ? (
              elige === f.c.id ? (
                <div className="salida">
                  <p>Verá el nombre de tu empresa y recibiréis el acuerdo para aceptarlo.</p>
                  <div className="botones">
                    <button
                      type="button"
                      className="boton"
                      disabled={ocupado}
                      onClick={() => void hacer({ tipo: 'elegir', candidaturaId: f.c.id, vuelta: f.p.vuelta })}
                    >
                      Sí, elegir
                    </button>
                    <button type="button" className="boton suave" onClick={() => setElige(null)}>
                      Volver
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="boton" onClick={() => setElige(f.c.id)}>
                  Elegir<span className="solo-lector"> a {f.c.proveedor.nombre}</span>
                </button>
              )
            ) : null}
          </article>
        ))}
      </div>
      {filas.map((f) => (
        <details key={f.c.id} className="caso">
          <summary>
            <b>
              {f.c.proveedor.nombre}: {r.persona ? 'su prueba, su propuesta' : 'propuesta completa'} y preguntas
            </b>
          </summary>
          {f.p.candidato ? <VerCandidato c={f.p.candidato} r={r} /> : null}
          <VerPropuesta p={f.p} />
          <CharlaReto
            r={r}
            hilo={f.c.id}
            parte="cliente"
            etiqueta={`Pregunta para ${f.c.proveedor.nombre}`}
            enviar={(texto) => hacer({ tipo: 'mensaje', candidaturaId: f.c.id, texto })}
            ocupado={ocupado}
          />
        </details>
      ))}
      {preguntas}
    </section>
  );
}
