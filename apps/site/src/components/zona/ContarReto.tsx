import {
  ARCHIVOS,
  AUDIOS,
  DOCUMENTOS_A_LA_VEZ,
  extension,
  faltaEnArchivo,
  faltaEnLectura,
  MAXIMO_PREGUNTA,
  SE_LEEN,
  type InicioZona,
} from '@landu/contracts';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Adjunto } from '@/lib/asistente';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { puedeGrabar, useGrabadora } from './grabadora';
import { Icono } from './Piezas';

/** Un mp4 o un webm que se elige es un vídeo: se adjunta. Los que graba la página van aparte. */
const esAudio = (nombre: string) => AUDIOS.includes(extension(nombre)) && !['mp4', 'webm'].includes(extension(nombre));
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const TOPE_ADJUNTOS = 10;
/** Sin asistente, el texto va al formulario, que admite menos. */
const TOPE = { con: MAXIMO_PREGUNTA - 200, sin: 1800 };
type EnLista = Adjunto & {
  id: string;
  estado: 'leyendo' | 'leido' | 'cortado' | 'solo' | 'ilegible' | 'luego';
  porque?: string;
};
const QUE_PASA: Record<Exclude<EnLista['estado'], 'ilegible' | 'luego'>, string> = {
  leyendo: 'Leyéndolo…',
  leido: 'La IA lo lee',
  cortado: 'La IA lee solo el principio',
  solo: 'Se adjunta. La IA no lo ve',
};

