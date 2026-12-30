import type { InicioZona } from '@landu/contracts';
import {
  accionesIdea,
  admiteMaterial,
  conRespuesta,
  pistasIdea,
  preguntasPendientes,
  type AccionIdea,
  type Idea,
  type Pista,
  type TextoIdea,
} from '@landu/core';
import { useState } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { condiciones, fecha, fechaHora, PASO_IDEA, quienYCuando, situacionIdea } from '@/lib/zona-textos';
import { ArchivosIdea } from './ArchivosIdea';
import { CamposIdea } from './CamposIdea';
import { ConNota } from './ConNota';
import { Ir } from './contexto';
import { EnviarTexto } from './EnviarTexto';
import { FormBusqueda } from './FormBusqueda';
import { Icono, Marca } from './Piezas';

const PISTA: Record<Pista, string> = {
  nombre: 'el nombre de la empresa',
  correo: 'un correo',
  telefono: 'un teléfono',
  web: 'una web',
};
type Decidir = (a: AccionIdea) => Promise<boolean>;

const FASES = ['Madurarla', 'Aceptarla', 'Resolverla'] as const;
/** En qué paso está. Las que no siguen adelante no están en ninguno. */
function faseDe(i: Idea): number | null {
  if (i.estado === 'descartada' || i.estado === 'retirada') return null;
  if (i.estado === 'recibida') return 0;
  return i.estado === 'resuelta' ? FASES.length : 2;
}
function Fases({ i }: { i: Idea }) {
  const fase = faseDe(i);
  if (fase === null) return null;
  return (
    <ol className="fases" aria-label="Por dónde va">
      {FASES.map((f, n) => (
        <li key={f} className={n < fase ? 'hecha' : ''} aria-current={n === fase ? 'step' : undefined}>
          {n < fase ? <Icono de="visto" /> : <span aria-hidden="true">{n + 1}</span>}
          {f}
          {n < fase ? <span className="solo-lector">: hecho</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function DetalleIdea({
  i,
  api,
  datos: { yo, archivos },
  decidir,
  conversar,
  poner,
  ocupado,
  pedir,
  children,
}: {
  i: Idea;
  api: ZonaApi;
  datos: InicioZona;
  decidir: Decidir;
  conversar: (texto: string) => Promise<boolean>;
  poner: (i: Idea) => void;
  ocupado: boolean;
  /** Encarga algo al asistente. `null` si no está encendido. */
  pedir: ((texto: string) => void) | null;
  children: React.ReactNode;
}) {
  const manda = yo.papel === 'responsable';
  const puede = accionesIdea(i, { id: yo.personaId, papel: yo.papel });
  const guardado: TextoIdea = { titulo: i.titulo, descripcion: i.descripcion, alcance: i.alcance };
  // Lo que se está escribiendo. Deja de valer cuando la idea cambia.
  const [borrador, setBorrador] = useState({ t: guardado, version: i.version });
  const t = borrador.version === i.version ? borrador.t : guardado;
  const cambiada = JSON.stringify(t) !== JSON.stringify(guardado);
  const pistas = manda && puede.includes('mejorar') ? pistasIdea(t, yo.empresa) : [];
  const [texto, tono] = situacionIdea(i);
  const suya = i.autor.id !== null && i.autor.id === yo.personaId;
  return (
    <>
      <p>
        <Ir a="ideas">Todas las ideas</Ir>
      </p>
      <h1>{i.titulo}</h1>
      <p className="fila">
        <Marca tono={tono}>{texto}</Marca>
        <span>{quienYCuando(i)}</span>
      </p>
      <Fases i={i} />
      {children}
      {puede.includes('buscar') ? (
        <Resolver i={i} api={api} decidir={decidir} ocupado={ocupado} sinGuardar={cambiada} />
      ) : null}
      {puede.includes('mejorar') ? (
        <form
          className="caso"
          aria-label="La idea"
          onSubmit={(e) => {
            e.preventDefault();
            void decidir({ tipo: 'mejorar', ...t });
          }}
        >
          <CamposIdea id="idea" t={t} cambiar={(nuevo) => setBorrador({ t: nuevo, version: i.version })} />
          {pistas.length ? (
            <p className="consejo">
              Lleva {new Intl.ListFormat('es').format(pistas.map((p) => PISTA[p]))}. Quítalo si vais a buscar a alguien
              de fuera: los proveedores no deben saber qué empresa sois.
            </p>
          ) : null}
          <div className="botones">
            <button type="submit" className="boton suave" disabled={ocupado || !cambiada}>
              Guardar los cambios
            </button>
            {pedir ? (
              <button
                type="button"
                className="boton suave"
                onClick={() => pedir('Mejora esta idea')}
                disabled={cambiada}
              >
                Mejorar con el asistente
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <div className="caso">
          <p className="con-saltos">{i.descripcion}</p>
          {i.alcance ? <p className="con-saltos">{i.alcance}</p> : null}
          {i.busqueda && manda ? (
            <dl className="condiciones">
              {condiciones(i.busqueda.criterios).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div>
                <dt>Propuestas hasta</dt>
                <dd>{fecha(i.busqueda.proponerAntes)}</dd>
              </div>
            </dl>
          ) : null}
          {i.reto && manda ? (
            <p>
              <Ir a={`retos/${i.reto.id}`}>Ver el reto</Ir>
            </p>
          ) : null}
        </div>
      )}
      {puede.includes('mejorar') && i.estado === 'recibida' ? (
        <Preguntas
          t={t}
          ocupado={ocupado}
          responder={(nuevo) => decidir({ tipo: 'mejorar', ...nuevo })}
          trasladar={suya || !i.autor.id ? null : { a: i.autor.nombre, enviar: conversar }}
          pedir={pedir && !cambiada ? () => pedir('Hazme preguntas para desarrollar esta idea') : null}
        />
      ) : null}
      {archivos ? <ArchivosIdea i={i} api={api} yo={{ persona: yo.persona, manda }} alCambiar={poner} /> : null}
      {admiteMaterial(i) || i.mensajes.length ? (
        <section aria-label="Conversación">
          <h2>Conversación</h2>
          {i.mensajes.length ? (
            <ol className="charla">
              {i.mensajes.map((m) => (
                <li key={m.id} className={m.autorId === yo.personaId && m.persona === yo.persona ? 'mio' : ''}>
                  <span>
                    {m.persona}. {fechaHora(m.at)}
                  </span>
                  <p>{m.texto}</p>
                </li>
              ))}
            </ol>
          ) : null}
          {admiteMaterial(i) ? (
            <EnviarTexto
              etiqueta={suya ? 'Escribe a los responsables de tu empresa' : `Pregunta lo que falte a ${i.autor.nombre}`}
              boton="Enviar"
              suave
              ocupado={ocupado}
              enviar={conversar}
            />
          ) : null}
        </section>
      ) : null}
      <Decidir i={i} puede={puede} decidir={decidir} ocupado={ocupado} sinGuardar={cambiada} />
      {i.pasos.length ? (
        <section aria-label="Qué ha pasado">
          <h2>Qué ha pasado</h2>
          <ol className="lista tabla">
            {i.pasos.map((p, n) => (
              <li key={n} className="fila">
                <span>
                  <b>{PASO_IDEA[p.que]}</b>
                  {p.nota ? <span>{p.nota}</span> : null}
                </span>
                <span>
                  {p.persona}, {fechaHora(p.at)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  );
}

/** De una en una. Lo que se contesta pasa al texto de la idea. */
function Preguntas({
  t,
  ocupado,
  responder,
  trasladar,
  pedir,
}: {
  t: TextoIdea;
  ocupado: boolean;
  responder: (t: TextoIdea) => Promise<boolean>;
  /** Quien revisa puede pasarle la pregunta a quien la propuso. */
  trasladar: { a: string; enviar: (texto: string) => Promise<boolean> } | null;
  pedir: (() => void) | null;
}) {
  const pendientes = preguntasPendientes(t);
  const [salta, setSalta] = useState(0);
  const pregunta = pendientes[salta % (pendientes.length || 1)];
  if (!pregunta) return null;
  return (
    <section aria-label="Preguntas para desarrollarla" className="preguntas">
      <h2>Para desarrollarla</h2>
      <EnviarTexto
        key={pregunta}
        etiqueta={pregunta}
        boton="Guardar la respuesta"
        maximo={600}
        ocupado={ocupado}
        enviar={(r) => responder(conRespuesta(t, pregunta, r))}
      />
      <div className="fila">
        {pendientes.length > 1 ? (
          <button type="button" className="enlace" onClick={() => setSalta(salta + 1)}>
            Otra pregunta
          </button>
        ) : null}
        {trasladar ? (
          <button
            type="button"
            className="enlace"
            disabled={ocupado}
            onClick={async () => {
              if (await trasladar.enviar(pregunta)) setSalta(salta + 1);
            }}
          >
            Preguntárselo a {trasladar.a}
          </button>
        ) : null}
        {pedir ? (
          <button type="button" className="enlace" onClick={pedir}>
            Que me pregunte el asistente
          </button>
        ) : null}
      </div>
    </section>
  );
}

/** Aceptada: con el equipo propio o con alguien de fuera. */
function Resolver({
  i,
  api,
  decidir,
  ocupado,
  sinGuardar,
}: {
  i: Idea;
  api: ZonaApi;
  decidir: Decidir;
  ocupado: boolean;
  sinGuardar: boolean;
}) {
  const [via, setVia] = useState<'dentro' | 'fuera' | 'persona' | null>(null);
  return (
    <section aria-label="Cómo se resuelve" className="resolver">
      <h2>¿Cómo lo vais a resolver?</h2>
      <div className="vias">
        {(
          [
            ['dentro', 'carpeta', 'Con nuestro equipo', 'No se publica. Queda registrado quién lo lleva y cómo acaba.'],
            [
              'fuera',
              'brujula',
              'Con alguien de fuera',
              'Una aplicación o un proyecto a medida. Eliges a quién le llega el reto.',
            ],
            [
              'persona',
              'persona',
              'Con una persona concreta',
              'Un freelance que haya resuelto algo parecido. Cada candidato hace antes una prueba corta.',
            ],
          ] as const
        ).map(([v, icono, titulo, detalle]) => (
          <button key={v} type="button" aria-pressed={via === v} onClick={() => setVia(v)}>
            <Icono de={icono} />
            <b>{titulo}</b>
            <span>{detalle}</span>
          </button>
        ))}
      </div>
      {via && sinGuardar ? <p className="nota-pie">Guarda antes los cambios de la idea.</p> : null}
      {via === 'dentro' ? (
        <Interna ocupado={ocupado || sinGuardar} enviar={(nota) => decidir({ tipo: 'interna', nota })} />
      ) : null}
      {via === 'fuera' || via === 'persona' ? (
        <FormBusqueda
          key={via}
          persona={via === 'persona'}
          api={api}
          previa={i.busqueda}
          ocupado={ocupado || sinGuardar}
          enviar={(busqueda) => decidir({ tipo: 'buscar', busqueda })}
        />
      ) : null}
    </section>
  );
}

function Interna({ ocupado, enviar }: { ocupado: boolean; enviar: (nota: string) => Promise<boolean> }) {
  const [nota, setNota] = useState('');
  return (
    <form
      className="caso"
      onSubmit={(e) => {
        e.preventDefault();
        void enviar(nota.trim());
      }}
    >
      <div className="campo">
        <label htmlFor="interna-nota">Quién se encarga o cómo (si quieres)</label>
        <input id="interna-nota" maxLength={1000} value={nota} onChange={(e) => setNota(e.target.value)} />
      </div>
      <button type="submit" className="boton" disabled={ocupado}>
        Lo resolvemos nosotros
      </button>
    </form>
  );
}

function Decidir({
  i,
  puede,
  decidir,
  ocupado,
  sinGuardar,
}: {
  i: Idea;
  puede: AccionIdea['tipo'][];
  decidir: Decidir;
  ocupado: boolean;
  sinGuardar: boolean;
}) {
  const botones = puede.filter((a) => !['mejorar', 'buscar', 'interna'].includes(a));
  if (!botones.length) return null;
  const titulo = botones.includes('aceptar')
    ? '¿Merece la pena?'
    : i.estado === 'interna'
      ? 'Cuando esté'
      : i.estado === 'recibida'
        ? 'Si ya no hace falta'
        : 'Si habéis cambiado de idea';
  return (
    <section aria-label="Decidir">
      <h2>{titulo}</h2>
      {sinGuardar ? <p className="nota-pie">Guarda antes los cambios.</p> : null}
      <div className="decidir">
        {puede.includes('aceptar') ? (
          <div>
            <button
              type="button"
              className="boton"
              disabled={ocupado || sinGuardar}
              onClick={() => void decidir({ tipo: 'aceptar' })}
            >
              Aceptar la idea
            </button>
            <p>
              Después eliges si la resolvéis vosotros, buscáis a alguien de fuera o a una persona concreta. Todavía no
              se publica nada.
            </p>
          </div>
        ) : null}
        {puede.includes('resolver') ? (
          <ConNota
            abrir="Ya está resuelta"
            etiqueta="Cómo quedó (si quieres)"
            boton="Guardar"
            ocupado={ocupado}
            enviar={(nota) => decidir({ tipo: 'resolver', nota })}
          />
        ) : null}
        {puede.includes('descartar') ? (
          <ConNota
            abrir="No sigue adelante"
            etiqueta="Por qué (lo lee quien la propuso)"
            boton="Descartar la idea"
            obligatoria
            ocupado={ocupado || sinGuardar}
            enviar={(motivo) => decidir({ tipo: 'descartar', motivo })}
          />
        ) : null}
        {puede.includes('reabrir') ? (
          <button
            type="button"
            className="boton suave"
            disabled={ocupado}
            onClick={() => void decidir({ tipo: 'reabrir' })}
          >
            {i.estado === 'aceptada' || i.estado === 'descartada' ? 'Volver a madurarla' : 'Volver a elegir cómo'}
          </button>
        ) : null}
        {puede.includes('retirar') ? (
          <button
            type="button"
            className="boton suave"
            disabled={ocupado}
            onClick={() => void decidir({ tipo: 'retirar' })}
          >
            Retirar mi idea
          </button>
        ) : null}
      </div>
    </section>
  );
}
