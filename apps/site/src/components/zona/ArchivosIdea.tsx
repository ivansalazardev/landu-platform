import { ARCHIVOS, extension, faltaEnArchivo, TOPE_VIDEO_MB } from '@landu/contracts';
import { admiteMaterial, puedeQuitarArchivo, type Idea } from '@landu/core';
import { useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { peso } from '@/lib/zona-textos';

const ACEPTA = Object.keys(ARCHIVOS)
  .map((e) => `.${e}`)
  .join(',');

/** Fotos, vídeos y documentos de la idea. */
export function ArchivosIdea({
  i,
  api,
  yo,
  asistente,
  alCambiar,
}: {
  i: Idea;
  api: ZonaApi;
  yo: { persona: string; manda: boolean };
  /** Hay asistente, y lee los documentos. */
  asistente: boolean;
  alCambiar: (i: Idea) => void;
}) {
  const [subiendo, setSubiendo] = useState<{ nombre: string; parte: number } | null>(null);
  const [fallo, setFallo] = useState('');
  const abierta = admiteMaterial(i);
  if (!abierta && !i.archivos.length) return null;

  const cuenta = (e: unknown, nombre: string) =>
    setFallo(
      `${nombre}: ${(e instanceof ErrorZona && e.message) || 'no se ha podido. Prueba otra vez en un momento.'}`,
    );
  const subir = async (lista: File[]) => {
    setFallo('');
    for (const f of lista) {
      const falta = faltaEnArchivo(f.name, f.size);
      if (falta) return setFallo(`${f.name}: ${falta}`);
    }
    for (const f of lista) {
      setSubiendo({ nombre: f.name, parte: 0 });
      try {
        alCambiar(await api.adjuntar(i.id, f, (parte) => setSubiendo({ nombre: f.name, parte })));
      } catch (e) {
        cuenta(e, f.name);
        break;
      }
    }
    setSubiendo(null);
  };
  return (
    <section aria-label="Archivos">
      <h2>Archivos</h2>
      {i.archivos.length ? (
        <ul className="archivos">
          {i.archivos.map((a) => {
            const url = api.urlArchivo(a.id);
            const { tipo = '' } = ARCHIVOS[extension(a.nombre)]?.seVe ? ARCHIVOS[extension(a.nombre)]! : {};
            return (
              <li key={a.id}>
                {tipo.startsWith('image/') ? <img src={url} alt="" loading="lazy" /> : null}
                {tipo.startsWith('video/') ? (
                  <video src={url} controls preload="metadata" aria-label={a.nombre} />
                ) : null}
                <span>
                  <a href={url} target="_blank" rel="noreferrer">
                    {a.nombre}
                  </a>
                  <span>
                    {peso(a.bytes)}. {a.persona}
                  </span>
                </span>
                {puedeQuitarArchivo(i) && (yo.manda || a.persona === yo.persona) ? (
                  <button
                    type="button"
                    className="enlace"
                    onClick={() => void api.quitarArchivo(i.id, a.id).then(alCambiar, (e) => cuenta(e, a.nombre))}
                  >
                    Quitar<span className="solo-lector"> {a.nombre}</span>
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {abierta ? (
        <>
          <label className={subiendo ? 'soltar ocupado' : 'soltar'}>
            <input
              type="file"
              multiple
              accept={ACEPTA}
              disabled={subiendo !== null}
              onChange={(e) => {
                const lista = [...(e.target.files ?? [])];
                e.target.value = '';
                void subir(lista);
              }}
            />
            <b>Añadir fotos, vídeos o documentos</b>
            <span>Mejor un vídeo corto del móvil enseñando el problema. Hasta {TOPE_VIDEO_MB} MB.</span>
          </label>
          {subiendo ? (
            <p role="status" className="subiendo">
              {subiendo.parte < 1 ? 'Subiendo' : 'Comprobando que es seguro:'} {subiendo.nombre}
              <progress max={1} value={subiendo.parte} aria-label={`Subiendo ${subiendo.nombre}`} />
            </p>
          ) : null}
          {fallo ? (
            <p className="aviso mal" role="alert">
              {fallo}
            </p>
          ) : null}
          <p className="nota-pie">
            Un proveedor solo verá los que Landu compruebe que no dicen quién sois.
            {asistente
              ? ' La IA puede leer los documentos: quita antes los nombres de clientes y de otras personas.'
              : ''}
          </p>
        </>
      ) : null}
    </section>
  );
}