/** Lo que se tarda en contar un reto: una frase, hablada o escrita. El resto lo escribe el asistente o se completa a mano. */
export function ContarReto({
  api,
  datos: { yo, asistente, voz, archivos: seGuardan },
  contar,
  ejemplos = [],
}: {
  api: ZonaApi;
  datos: InicioZona;
  contar: (texto: string, adjuntos: Adjunto[]) => void;
  /** Para quien no sabe por dónde empezar: se pulsa uno y se cambia. */
  ejemplos?: readonly string[];
}) {
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState<EnLista[]>([]);
  const [escuchando, setEscuchando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [fallo, setFallo] = useState('');
  /** El audio que no se ha podido pasar a texto: no hay que volver a hablar. */
  const [pendientes, setPendientes] = useState<File[]>([]);
  const id = useId();
  const campo = useRef<HTMLTextAreaElement>(null);
  const tope = asistente ? TOPE.con : TOPE.sin;

  const escuchar = async (audios: File[]) => {
    setFallo('');
    setAviso('');
    setPendientes([]);
    setEscuchando(true);
    const fallos: string[] = [];
    const repetir: File[] = [];
    let entero = true;
    for (const audio of audios) {
      // El nombre de lo que graba la página no le dice nada a nadie.
      const cual = audios.length > 1 ? `${audio.name}: ` : '';
      const falta = faltaEnLectura(audio.name, audio.size, 'audio');
      if (falta) {
        fallos.push(`${audio.name}: ${falta}`);
        continue;
      }
      try {
        const r = await api.escuchar(audio);
        // Mientras tanto puede haber seguido escribiendo.
        const junto = [campo.current?.value.trim(), r.texto].filter(Boolean).join('\n');
        if (r.cortado || junto.length > tope) entero = false;
        flushSync(() => setTexto(junto.slice(0, tope)));
        setAviso(entero ? 'Ya está escrito. Revísalo.' : 'No cabe todo: el final se ha quedado fuera. Revísalo.');
      } catch (e) {
        const motivo = e instanceof ErrorZona && e.message;
        fallos.push(cual + (motivo || 'No hemos podido pasar el audio a texto.'));
        if (!(e instanceof ErrorZona && e.estado === 422)) repetir.push(audio);
      }
    }
    setFallo(fallos.join(' '));
    setPendientes(repetir);
    setEscuchando(false);
    if (fallos.length < audios.length) campo.current?.focus();
  };
  const g = useGrabadora((a) => void escuchar([a]));

  const poner = (id: string, cambio: Partial<EnLista>) =>
    setLista((l) => l.map((x) => (x.id === id ? { ...x, ...cambio } : x)));
  const anadir = async (elegidos: File[]) => {
    setFallo('');
    const audios = voz ? elegidos.filter((f) => esAudio(f.name)) : [];
    const resto = elegidos.filter((f) => !audios.includes(f));
    for (const f of resto) {
      const falta =
        faltaEnArchivo(f.name, f.size) ||
        (!seGuardan && !SE_LEEN.includes(extension(f.name)) ? 'Ese tipo de archivo no se puede adjuntar.' : '');
      if (falta) return setFallo(`${f.name}: ${falta}`);
    }
    if (lista.length + resto.length > TOPE_ADJUNTOS)
      return setFallo(`Puedes adjuntar ${TOPE_ADJUNTOS} archivos como mucho. El resto, después, en la idea.`);
    let seLeeran = lista.filter(
      (x) => x.estado === 'leido' || x.estado === 'cortado' || x.estado === 'leyendo' || x.estado === 'luego',
    ).length;
    if (!seGuardan && seLeeran + resto.length > DOCUMENTOS_A_LA_VEZ)
      return setFallo(`La IA lee ${DOCUMENTOS_A_LA_VEZ} documentos como mucho. Quita alguno.`);
    const nuevos = resto.map((archivo): EnLista => {
      const lee = SE_LEEN.includes(extension(archivo.name)) && seLeeran < DOCUMENTOS_A_LA_VEZ;
      if (lee) seLeeran++;
      return { id: crypto.randomUUID(), archivo, texto: null, estado: lee ? 'leyendo' : 'solo' };
    });
    setLista((l) => [...l, ...nuevos]);
    if (audios.length) await escuchar(audios);
    // De uno en uno: el servicio lee pocos a la vez.
    for (const n of nuevos.filter((x) => x.estado === 'leyendo')) await leer(n);
  };
  const leer = (n: EnLista) => {
    poner(n.id, { estado: 'leyendo' });
    return api.leerDocumento(n.archivo).then(
      (r) => poner(n.id, { texto: r.texto, estado: r.cortado ? 'cortado' : 'leido' }),
      (e) =>
        poner(n.id, {
          estado: e instanceof ErrorZona && e.estado === 422 ? 'ilegible' : 'luego',
          porque: (e instanceof ErrorZona && e.message) || '',
        }),
    );
  };

  const grabando = g.segundos !== null;
  const leyendo = lista.some((x) => x.estado === 'leyendo');
  const ocupado = grabando || escuchando || leyendo;
  const seLee = lista.some((x) => x.texto);
  const anade = voz ? 'Añadir archivos o un audio' : 'Añadir archivos';
  return (
    <form
      className="contar"
      onSubmit={(e) => {
        e.preventDefault();
        if (ocupado || (!texto.trim() && !seLee)) return;
        contar(
          texto.trim(),
          lista.map(({ archivo, texto: leido }) => ({ archivo, texto: leido })),
        );
        setTexto('');
        setLista([]);
        setAviso('');
        setFallo('');
        setPendientes([]);
      }}
    >
      <label htmlFor={id}>¿Qué os está costando tiempo o dinero?</label>
      <div className="contar-caja">
        <textarea
          id={id}
          ref={campo}
          rows={texto.length > 160 ? 7 : 2}
          maxLength={tope}
          required={!seLee}
          placeholder="Por ejemplo: copiamos los partes de trabajo a mano y siempre hay errores"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        {asistente ? (
          <div className="contar-medios">
            {grabando ? (
              <>
                <span role="status">Grabando. No digas nombres de personas ni de clientes. El audio no se guarda.</span>
                <span className="tiempo" aria-hidden="true">
                  {reloj(g.segundos ?? 0)}
                </span>
                <button
                  key="cancelar"
                  type="button"
                  className="enlace"
                  onClick={() => {
                    g.cancelar();
                    campo.current?.focus();
                  }}
                >
                  Cancelar
                </button>
                {/* Con el teclado, pulsar otra vez para la grabación; no la tira. */}
                <button key="parar" autoFocus type="button" className="boton grabando" onClick={g.parar}>
                  <i aria-hidden="true" />
                  Parar y escribirlo
                </button>
              </>
            ) : (
              <>
                {escuchando || aviso ? (
                  <span role="status">{escuchando ? 'Pasando el audio a texto…' : aviso}</span>
                ) : null}
                <label className={escuchando ? 'medio elegir-archivo ocupado' : 'medio elegir-archivo'} title={anade}>
                  <input
                    type="file"
                    multiple
                    disabled={escuchando}
                    accept={[
                      ...new Set([...Object.keys(seGuardan ? ARCHIVOS : {}), ...SE_LEEN, ...(voz ? AUDIOS : [])]),
                    ]
                      .map((e) => `.${e}`)
                      .join(',')}
                    onChange={(e) => {
                      const elegidos = [...(e.target.files ?? [])];
                      e.target.value = '';
                      void anadir(elegidos);
                    }}
                  />
                  <Icono de="clip" />
                  <span className="solo-lector">{anade}</span>
                </label>
                {voz && puedeGrabar() ? (
                  <button
                    key="hablar"
                    type="button"
                    className="medio"
                    aria-label="Contarlo hablando"
                    title="Contarlo hablando"
                    onClick={g.empezar}
                    disabled={escuchando}
                  >
                    <Icono de="micro" />
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
      {ejemplos.length && !texto ? (
        <div className="contar-ejemplos" role="group" aria-label="Ejemplos">
          {ejemplos.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                flushSync(() => setTexto(e));
                campo.current?.focus();
              }}
            >
              {e}
            </button>
          ))}
        </div>
      ) : null}
      {lista.length ? (
        <ul className="adjuntos" aria-label="Archivos del reto">
          {lista.map((x) => (
            <li key={x.id}>
              <b>{x.archivo.name}</b>
              <span>
                {x.estado === 'luego'
                  ? x.porque || 'No se ha podido leer ahora.'
                  : x.estado === 'ilegible'
                    ? `${x.porque || 'La IA no lo puede leer.'} ${seGuardan ? 'Se adjunta igual.' : 'No se usará.'}`
                    : QUE_PASA[x.estado]}
              </span>
              {x.estado === 'luego' ? (
                <button type="button" className="enlace" onClick={() => void leer(x)}>
                  Leerlo<span className="solo-lector"> {x.archivo.name}</span>
                </button>
              ) : null}
              <button type="button" className="enlace" onClick={() => setLista((l) => l.filter((y) => y.id !== x.id))}>
                Quitar<span className="solo-lector"> {x.archivo.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {seLee ? (
        <p>
          Antes de que lo lea la IA tapamos correos, teléfonos, los nombres de tu empresa y de tu equipo, y las columnas
          de clientes o personas de las tablas. En un PDF esas columnas no se pueden tapar. Los demás nombres, quítalos
          tú.
        </p>
      ) : null}
      {fallo || g.fallo ? (
        <p className="aviso mal" role="alert">
          {fallo || g.fallo}{' '}
          {pendientes.length ? (
            <button type="button" className="enlace" onClick={() => void escuchar(pendientes)}>
              {pendientes.length > 1 ? 'Probar otra vez con los mismos audios' : 'Probar otra vez con el mismo audio'}
            </button>
          ) : null}
        </p>
      ) : null}
      <div className="fila">
        <button type="submit" className="boton" disabled={ocupado}>
          {asistente ? <Icono de="destello" /> : null}
          {asistente ? 'Escribir el reto por mí' : 'Seguir'}
        </button>
        <span>
          {asistente ? 'Con una frase basta. Lo revisas antes de enviarlo.' : 'Con una frase basta para empezar.'}
          {yo.papel === 'equipo' ? ' Después lo ve un responsable de tu empresa.' : ''}
        </span>
      </div>
    </form>
  );
}
