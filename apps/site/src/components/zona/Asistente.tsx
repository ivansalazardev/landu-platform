import { MAXIMO_PREGUNTA, type Borrador, type InicioZona, type Yo } from '@landu/contracts';
import { useEffect, useRef, useState } from 'react';
import { recortar, type Adjunto, type Encargo, type Turno } from '@/lib/asistente';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos } from '@/lib/zona-textos';
import { BorradorAsistente } from './BorradorAsistente';
import { BorradorReto } from './BorradorReto';
import { Icono } from './Piezas';
import { TextoAsistente } from './TextoAsistente';

/** Por dónde empezar, según la pantalla que tenga delante. */
function sugerencias({ parte, papel }: Yo, ruta: string): string[] {
  const [seccion, id] = ruta.split('/');
  if (papel === 'equipo') return ['Quiero proponer un reto', '¿Qué pasa con mis ideas?'];
  if (parte === 'cliente') {
    if (seccion === 'retos' && id) return ['Compárame las propuestas', 'Ayúdame a escribir una pregunta'];
    if (seccion === 'proyectos' && id) return ['¿Cómo va este proyecto?', 'Algo no funciona, ayúdame a contarlo'];
    if (seccion === 'ideas' && id?.includes('-')) return ['Mejora esta idea'];
    return ['¿Qué tengo pendiente?', 'Quiero contar un reto nuevo'];
  }
  if (seccion === 'retos' && id) return ['Resúmeme este reto', 'Ayúdame a preparar la propuesta'];
  if (seccion === 'proyectos' && id) return ['¿Qué me falta por entregar?', 'Escribe un mensaje para el cliente'];
  if (seccion === 'perfil') return ['¿Qué me falta para ser Top Landu?'];
  return ['¿Qué tengo pendiente?', '¿Qué retos me encajan?', 'Busca licitaciones para mí'];
}

/** Cambia si cambia la forma de lo guardado: una charla de antes no se entendería. */
const CLAVE = 'landu-asistente-2-';
/** De cada persona: dos compañeros pueden usar el mismo ordenador. */
const claveDe = (yo: Yo) => `${CLAVE}${yo.empresaId}-${yo.personaId ?? yo.persona}`;
/** Se guarda en la pestaña: se borra al cerrarla o al salir. */
function leer(yo: Yo): Turno[] {
  try {
    return JSON.parse(sessionStorage.getItem(claveDe(yo)) ?? '[]') as Turno[];
  } catch {
    return [];
  }
}
/** Al salir o al caducar la sesión. */
export function olvidarCharlas(): void {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(CLAVE)) sessionStorage.removeItem(k);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}

