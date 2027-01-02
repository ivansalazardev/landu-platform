import type { Parte, ResumenProyecto } from '@landu/core';
import { cuantos, dinero } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { Marca, Vacio } from './Piezas';

export function TarjetaProyecto({ p }: { p: ResumenProyecto }) {
  return (
    <Ir a={`proyectos/${p.id}`} className="tarjeta-proyecto">
      <span className="fila">
        <b>{p.titulo}</b>
        {p.incidenciasAbiertas ? (
          <Marca tono="mal">{cuantos(p.incidenciasAbiertas, 'incidencia abierta', 'incidencias abiertas')}</Marca>
        ) : p.teToca ? (
          <Marca tono="ojo">Te toca</Marca>
        ) : p.estado === 'terminado' ? (
          <Marca tono="bien">Terminado</Marca>
        ) : p.estado === 'cancelado' ? (
          <Marca tono="neutro">Cancelado</Marca>
        ) : null}
      </span>
      <span>Con {p.con}</span>
      <span className="tramos" aria-hidden="true">
        {Array.from({ length: p.entregas }, (_, i) => (
          <i
            key={i}
            className={i < p.aprobadas ? 'hecho' : i === p.aprobadas && p.estado === 'en_marcha' ? 'ahora' : ''}
          />
        ))}
      </span>
      <span className="fila">
        <span>
          {p.estado === 'por_aceptar'
            ? 'Pendiente de que aceptéis el acuerdo'
            : `${p.aprobadas} de ${cuantos(p.entregas, 'entrega aprobada', 'entregas aprobadas')}`}
        </span>
        <span>{dinero(p.totalCent)}</span>
      </span>
    </Ir>
  );
}

export function Proyectos({ proyectos, parte }: { proyectos: ResumenProyecto[]; parte: Parte }) {
  const activos = proyectos.filter((p) => p.estado !== 'terminado' && p.estado !== 'cancelado');
  const cerrados = proyectos.filter((p) => p.estado === 'terminado' || p.estado === 'cancelado');
  return (
    <>
      <h1>Proyectos</h1>
      <section aria-label="En marcha">
        <h2>En marcha</h2>
        {activos.length ? (
          <div className="rejilla">
            {activos.map((p) => (
              <TarjetaProyecto key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <>
            <Vacio>
              {parte === 'cliente'
                ? 'No tienes proyectos en marcha. Cuando elijas un proveedor para un reto, aparecerá aquí.'
                : 'No tienes proyectos en marcha. Cuando un cliente elija tu propuesta, aparecerá aquí.'}
            </Vacio>
            <Ir a="retos" className="boton suave">
              {parte === 'cliente' ? 'Ver mis retos' : 'Ver retos abiertos'}
            </Ir>
          </>
        )}
      </section>
      {cerrados.length ? (
        <section aria-label="Anteriores">
          <h2>Anteriores</h2>
          <div className="rejilla">
            {cerrados.map((p) => (
              <TarjetaProyecto key={p.id} p={p} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
