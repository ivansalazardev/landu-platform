import type { InicioZona } from '@landu/contracts';
import type { AccionIdea, Idea, TextoIdea } from '@landu/core';
import { useCallback, useEffect, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos, faltaEnIdea, quienYCuando, situacionIdea } from '@/lib/zona-textos';
import { CamposIdea } from './CamposIdea';
import { ConNota } from './ConNota';
import { ContarReto } from './ContarReto';
import { Ir } from './contexto';
import { DetalleIdea } from './DetalleIdea';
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

  // Un archivo tarda en subir: su respuesta no puede deshacer lo que se ha cambiado mientras tanto.
  const poner = ({ archivos, mensajes, ...nueva }: Idea) =>
    setIdeas(
      (l) =>
        l?.map((x) => (x.id === nueva.id ? { ...(nueva.version < x.version ? x : nueva), archivos, mensajes } : x)) ??
        null,
    );
  const hacer = async (que: () => Promise<Idea>): Promise<boolean> => {
    setOcupado(true);
    setFallo('');
    try {
      poner(await que());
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
  const decidir: Decidir = async (i, accion) => {
    const falta = accion.tipo === 'mejorar' ? faltaEnIdea(accion) : '';
    if (falta) setFallo(falta);
    return !falta && hacer(() => api.actuarIdea(i.id, i.version, accion));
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
        alGuardar={(i) => {
          alCambiar();
          ir(`ideas/${i.id}`);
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
      <DetalleIdea
        key={i.id}
        i={i}
        api={api}
        datos={datos}
        decidir={(accion) => decidir(i, accion)}
        conversar={(texto) => hacer(() => api.conversar(i.id, texto))}
        poner={poner}
        ocupado={ocupado}
        pedir={pedir}
      >
        {aviso}
      </DetalleIdea>
    );
  }
  const en = (...e: Idea['estado'][]) => ideas.filter((i) => e.includes(i.estado));
  const grupos: [titulo: string, ideas: Idea[]][] = manda
    ? [
        ['Las resolvéis vosotros', en('interna')],
        ['Buscando fuera', en('enviada')],
        ['Terminadas', en('resuelta', 'descartada', 'retirada')],
      ]
    : [
        ['En marcha', en('aceptada', 'interna', 'enviada')],
        ['Terminadas', en('resuelta', 'descartada', 'retirada')],
      ];
  const porDecidir = en('recibida');
  const aceptadas = manda ? en('aceptada') : [];
  return (
    <>
      <h1>{manda ? 'Ideas' : 'Tus ideas'}</h1>
      <p className="entradilla">
        {manda
          ? 'Cualquiera de tu empresa puede proponer un reto. Se madura entre todos, lo aceptas y después eliges si lo resolvéis vosotros o buscáis a alguien de fuera.'
          : `Cuenta qué te hace perder el tiempo en ${yo.empresa}. Un responsable la revisa, puede preguntarte y te avisamos de lo que decida.`}
      </p>
      <ContarReto equipo={!manda} asistente={datos.asistente} contar={contar} />
      <p className="accesos-ideas">
        {manda ? <Ir a="ideas/equipo">Invitar a tu equipo</Ir> : null}
        {datos.conexion ? <Ir a="ideas/conectar">Proponer desde Claude o ChatGPT</Ir> : null}
        <Ir a="ideas/nueva">Escribirla a mano</Ir>
      </p>
      {aviso}
      {aceptadas.length ? (
        <section aria-label="Aceptadas">
          <h2>Aceptadas: falta elegir cómo se resuelven ({aceptadas.length})</h2>
          <ul className="ideas">
            {aceptadas.map((i) => (
              <Tarjeta key={i.id} i={i} manda={manda} decidir={decidir} ocupado={ocupado} />
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-label={manda ? 'Madurando' : 'Pendientes de revisar'}>
        <h2>
          {manda ? 'Madurando' : 'Pendientes de revisar'}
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

function Tarjeta({ i, manda, decidir, ocupado }: { i: Idea; manda: boolean; decidir: Decidir; ocupado: boolean }) {
  const [texto, tono] = situacionIdea(i);
  const nota = i.pasos.at(-1)?.nota;
  const viva = i.estado === 'recibida' || i.estado === 'aceptada';
  return (
    <li>
      <span className="fila">
        <Ir a={`ideas/${i.id}`} className="titulo">
          {i.titulo}
        </Ir>
        {i.estado === 'recibida' ? null : <Marca tono={tono}>{texto}</Marca>}
      </span>
      <p className="recorta">{viva || !nota ? i.descripcion : nota}</p>
      <span className="fila">
        <span>
          {quienYCuando(i)}
          {viva && i.mensajes.length ? `. ${cuantos(i.mensajes.length, 'mensaje', 'mensajes')}` : ''}
          {viva && i.archivos.length ? `. ${cuantos(i.archivos.length, 'archivo', 'archivos')}` : ''}
        </span>
        {i.reto && manda ? <Ir a={`retos/${i.reto.id}`}>Ver el reto</Ir> : null}
      </span>
      {manda && i.estado === 'recibida' ? (
        <div className="botones">
          <Ir a={`ideas/${i.id}`} className="boton">
            Revisar
          </Ir>
          <button
            type="button"
            className="boton suave"
            disabled={ocupado}
            onClick={() => void decidir(i, { tipo: 'aceptar' })}
          >
            Aceptar
          </button>
        </div>
      ) : null}
      {manda && i.estado === 'aceptada' ? (
        <div className="botones">
          <Ir a={`ideas/${i.id}`} className="boton">
            Elegir cómo se resuelve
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

function Nueva({
  api,
  manda,
  semilla,
  alGuardar,
}: {
  api: ZonaApi;
  manda: boolean;
  semilla: string;
  alGuardar: (i: Idea) => void;
}) {
  const [t, setT] = useState<TextoIdea>({ ...VACIA, descripcion: semilla });
  // Uno por formulario: si la respuesta se pierde y se vuelve a enviar, no se duplica.
  const [envioId] = useState(() => crypto.randomUUID());
  const [estado, setEstado] = useState<'' | 'enviando' | (string & {})>('');
  const guardar = async (aceptar: boolean) => {
    const falta = faltaEnIdea(t);
    if (falta) return setEstado(falta);
    setEstado('enviando');
    try {
      alGuardar(await api.crearIdea({ ...t, envioId, origen: 'zona', aceptar }));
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
        No hace falta que sepas la solución. Evita nombres de personas, de clientes y de la empresa. Después puedes
        añadir fotos, vídeos y documentos.
      </p>
      <form
        className="caso"
        onSubmit={(e) => {
          e.preventDefault();
          const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          void guardar(boton?.value === 'aceptar');
        }}
      >
        <CamposIdea id="nueva" t={t} cambiar={setT} />
        {estado && estado !== 'enviando' ? (
          <p className="aviso mal" role="alert">
            {estado}
          </p>
        ) : null}
        <div className="botones">
          <button type="submit" value={manda ? 'aceptar' : ''} className="boton" disabled={estado === 'enviando'}>
            {manda ? 'Guardar y elegir cómo se resuelve' : 'Proponer a mi empresa'}
          </button>
          {manda ? (
            <button type="submit" value="" className="boton suave" disabled={estado === 'enviando'}>
              Guardar para madurarla
            </button>
          ) : null}
        </div>
      </form>
    </>
  );
}

export const textoPorDecidir = (n: number) =>
  `${cuantos(n, 'idea', 'ideas')} de tu equipo ${n === 1 ? 'espera' : 'esperan'} una decisión`;
