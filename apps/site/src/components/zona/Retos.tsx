import type { InicioZona } from '@landu/contracts';
import type { ResumenReto } from '@landu/core';
import type { ZonaApi } from '@/lib/zona-api';
import { cuantos, fecha, SITUACION } from '@/lib/zona-textos';
import { Titular } from './Ayuda';
import { Interruptor } from './Avisos';
import { Ir } from './contexto';
import { Icono, Marca, Vacio } from './Piezas';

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

export function Retos({ datos, api, alCambiar }: { datos: InicioZona; api: ZonaApi; alCambiar: () => void }) {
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
          {vivos.length ? (
            <Rejilla retos={vivos} />
          ) : (
            <Vacio>No tienes ningún reto abierto. Cuando busques a alguien de fuera, aquí verás las propuestas.</Vacio>
          )}
          <Ir a={datos.retos.length ? 'ideas/nueva' : 'ideas'} className={vivos.length ? 'boton suave' : 'boton'}>
            {datos.retos.length ? 'Contar otro reto' : 'Contar mi primer reto'}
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
  if (datos.yo.enRevision)
    return (
      <>
        <Titular ayuda="Una persona de Landu revisa a cada proveedor antes de enseñarle lo que cuentan las empresas.">
          Retos
        </Titular>
        <EnRevision datos={datos} />
      </>
    );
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
            Ahora no hay retos nuevos. Mira las <Ir a="licitaciones">licitaciones públicas</Ir>.
          </Vacio>
        )}
        {datos.avisos?.retos === undefined ? null : (
          <Interruptor tipo="retos" inicial={datos.avisos.retos} api={api} alCambiar={alCambiar}>
            Avisarme por correo de cada reto nuevo
          </Interruptor>
        )}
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

/** Lo que ve un proveedor mientras Landu lo revisa: que va en marcha, qué hay esperándole y qué puede hacer ya. */
export function EnRevision({ datos }: { datos: InicioZona }) {
  const { yo, retosEnEspera: n } = datos;
  const falta = !yo.perfil?.casos.length;
  return (
    <section aria-label="Tu cuenta está en revisión" className="en-revision">
      <Icono de="candado" />
      <div>
        <b>
          {n
            ? `${cuantos(n, 'reto abierto', 'retos abiertos')}, en cuanto te revisemos`
            : 'Estamos revisando tu cuenta'}
        </b>
        <p>Te avisamos por correo. {falta ? 'Con tu perfil completo es más fácil que encajes.' : ''}</p>
      </div>
      {falta ? (
        <Ir a="perfil" className="boton">
          {yo.perfil ? 'Contar un caso resuelto' : 'Completar mi perfil'}
        </Ir>
      ) : (
        <Ir a="licitaciones" className="boton">
          Ver licitaciones
        </Ir>
      )}
    </section>
  );
}
