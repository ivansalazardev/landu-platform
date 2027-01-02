import type { Pago, Parte } from '@landu/core';
import { useEffect, useState } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { dinero, ENTREGA, fecha } from '@/lib/zona-textos';
import { Titular } from './Ayuda';
import { Ir } from './contexto';
import { Marca, Vacio } from './Piezas';

const suma = (l: Pago[]) => l.reduce((s, p) => s + p.importeCent, 0);

export function Pagos({ api, parte }: { api: ZonaApi; parte: Parte }) {
  const [pagos, setPagos] = useState<Pago[] | null>(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    api.pagos().then(setPagos, () => setFallo(true));
  }, [api]);
  const cliente = parte === 'cliente';
  const hechos = pagos?.filter((p) => p.estado === 'aprobada') ?? [];
  const pendientes = pagos?.filter((p) => p.estado !== 'aprobada') ?? [];
  const lista = (l: Pago[]) => (
    <ul className="lista">
      {l.map((p) => (
        <li key={p.entregaId}>
          <Ir a={`proyectos/${p.proyectoId}/entregas`}>
            <span>
              <b>{p.entrega}</b>
              <span>
                {p.proyecto}, con {p.con}.{' '}
                {p.autorizadoAt ? `Aprobado el ${fecha(p.autorizadoAt)}` : `Entrega prevista: ${fecha(p.vence)}`}
              </span>
            </span>
            <span className="importe">
              <b>{dinero(p.importeCent)}</b>
              <Marca tono={ENTREGA[p.estado][1]}>{p.estado === 'aprobada' ? 'Aprobado' : ENTREGA[p.estado][0]}</Marca>
            </span>
          </Ir>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <Titular
        ayuda={
          cliente
            ? 'Cuando apruebas una entrega, se la pagas directamente al proveedor. Landu no cobra ni guarda ese dinero.'
            : 'Cuando el cliente aprueba una entrega, te la paga directamente a ti. Landu no cobra ni guarda ese dinero.'
        }
      >
        {cliente ? 'Pagos' : 'Cobros'}
      </Titular>
      {fallo ? (
        <p className="aviso mal" role="alert">
          No se han podido cargar. Recarga la página para probar otra vez.
        </p>
      ) : null}
      {pagos ? (
        <>
          <dl className="cifras-zona">
            <div>
              <dt>Aprobado</dt>
              <dd>{dinero(suma(hechos))}</dd>
            </div>
            <div>
              <dt>Pendiente de aprobar</dt>
              <dd>{dinero(suma(pendientes))}</dd>
            </div>
          </dl>
          <section aria-label="Próximos">
            <h2>Próximos</h2>
            {pendientes.length ? lista(pendientes) : <Vacio>No queda nada pendiente.</Vacio>}
          </section>
          {hechos.length ? (
            <section aria-label="Aprobados">
              <h2>Aprobados</h2>
              {lista(hechos)}
            </section>
          ) : null}
        </>
      ) : null}
    </>
  );
}
