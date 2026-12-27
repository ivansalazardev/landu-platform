import type { InicioZona } from '@landu/contracts';
import { accionesIdea, pistasIdea, type AccionIdea, type Idea, type Pista, type TextoIdea } from '@landu/core';
import { useCallback, useEffect, useId, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos, fecha, fechaHora, faltaEnIdea, PASO_IDEA, situacionIdea } from '@/lib/zona-textos';
import { CamposIdea } from './CamposIdea';
import { ContarReto } from './ContarReto';
import { Ir } from './contexto';
import { Marca, Vacio } from './Piezas';

const FALLO = 'No se ha podido guardar. Prueba otra vez en un momento.';
const VACIA: TextoIdea = { titulo: '', descripcion: '', alcance: '' };
type Decidir = (i: Idea, a: AccionIdea) => Promise<boolean>;

/** Lo que propone cualquiera de la empresa. Un responsable decide; quien propone sigue lo suyo. */
export function Ideas({
  api,
  datos,
  id,
  semilla,
  recarga,
  ir,
  alCambiar,
  contar,
  pedir,
}: {
  api: ZonaApi;
  datos: InicioZona;
  id: string | undefined;
  /** Lo que ya ha escrito antes de llegar al formulario. */
  semilla: string;
  recarga: number;
  ir: (ruta: string) => void;
  alCambiar: () => void;
  contar: (texto: string) => void;
  /** Encarga algo al asistente. `null` si no está encendido. */
  pedir: ((texto: string) => void) | null;
}) {
  const { yo } = datos;
  const manda = yo.papel === 'responsable';
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [fallo, setFallo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const cargar = useCallback(async () => {
    try {
      const lista = await api.ideas();
      // Las muy antiguas no vienen en la lista, pero un enlace a ellas tiene que abrirse.
      const suelta =
        id && id.includes('-') && !lista.some((i) => i.id === id) ? await api.idea(id).catch(() => null) : null;
      setIdeas(suelta ? [...lista, suelta] : lista);
    } catch {
      setFallo('No hemos podido leer las ideas. Vuelve a cargar la página en un momento.');
    }
  }, [api, id]);
  useEffect(() => void cargar(), [cargar, recarga]);

  const decidir: Decidir = async (i, accion) => {
    const falta = accion.tipo === 'mejorar' ? faltaEnIdea(accion) : '';
    if (falta) {
      setFallo(falta);
      return false;
    }
    setOcupado(true);
    setFallo('');
    try {
      const nueva = await api.actuarIdea(i.id, i.version, accion);
      setIdeas((l) => l?.map((x) => (x.id === nueva.id ? nueva : x)) ?? null);
      alCambiar();
      return true;
    } catch (e) {
      setFallo((e instanceof ErrorZona && e.message) || FALLO);
      if (e instanceof ErrorZona && e.estado === 409) void cargar();
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const aviso = fallo ? (
    <p className="aviso mal" role="alert">
      {fallo}
    </p>
  ) : null;

  if (id === 'nueva')
    return (
      <Nueva
        api={api}
        manda={manda}
        semilla={semilla}
        alGuardar={() => {
          alCambiar();
          ir('ideas');
        }}
      />
    );
  if (!ideas) return aviso ?? <p role="status">Abriendo las ideas…</p>;
  if (id) {
    const i = ideas.find((x) => x.id === id);
    if (!i)
      return (
        <>
          <h1>Esta idea no existe</h1>
          <p>
            <Ir a="ideas">Ver todas las ideas</Ir>
          </p>
        </>
      );
    return (
      <Detalle key={`${i.id}${i.version}`} i={i} datos={datos} decidir={decidir} ocupado={ocupado} pedir={pedir}>
        {aviso}
      </Detalle>
    );
  }
  const en = (...e: Idea['estado'][]) => ideas.filter((i) => e.includes(i.estado));
  const grupos: [titulo: string, ideas: Idea[]][] = manda
    ? [
        ['Las resolvéis vosotros', en('interna')],
        ['Aprobadas', en('enviada')],
        ['Terminadas', en('resuelta', 'descartada', 'retirada')],
      ]
    : [
        ['En marcha', en('interna', 'enviada')],
        ['Terminadas', en('resuelta', 'descartada', 'retirada')],
      ];
  const porDecidir = en('recibida');
  return (
    <>
      <h1>{manda ? 'Ideas' : 'Tus ideas'}</h1>
      <p className="entradilla">
        {manda
          ? 'Cualquiera de tu empresa puede proponer un reto. Aquí decides cuáles se publican, cuáles resolvéis vosotros y cuáles no siguen.'
          : `Cuenta qué te hace perder el tiempo en ${yo.empresa}. Un responsable la revisa y te avisamos de lo que decida.`}
      </p>
      <ContarReto equipo={!manda} asistente={datos.asistente} contar={contar} />
      <p className="accesos-ideas">
        {manda ? <Ir a="ideas/equipo">Invitar a tu equipo</Ir> : null}
        {datos.conexion ? <Ir a="ideas/conectar">Proponer desde Claude o ChatGPT</Ir> : null}
        <Ir a="ideas/nueva">Escribirla a mano</Ir>
      </p>
      {aviso}
      <section aria-label={manda ? 'Por decidir' : 'Pendientes de revisar'}>
        <h2>
          {manda ? 'Por decidir' : 'Pendientes de revisar'}
          {porDecidir.length ? ` (${porDecidir.length})` : ''}
        </h2>
        {porDecidir.length ? (
          <ul className="ideas">
            {porDecidir.map((i) => (
              <Tarjeta key={i.id} i={i} manda={manda} decidir={decidir} ocupado={ocupado} />
            ))}
          </ul>
        ) : (
          <Vacio>
            {manda
              ? 'No hay ninguna idea esperando. Cuanta más gente pueda proponer, más retos saldrán.'
              : 'No tienes ninguna idea pendiente. Con una frase basta para empezar.'}
          </Vacio>
        )}
      </section>
      {grupos.map(([titulo, lista]) =>
        lista.length ? (
          <section key={titulo} aria-label={titulo}>
            <h2>{titulo}</h2>
            <ul className="ideas">
              {lista.map((i) => (
                <Tarjeta key={i.id} i={i} manda={manda} decidir={decidir} ocupado={ocupado} />
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {manda || !yo.personaId ? null : <MiNombre api={api} nombre={yo.persona} alCambiar={alCambiar} />}
    </>
  );
}

/** Quien entra solo con su correo llega con el nombre que se deduce de él. */
function MiNombre({ api, nombre, alCambiar }: { api: ZonaApi; nombre: string; alCambiar: () => void }) {
  const [valor, setValor] = useState(nombre);
  const [mal, setMal] = useState(false);
  return (
    <form
      className="caso"
      onSubmit={async (e) => {
        e.preventDefault();
        setMal(false);
        try {
          await api.ajustar({ nombre: valor.trim() });
          alCambiar();
        } catch {
          setMal(true);
        }
      }}
    >
      <div className="campo">
        <label htmlFor="mi-nombre">Tu nombre, como lo verán los responsables</label>
        <input
          id="mi-nombre"
          required
          minLength={2}
          maxLength={120}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
      </div>
      <button type="submit" className="enlace" disabled={valor.trim() === nombre}>
        Guardar mi nombre
      </button>
      {mal ? (
        <p className="aviso mal" role="alert">
          {FALLO}
        </p>
      ) : null}
    </form>
  );
}

const DESDE = { zona: '', asistente: ', con el asistente', conexion: ', desde Claude o ChatGPT' } as const;
const quienYCuando = (i: Idea) => `${i.autor.nombre}, ${fecha(i.at)}${DESDE[i.origen]}`;

function Tarjeta({ i, manda, decidir, ocupado }: { i: Idea; manda: boolean; decidir: Decidir; ocupado: boolean }) {
  const [texto, tono] = situacionIdea(i);
  const nota = i.pasos.at(-1)?.nota;
  return (
    <li>
      <span className="fila">
        <Ir a={`ideas/${i.id}`} className="titulo">
          {i.titulo}
        </Ir>
        {i.estado === 'recibida' ? null : <Marca tono={tono}>{texto}</Marca>}
      </span>
      <p className="recorta">{i.estado === 'recibida' || !nota ? i.descripcion : nota}</p>
      <span className="fila">
        <span>{quienYCuando(i)}</span>
        {i.reto && manda ? <Ir a={`retos/${i.reto.id}`}>Ver el reto</Ir> : null}
      </span>
      {manda && i.estado === 'recibida' ? (
        <div className="botones">
          <Ir a={`ideas/${i.id}`} className="boton">
            Revisar
          </Ir>
          <ConNota
            abrir="Lo resolvemos nosotros"
            etiqueta="Quién se encarga o cómo (si quieres)"
            boton="Guardar"
            ocupado={ocupado}
            enviar={(nota) => decidir(i, { tipo: 'interna', nota })}
          />
        </div>
      ) : null}
      {manda && i.estado === 'interna' ? (
        <div className="botones">
          <ConNota
            abrir="Ya está resuelta"
            etiqueta="Cómo quedó (si quieres)"
            boton="Guardar"
            ocupado={ocupado}
            enviar={(nota) => decidir(i, { tipo: 'resolver', nota })}
          />
        </div>
      ) : null}
    </li>
  );
}

/** Un botón que, al pulsarlo, deja añadir unas palabras. Se puede guardar sin ellas si no hacen falta. */
function ConNota({
  abrir,
  etiqueta,
  boton,
  obligatoria = false,
  ocupado,
  enviar,
}: {
  abrir: string;
  etiqueta: string;
  boton: string;
  obligatoria?: boolean;
  ocupado: boolean;
  enviar: (nota: string) => Promise<boolean>;
}) {
  const campo = useId();
  const [abierto, setAbierto] = useState(false);
  const [nota, setNota] = useState('');
  if (!abierto)
    return (
      <button type="button" className="boton suave" onClick={() => setAbierto(true)}>
        {abrir}
      </button>
    );
  return (
    <form
      className="con-nota"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await enviar(nota.trim())) setAbierto(false);
      }}
    >
      <b>{abrir}</b>
      <div className="campo">
        <label htmlFor={campo}>{etiqueta}</label>
        <input
          id={campo}
          autoFocus
          required={obligatoria}
          maxLength={1000}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      </div>
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          {boton}
        </button>
        <button type="button" className="enlace" onClick={() => setAbierto(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

const PISTA: Record<Pista, string> = {
  nombre: 'el nombre de la empresa',
  correo: 'un correo',
  telefono: 'un teléfono',
  web: 'una web',
};

function Detalle({
  i,
  datos: { yo },
  decidir,
  ocupado,
  pedir,
  children,
}: {
  i: Idea;
  datos: InicioZona;
  decidir: Decidir;
  ocupado: boolean;
  pedir: ((texto: string) => void) | null;
  children: React.ReactNode;
}) {
  const puede = accionesIdea(i, { id: yo.personaId, papel: yo.papel });
  const guardado: TextoIdea = { titulo: i.titulo, descripcion: i.descripcion, alcance: i.alcance };
  const [t, setT] = useState(guardado);
  const cambiada = JSON.stringify(t) !== JSON.stringify(guardado);
  const pistas = puede.includes('aprobar') ? pistasIdea(t, yo.empresa) : [];
  const [texto, tono] = situacionIdea(i);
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
      {children}
      {puede.includes('mejorar') ? (
        <form
          className="caso"
          aria-label="La idea"
          onSubmit={(e) => {
            e.preventDefault();
            void decidir(i, { tipo: 'mejorar', ...t });
          }}
        >
          <CamposIdea id="idea" t={t} cambiar={setT} />
          {pistas.length ? (
            <p className="consejo">
              Lleva {new Intl.ListFormat('es').format(pistas.map((p) => PISTA[p]))}. Quítalo si la vas a publicar: los
              proveedores no deben saber qué empresa sois.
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
          {i.reto && yo.papel === 'responsable' ? (
            <p>
              <Ir a={`retos/${i.reto.id}`}>Ver el reto</Ir>
            </p>
          ) : null}
        </div>
      )}
      {puede.some((a) => a !== 'mejorar') ? (
        <section aria-label="Decidir">
          <h2>{puede.includes('retirar') && puede.length === 2 ? 'Si ya no hace falta' : 'Qué hacéis con ella'}</h2>
          {cambiada ? <p className="nota-pie">Guarda antes los cambios.</p> : null}
          <div className="decidir">
            {puede.includes('aprobar') ? (
              <div>
                <button
                  type="button"
                  className="boton"
                  disabled={ocupado || cambiada}
                  onClick={() => void decidir(i, { tipo: 'aprobar' })}
                >
                  Aprobar y enviar a Landu
                </button>
                <p>Landu prepara la ficha sin el nombre de tu empresa. La publicas tú cuando la hayas visto.</p>
              </div>
            ) : null}
            {puede.includes('interna') ? (
              <div>
                <ConNota
                  abrir="Lo resolvemos nosotros"
                  etiqueta="Quién se encarga o cómo (si quieres)"
                  boton="Guardar"
                  ocupado={ocupado || cambiada}
                  enviar={(nota) => decidir(i, { tipo: 'interna', nota })}
                />
                <p>No se publica. Queda registrada y podrás apuntar cómo acabó.</p>
              </div>
            ) : null}
            {puede.includes('resolver') ? (
              <div>
                <ConNota
                  abrir="Ya está resuelta"
                  etiqueta="Cómo quedó (si quieres)"
                  boton="Guardar"
                  ocupado={ocupado}
                  enviar={(nota) => decidir(i, { tipo: 'resolver', nota })}
                />
              </div>
            ) : null}
            {puede.includes('descartar') ? (
              <div>
                <ConNota
                  abrir="No sigue adelante"
                  etiqueta="Por qué (lo lee quien la propuso)"
                  boton="Descartar la idea"
                  obligatoria
                  ocupado={ocupado || cambiada}
                  enviar={(motivo) => decidir(i, { tipo: 'descartar', motivo })}
                />
              </div>
            ) : null}
            {puede.includes('reabrir') ? (
              <button
                type="button"
                className="boton suave"
                disabled={ocupado}
                onClick={() => void decidir(i, { tipo: 'reabrir' })}
              >
                Volver a decidir
              </button>
            ) : null}
            {puede.includes('retirar') ? (
              <button
                type="button"
                className="boton suave"
                disabled={ocupado}
                onClick={() => void decidir(i, { tipo: 'retirar' })}
              >
                Retirar mi idea
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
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

function Nueva({
  api,
  manda,
  semilla,
  alGuardar,
}: {
  api: ZonaApi;
  manda: boolean;
  semilla: string;
  alGuardar: () => void;
}) {
  const [t, setT] = useState<TextoIdea>({ ...VACIA, descripcion: semilla });
  // Uno por formulario: si la respuesta se pierde y se vuelve a enviar, no se duplica.
  const [envioId] = useState(() => crypto.randomUUID());
  const [estado, setEstado] = useState<'' | 'enviando' | (string & {})>('');
  const guardar = async (aprobar: boolean) => {
    const falta = faltaEnIdea(t);
    if (falta) return setEstado(falta);
    setEstado('enviando');
    try {
      await api.crearIdea({ ...t, envioId, origen: 'zona', aprobar });
      alGuardar();
    } catch (e) {
      setEstado((e instanceof ErrorZona && e.message) || FALLO);
    }
  };
  return (
    <>
      <p>
        <Ir a="ideas">Todas las ideas</Ir>
      </p>
      <h1>{manda ? 'Un reto nuevo' : 'Una idea nueva'}</h1>
      <p className="entradilla">
        No hace falta que sepas la solución. Evita nombres de personas, de clientes y de la empresa.
      </p>
      <form
        className="caso"
        onSubmit={(e) => {
          e.preventDefault();
          const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          void guardar(boton?.value === 'aprobar');
        }}
      >
        <CamposIdea id="nueva" t={t} cambiar={setT} />
        {estado && estado !== 'enviando' ? (
          <p className="aviso mal" role="alert">
            {estado}
          </p>
        ) : null}
        <div className="botones">
          <button type="submit" value={manda ? 'aprobar' : ''} className="boton" disabled={estado === 'enviando'}>
            {manda ? 'Enviar a Landu' : 'Proponer a mi empresa'}
          </button>
          {manda ? (
            <button type="submit" value="" className="boton suave" disabled={estado === 'enviando'}>
              Guardar en Ideas
            </button>
          ) : null}
        </div>
      </form>
    </>
  );
}

export const textoPorDecidir = (n: number) =>
  `${cuantos(n, 'idea', 'ideas')} de tu equipo ${n === 1 ? 'espera' : 'esperan'} una decisión`;