/** Siempre a mano en la zona. Contesta con lo que la persona puede ver y deja textos preparados; enviar, envía ella. */
export function Asistente({
  api,
  datos,
  ruta,
  oculto,
  mostrar,
  alCambiar,
  abrirIdea,
  usarPropuesta,
  encargo,
  alEncargar,
}: {
  api: ZonaApi;
  datos: InicioZona;
  ruta: string;
  oculto: boolean;
  mostrar: (si: boolean) => void;
  alCambiar: () => void;
  /** Lleva a una idea recién aceptada, para elegir cómo se resuelve. */
  abrirIdea: (id: string) => void;
  usarPropuesta: (b: Extract<Borrador, { tipo: 'propuesta' }>) => void;
  /** Algo que se le pide desde otra parte de la pantalla. */
  encargo: Encargo | null;
  alEncargar: () => void;
}) {
  const { yo } = datos;
  const abierto = !oculto;
  const [turnos, setTurnos] = useState<Turno[]>(() => leer(yo));
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const [fallo, setFallo] = useState('');
  /** Por el mensaje con el que llegaron. Solo en la memoria de la página: los archivos no se pueden guardar en la pestaña. */
  const [adjuntos, setAdjuntos] = useState<Record<string, Adjunto[]>>({});
  /** Los que no van con cada borrador, si en la misma conversación hay más de un reto. */
  const [fuera, setFuera] = useState<Record<string, File[]>>({});
  /** De una pregunta que falló: van con el siguiente intento. */
  const sueltos = useRef<Adjunto[] | undefined>(undefined);
  const campo = useRef<HTMLTextAreaElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const final = useRef<HTMLDivElement>(null);
  const pendientes = datos.tareas.length + datos.tareasRetos.length + (datos.ideasPorDecidir ? 1 : 0);

  useEffect(() => {
    try {
      sessionStorage.setItem(claveDe(yo), JSON.stringify(turnos.slice(-40)));
    } catch {
      // Sin almacenamiento, la conversación dura lo que dure la página.
    }
  }, [turnos, yo]);
  useEffect(() => {
    if (abierto) final.current?.scrollIntoView({ block: 'nearest' });
  }, [abierto, turnos.length, pensando]);

  const abrir = () => {
    mostrar(true);
    requestAnimationFrame(() => campo.current?.focus());
  };
  const cerrar = () => {
    mostrar(false);
    requestAnimationFrame(() => boton.current?.focus());
  };

  /** El mensaje que trajo los archivos de lo que se está hablando en ese punto. */
  const origen = (charla: Turno[], hasta = charla.length) =>
    charla.slice(0, hasta).findLast((t) => adjuntos[t.id])?.id ?? '';

  const suyos = (b: { id: string }, n: number) =>
    (adjuntos[origen(turnos, n)] ?? []).map((a) => a.archivo).filter((f) => !fuera[b.id]?.includes(f));
  /** Llevaba archivos y se ha recargado la página: ya no están. */
  const perdidos = (n: number) => {
    const de = turnos.slice(0, n).findLast((t) => t.archivos);
    return Boolean(de?.archivos?.length && !adjuntos[de.id]);
  };

  async function preguntar(pregunta: string, trae = sueltos.current) {
    const limpia = pregunta.trim();
    if (!limpia || pensando) return;
    const mia: Turno = {
      id: crypto.randomUUID(),
      de: 'yo',
      texto: limpia,
      archivos: trae?.map((a) => a.archivo.name),
      borradores: [],
    };
    const conTexto = (trae ?? adjuntos[origen(turnos)] ?? []).flatMap((a) =>
      a.texto ? [{ nombre: a.archivo.name, texto: a.texto }] : [],
    );
    sueltos.current = undefined;
    if (trae) setAdjuntos((l) => ({ ...l, [mia.id]: trae }));
    setTurnos((t) => [...t, mia]);
    setTexto('');
    setFallo('');
    setPensando(true);
    try {
      const r = await api.preguntar({
        pantalla: ruta.slice(0, 120),
        mensajes: recortar([...turnos, mia]),
        documentos: conTexto,
      });
      const borradores = r.borradores.map((b) => ({ ...b, id: crypto.randomUUID() }));
      setTurnos((t) => [...t, { id: crypto.randomUUID(), de: 'asistente', texto: r.texto, borradores }]);
    } catch (e) {
      // Lo escrito vuelve al campo para no perderlo.
      setTurnos((t) => t.filter((x) => x.id !== mia.id));
      setTexto(limpia);
      sueltos.current = trae;
      setFallo(
        (e instanceof ErrorZona && e.message) ||
          'Ahora mismo no puedo contestar. Prueba otra vez en un momento o escribe a Landu desde tu reto o proyecto.',
      );
      if (e instanceof ErrorZona && e.estado === 401) alCambiar();
    } finally {
      setPensando(false);
      // Mientras contestaba, la persona puede haberse puesto a escribir en otro sitio.
      const foco = document.activeElement;
      if (!foco || foco === document.body || panel.current?.contains(foco)) campo.current?.focus();
    }
  }
  // Mientras contesta a otra cosa, el encargo espera.
  useEffect(() => {
    if (!encargo || pensando) return;
    alEncargar();
    // Empieza otro asunto: los archivos del anterior no van con él.
    void preguntar(encargo.texto, encargo.adjuntos ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encargo, pensando]);
  const empezar = () => {
    setTurnos([]);
    setAdjuntos({});
    setFuera({});
    sueltos.current = undefined;
  };
  const enBorradores = (hacer: (l: Turno['borradores']) => Turno['borradores']) =>
    setTurnos((l) => l.map((t) => ({ ...t, borradores: hacer(t.borradores) })));

  return (
    <>
      <button type="button" ref={boton} className="asistente-abrir" hidden={abierto} onClick={abrir}>
        <Icono de="destello" />
        Pregunta al asistente
      </button>
      {/* Cerrado sigue en la página: no se pierde lo que se estaba escribiendo. */}
      <aside
        ref={panel}
        className="asistente"
        hidden={oculto}
        aria-label="Asistente de Landu"
        onKeyDown={(e) => {
          if (e.key === 'Escape') cerrar();
        }}
        onClick={(e) => {
          // En pantallas estrechas tapa la pantalla a la que lleva el enlace.
          if ((e.target as Element).closest('a') && window.matchMedia('(max-width: 1100px)').matches) mostrar(false);
        }}
      >
        <header>
          <Icono de="destello" />
          <h2>Asistente</h2>
          {turnos.length ? (
            <button type="button" className="enlace" onClick={empezar} disabled={pensando}>
              Empezar de nuevo
            </button>
          ) : null}
          <button type="button" className="cerrar" aria-label="Cerrar el asistente" onClick={cerrar}>
            <Icono de="aspa" />
          </button>
        </header>
        <div className="charla-asistente" role="log" aria-label="Conversación" tabIndex={0}>
          <div className="turno">
            <p>
              Hola, {yo.persona.split(' ')[0]}.{' '}
              {pendientes ? `Tienes ${cuantos(pendientes, 'cosa pendiente', 'cosas pendientes')}. ` : ''}
              {yo.papel === 'equipo'
                ? 'Cuéntame en una frase qué te hace perder el tiempo y te escribo la idea.'
                : yo.parte === 'cliente'
                  ? 'Puedo contarte cómo va todo, comparar propuestas o ayudarte a explicar un reto.'
                  : 'Puedo contarte cómo va todo, buscar retos y licitaciones o ayudarte con una propuesta.'}
            </p>
          </div>
          {turnos.map((t, n) => (
            <div key={t.id} className={t.de === 'yo' ? 'turno mio' : 'turno'}>
              <span className="solo-lector">{t.de === 'yo' ? 'Tú: ' : 'Asistente: '}</span>
              {t.de === 'yo' ? <p className="con-saltos">{t.texto}</p> : <TextoAsistente texto={t.texto} />}
              {t.archivos?.length ? <p className="adjuntos-turno">{t.archivos.join(', ')}</p> : null}
              {t.borradores.map((b) =>
                b.tipo === 'reto' ? (
                  <BorradorReto
                    key={b.id}
                    b={b}
                    api={api}
                    manda={yo.papel === 'responsable'}
                    adjuntos={b.idea || !datos.archivos ? [] : suyos(b, n)}
                    noAdjuntar={(f) => setFuera((l) => ({ ...l, [b.id]: [...(l[b.id] ?? []), f] }))}
                    perdidos={!b.idea && datos.archivos && perdidos(n)}
                    escribir={(texto) => enBorradores((l) => l.map((x) => (x.id === b.id ? { ...x, ...texto } : x)))}
                    alEnviar={(hecho, abrir) => {
                      // Ya están en la idea: el asistente los lee de ahí y no van con otro reto.
                      const de = origen(turnos, n);
                      const van = suyos(b, n);
                      if (de && !b.idea)
                        setAdjuntos((l) => ({ ...l, [de]: (l[de] ?? []).filter((a) => !van.includes(a.archivo)) }));
                      enBorradores((l) => l.map((x) => (x.id === b.id ? { ...x, enviado: true, hecho } : x)));
                      alCambiar();
                      if (abrir) abrirIdea(abrir);
                    }}
                    descartar={() => enBorradores((l) => l.filter((x) => x.id !== b.id))}
                  />
                ) : (
                  <BorradorAsistente
                    key={b.id}
                    b={b}
                    api={api}
                    usarPropuesta={usarPropuesta}
                    escribir={(texto) => enBorradores((l) => l.map((x) => (x.id === b.id ? { ...x, texto } : x)))}
                    alEnviar={() => {
                      enBorradores((l) => l.map((x) => (x.id === b.id ? { ...x, enviado: true } : x)));
                      alCambiar();
                    }}
                    descartar={() => enBorradores((l) => l.filter((x) => x.id !== b.id))}
                  />
                ),
              )}
            </div>
          ))}
          {pensando ? (
            <p className="pensando" role="status">
              <i />
              <i />
              <i />
              <span>Mirando tus datos…</span>
            </p>
          ) : null}
          {fallo ? (
            <p className="aviso mal" role="alert">
              {fallo}
            </p>
          ) : null}
          {!pensando && !texto ? (
            <div className="sugerencias">
              {sugerencias(yo, ruta)
                .filter((s) => !turnos.some((t) => t.texto === s))
                .map((s) => (
                  <button key={s} type="button" onClick={() => void preguntar(s)}>
                    {s}
                  </button>
                ))}
            </div>
          ) : null}
          <div ref={final} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void preguntar(texto);
          }}
        >
          <label htmlFor="pregunta-asistente" className="solo-lector">
            Escribe al asistente
          </label>
          <textarea
            id="pregunta-asistente"
            ref={campo}
            rows={2}
            maxLength={MAXIMO_PREGUNTA}
            placeholder="Escribe aquí"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              void preguntar(texto);
            }}
          />
          <button type="submit" className="boton" disabled={pensando || !texto.trim()}>
            Preguntar
          </button>
          <p>Es una inteligencia artificial y puede equivocarse. No lee vuestros mensajes ni envía nada por ti.</p>
        </form>
      </aside>
    </>
  );
}
