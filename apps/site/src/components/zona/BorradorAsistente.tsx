import type { Borrador } from '@landu/contracts';
import { useId, useState } from 'react';
import type { BorradorGuardado } from '@/lib/asistente';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { TIPO } from '@/lib/zona-textos';

type ConTexto = Exclude<Borrador, { tipo: 'propuesta' }>;

function rotulo(b: ConTexto): [titulo: string, boton: string, hecho: string] {
  switch (b.tipo) {
    case 'reto':
      return ['Un reto nuevo', 'Enviar a Landu', 'Enviado. Landu prepara la ficha y te avisa para que la publiques.'];
    case 'incidencia':
      return [`Incidencia en «${b.titulo}»`, 'Abrir la incidencia', 'Incidencia abierta. La otra parte ya la ve.'];
    case 'mensaje_proyecto':
      return [`Mensaje para ${b.para}`, 'Enviar', 'Enviado.'];
    case 'mensaje_reto':
      return [
        `Mensaje para ${b.para}`,
        'Enviar',
        b.para === 'Landu' ? 'Enviado.' : 'Enviado. Landu lo lee antes de pasarlo.',
      ];
  }
}

async function enviar(api: ZonaApi, b: ConTexto, texto: string, envioId: string): Promise<void> {
  switch (b.tipo) {
    case 'reto':
      return api.contarReto(envioId, texto);
    case 'mensaje_reto':
      return void (await api.actuarReto(b.retoId, { tipo: 'mensaje', candidaturaId: b.candidaturaId, texto }));
    case 'mensaje_proyecto':
      // Un mensaje no depende de la versión del proyecto.
      return void (await api.actuar(b.proyectoId, 0, { tipo: 'mensaje', texto }));
    case 'incidencia': {
      const { proyecto } = await api.proyecto(b.proyectoId);
      const { entregaId, motivo, urgente } = b;
      return void (await api.actuar(b.proyectoId, proyecto.version, {
        tipo: 'abrir',
        motivo,
        entregaId,
        urgente,
        texto,
      }));
    }
  }
}

/** Algo que el asistente deja escrito. La persona lo cambia si quiere y lo envía por la vía de siempre. */
export function BorradorAsistente({
  b,
  api,
  usarPropuesta,
  escribir,
  alEnviar,
  descartar,
}: {
  b: BorradorGuardado;
  api: ZonaApi;
  usarPropuesta: (b: Extract<Borrador, { tipo: 'propuesta' }>) => void;
  /** Lo que cambia se guarda en la conversación: el asistente lo lee y no se pierde al recargar. */
  escribir: (texto: string) => void;
  alEnviar: () => void;
  descartar: () => void;
}) {
  const campo = useId();
  const [estado, setEstado] = useState<'listo' | 'enviando'>('listo');
  const [fallo, setFallo] = useState('');
  const fuera = (
    <button type="button" className="enlace" onClick={descartar} disabled={estado === 'enviando'}>
      Descartar
    </button>
  );
  if (b.tipo === 'propuesta')
    return (
      <div className="borrador-asistente">
        <b>Propuesta para «{b.titulo}»</b>
        <p>Está casi lista. Faltan los importes y las fechas, que los pones tú.</p>
        <div className="botones">
          <button type="button" className="boton" onClick={() => usarPropuesta(b)}>
            Revisarla y completarla
          </button>
          {fuera}
        </div>
      </div>
    );
  const [titulo, boton, hecho] = rotulo(b);
  if (b.enviado)
    return (
      <p className="borrador-asistente hecho" role="status">
        {hecho}
      </p>
    );
  return (
    <form
      className="borrador-asistente"
      onSubmit={async (e) => {
        e.preventDefault();
        setEstado('enviando');
        setFallo('');
        try {
          await enviar(api, b, b.texto.trim(), b.id);
          alEnviar();
        } catch (x) {
          setEstado('listo');
          setFallo((x instanceof ErrorZona && x.message) || 'No se ha podido enviar. Prueba otra vez en un momento.');
        }
      }}
    >
      <label htmlFor={campo}>{titulo}</label>
      {b.tipo === 'incidencia' ? (
        <p>{[TIPO[b.motivo], b.entrega, b.urgente ? 'Urgente' : ''].filter(Boolean).join(' · ')}</p>
      ) : null}
      <textarea
        id={campo}
        rows={6}
        required
        maxLength={b.tipo === 'reto' ? 2000 : 4000}
        value={b.texto}
        onChange={(e) => escribir(e.target.value)}
      />
      {fallo ? (
        <p className="error" role="alert">
          {fallo}
        </p>
      ) : null}
      <div className="botones">
        <button type="submit" className="boton" disabled={estado === 'enviando' || !b.texto.trim()}>
          {boton}
        </button>
        {fuera}
      </div>
    </form>
  );
}
