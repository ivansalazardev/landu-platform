import { DatosEstructurados } from '@/components/DatosEstructurados';
import { InfoDatos } from '@/components/InfoDatos';
import { Marco } from '@/components/Marco';
import { PedirAcceso } from '@/components/PedirAcceso';
import { RUTAS } from '@/lib/rutas';
import { publica } from '@/lib/seo';

export const metadata = publica({
  ruta: '/proveedores',
  titulo: 'Retos de empresas para proveedores tecnológicos · Landu',
  descripcion:
    'Consultoras, empresas de software y freelance: accede a retos reales de empresas, prepara tu solución y preséntala. Landu evalúa cada propuesta antes de que llegue al cliente.',
});

const PASOS: [string, string][] = [
  [
    'Pides acceso',
    'Nos cuentas qué sabéis hacer. Lo revisa una persona y, si encaja, recibes por correo un enlace para entrar.',
  ],
  [
    'Lees el reto completo',
    'Qué quiere resolver la empresa, con qué herramientas trabaja, qué límites hay y qué presupuesto maneja. Lo único que no ves es de quién es.',
  ],
  [
    'Preparas tu solución',
    'Con entregas, fechas, precio y condiciones. Si te falta un dato, preguntas dentro de la plataforma y Landu lo traslada.',
  ],
  [
    'Landu la evalúa',
    'Si está bien, se la presenta al cliente. Si le falta algo, te decimos qué y puedes corregirla. Si no encaja, te explicamos por qué.',
  ],
  [
    'El cliente elige',
    'Entonces sabes qué empresa es y tu propuesta se convierte en el acuerdo, sin volver a escribirla.',
  ],
];
const DUDAS: [string, string][] = [
  [
    '¿Por qué no se dice qué empresa es?',
    'Contar un problema interno es delicado, y muchas empresas solo lo hacen si nadie sabe que es suyo. Lo sabrás si el cliente elige tu propuesta.',
  ],
  [
    '¿Qué pasa después de firmar?',
    'Las entregas, las incidencias y las valoraciones se llevan en Landu. Quien mejor trabaja gana la distinción Top Landu: seis valoraciones en un año con una media de 4,4 o más, el 90 % de las entregas a tiempo y ninguna incidencia sin solución por su parte. El cliente la ve cuando compara propuestas.',
  ],
  [
    '¿Y si soy freelance?',
    'También hay retos que buscan a una persona concreta. Cuentas en tu perfil qué sabes hacer y qué casos has resuelto, y te presentas con una prueba corta sobre el problema real, pensada para contestarse en menos de una hora. Landu lee tu prueba antes de pasarla, y el cliente te elige por lo que demuestras. Es trabajo por encargo, no una oferta de empleo.',
  ],
  [
    '¿También para software propio?',
    'Sí. Puedes proponer una cuota mensual, un proyecto o las dos cosas. El cliente compara el coste del primer año de todas las propuestas.',
  ],
];

export default function Page() {
  return (
    <Marco>
      <DatosEstructurados datos={{ '@type': 'WebPage', name: 'Retos de empresas para proveedores tecnológicos' }} />
      <div className="oportunidades para-proveedores">
        <header>
          <div className="ancho">
            <h1>Retos de empresas que buscan a alguien como tú</h1>
            <p className="entrada">
              Para consultoras, empresas de software y freelance. Ves el reto con detalle, preparas tu solución y Landu
              se la presenta al cliente si encaja.
            </p>
            <a className="boton claro" href="#acceso">
              Pedir acceso
            </a>
          </div>
        </header>
        <div className="ancho">
          <section aria-labelledby="como">
            <h2 id="como">Cómo funciona</h2>
            <ol className="camino-alta">
              {PASOS.map(([t, d]) => (
                <li key={t}>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="dudas">
            <h2 id="dudas">Lo que suele preocupar</h2>
            <dl className="preguntas">
              {DUDAS.map(([q, r]) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{r}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section id="acceso" aria-labelledby="pedir">
            <h2 id="pedir">Pide acceso</h2>
            <p className="entrada">
              ¿Ya lo tienes? <a href={RUTAS.entrar}>Entra con tu correo</a>.
            </p>
            <PedirAcceso infoDatos={<InfoDatos para="valorar tu solicitud y responderte" />} />
          </section>
          <section aria-labelledby="publicas">
            <h2 id="publicas">Mientras tanto, licitaciones públicas</h2>
            <p className="entrada">
              Una selección de contratos tecnológicos de organismos de toda España, explicados y sin registro.
            </p>
            <a className="boton" href={RUTAS.licitaciones}>
              Ver licitaciones abiertas
            </a>
          </section>
        </div>
      </div>
    </Marco>
  );
}
