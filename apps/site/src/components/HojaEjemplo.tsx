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
            Es de una empresa inventada: una distribuidora de 60 personas. Las cifras también lo
            son.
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
              Bono IA estatal: anunciado para 2027, todavía sin convocatoria ni requisitos publicados.
            </li>
            <li>
              Las de tu comunidad: cambian de una a otra y algunas son solo para ciertos sectores. Por eso
              preguntamos dónde estáis y a qué os dedicáis.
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
