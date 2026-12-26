import { calcularCosteAnual } from '@landu/core';
import { EJEMPLO } from '@/lib/ejemplo';
import { RUTAS } from '@/lib/rutas';
import { Hoja } from './Hoja';

export function HojaEjemplo() {
  return (
    <section className="ejemplo">
      <div className="ancho">
        <div className="ejemplo-texto">
          <h1>Así es la hoja que recibes</h1>
          <p>
            Es de una empresa inventada: un taller de estampación de 60 personas en Gipuzkoa. Las cifras
            también lo son.
          </p>
          <p>La tuya sale de una conversación de 30 minutos o del formulario. Es gratis y te la quedas.</p>
          <a className="boton claro" href={RUTAS.calcular}>
            Hacer la mía
          </a>
        </div>
        <Hoja
          titulo="Hoja de ejemplo"
          problema={EJEMPLO.problema}
          descripcion={EJEMPLO.descripcion}
          valores={EJEMPLO.valores}
          coste={calcularCosteAnual(EJEMPLO.problema, EJEMPLO.cifras)}
          pendientes={['fecha']}
        >
          <h3>Ayudas que podrían encajar</h3>
          <ul>
            <li>
              <a href="https://www.spri.eus/es/ayudas/bidaia/">BidaIA, de SPRI</a>: diagnóstico y sesiones
              de inteligencia artificial para pymes industriales vascas. Taller en Gipuzkoa el 5 de febrero
              de 2027. No es dinero.
            </li>
            <li>
              Bono IA estatal: anunciado para 2027, todavía sin convocatoria ni requisitos publicados.
            </li>
          </ul>
          <p className="hoja-nota">
            Comprobado el 26 de diciembre de 2026. Conviene no firmar con ningún proveedor hasta saber si
            la ayuda exige solicitarla antes.
          </p>
        </Hoja>
      </div>
    </section>
  );
}
