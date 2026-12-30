import type { InicioZona } from '@landu/contracts';
import type { ResumenReto } from '@landu/core';
import { useState } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { cuantos, fecha, SITUACION } from '@/lib/zona-textos';
import { RUTAS } from '@/lib/rutas';
import { Titular } from './Ayuda';
import { Ir } from './contexto';
import { Marca, Vacio } from './Piezas';

/** Las que todavía piden algo a quien mira o están en juego. */
export const SITUACION_VIVA: ResumenReto['situacion'][] = [
  'por_publicar',
  'esperando',
  'por_elegir',
  'invitado',
  'disponible',
  'devuelta',
  'en_evaluacion',
  'presentada',
];

export function TarjetaReto({ r }: { r: ResumenReto }) {
  const [texto, tono] = SITUACION[r.situacion];
  const abierto = ['esperando', 'disponible', 'invitado', 'por_publicar'].includes(r.situacion);
  return (
    <Ir a={r.proyectoId ? `proyectos/${r.proyectoId}` : `retos/${r.id}`} className="tarjeta-proyecto">
      <span>
        <Marca tono={tono}>{texto}</Marca>
      </span>
      <b>{r.titulo}</b>
      <span>{[r.sector, r.zona].filter(Boolean).join(', ')}</span>
      <span className="fila">
        <span>{r.presupuesto || 'Presupuesto por definir'}</span>
        {abierto ? <span>Propuestas hasta el {fecha(r.proponerAntes)}</span> : null}
        {r.situacion === 'por_elegir' ? <span>{cuantos(r.propuestas, 'propuesta', 'propuestas')}</span> : null}
      </span>
    </Ir>
  );
}
const Rejilla = ({ retos }: { retos: ResumenReto[] }) => (
  <div className="rejilla">
    {retos.map((r) => (
      <TarjetaReto key={r.id} r={r} />
    ))}
  </div>
);

export function Retos({ datos, api }: { datos: InicioZona; api: ZonaApi }) {
  const en = (...s: ResumenReto['situacion'][]) => datos.retos.filter((r) => s.includes(r.situacion));
  if (datos.yo.parte === 'cliente') {
    const vivos = en('por_publicar', 'esperando', 'por_elegir');
    const cerrados = en('elegido', 'cerrado');
    return (
      <>
        <Titular ayuda="Los proveedores ven la ficha de tu reto, pero no de qué empresa es. Lo sabrá solo el que elijas.">
          Retos
        </Titular>
        <section aria-label="En marcha">
          <h2>En marcha</h2>
          {vivos.length ? <Rejilla retos={vivos} /> : <Vacio>No tienes ningún reto abierto.</Vacio>}
          <Ir a="ideas/nueva" className="boton suave">
            Contar otro reto
          </Ir>
        </section>
        {cerrados.length ? (
          <section aria-label="Anteriores">
            <h2>Anteriores</h2>
            <Rejilla retos={cerrados} />
          </section>
        ) : null}
      </>
    );
  }
  const abiertos = en('invitado', 'disponible');
  const tuyos = en('devuelta', 'en_evaluacion', 'presentada');
  const anteriores = en('elegido', 'no_elegido', 'descartada', 'rechazado', 'cerrado', 'no_presentada');
  // Los que pide Landu, primero.
  abiertos.sort((a, b) => Number(b.situacion === 'invitado') - Number(a.situacion === 'invitado'));
  return (
    <>
      <Titular ayuda="Landu evalúa cada propuesta antes de pasársela al cliente. Si elige la tuya, sabrás qué empresa es.">
        Retos
      </Titular>
      <section aria-label="Abiertos">
        <div className="fila">
          <h2>Abiertos para ti</h2>
          {datos.yo.perfil ? <Ir a="perfil">Cambiar qué me llega</Ir> : null}
        </div>
        {datos.yo.perfil ? null : (
          <p className="aviso">
            <Ir a="perfil">Completa tu perfil</Ir> para ver más retos.
          </p>
        )}
        {abiertos.length ? (
          <Rejilla retos={abiertos} />
        ) : (
          <Vacio>
            Ahora no hay retos nuevos. Mira las <a href={RUTAS.licitaciones}>licitaciones públicas</a>.
          </Vacio>
        )}
        {datos.avisarRetos === null ? null : <Avisar inicial={datos.avisarRetos} api={api} />}
      </section>
      {tuyos.length ? (
        <section aria-label="Tus propuestas">
          <h2>Tus propuestas</h2>
          <Rejilla retos={tuyos} />
        </section>
      ) : null}
      {anteriores.length ? (
        <section aria-label="Anteriores">
          <h2>Anteriores</h2>
          <Rejilla retos={anteriores} />
        </section>
      ) : null}
    </>
  );
}

function Avisar({ inicial, api }: { inicial: boolean; api: ZonaApi }) {
  const [si, setSi] = useState(inicial);
  const [fallo, setFallo] = useState(false);
  return (
    <div className="si-no">
      <label>
        <input
          type="checkbox"
          checked={si}
          onChange={async (e) => {
            const nuevo = e.target.checked;
            setSi(nuevo);
            setFallo(false);
            try {
              await api.ajustar({ avisarRetos: nuevo });
            } catch {
              setSi(!nuevo);
              setFallo(true);
            }
          }}
        />
        Avisarme por correo de cada reto nuevo
      </label>
      {fallo ? <span role="alert">No se ha podido guardar.</span> : null}
    </div>
  );
}
