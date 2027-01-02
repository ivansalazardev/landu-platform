import { Correo, Legal } from '@/components/Legal';
import { RUTAS } from '@/lib/rutas';
import { publica } from '@/lib/seo';
import { leerTitular } from '@/lib/titular';

export const metadata = publica({
  ruta: '/aviso-legal',
  titulo: 'Aviso legal de Landu: titular y uso de la web',
  descripcion:
    'Quién está detrás de Landu, cómo contactar y qué valor tienen los cálculos, las licitaciones y las ayudas que publicamos en la web.',
});

export default async function Page() {
  const t = await leerTitular();
  return (
    <Legal
      titulo="Aviso legal"
      entrada="Quién está detrás de Landu, cómo escribirnos y qué valor tiene lo que lees en esta web."
    >
      <h2>1. Quién está detrás de esta web</h2>
      <p>Landu es el nombre comercial con el que presta sus servicios:</p>
      <ul>
        <li>Titular: {t.nombre}</li>
        <li>NIF: {t.nif}</li>
        <li>Domicilio: {t.domicilio}</li>
        <li>
          Correo: <Correo />
        </li>
        {t.telefono ? <li>Teléfono: {t.telefono}</li> : null}
      </ul>
      <p>
        Este aviso regula el uso de la web landu.ai y de sus páginas. La zona privada de clientes y proveedores tiene
        además sus propias <a href={RUTAS.condiciones}>condiciones de uso</a>.
      </p>
      <h2>2. Qué encontrarás aquí</h2>
      <p>
        Landu ayuda a empresas a definir un reto y a encontrar a quien lo resuelva. En la parte pública puedes calcular
        lo que cuesta un problema, enviarnos un reto, pedir acceso como proveedor y consultar licitaciones públicas.
      </p>
      <p>
        Consultar la web es gratis y no exige registrarse. Enviar un reto o pedir acceso no obliga a contratar nada.
      </p>
      <h2>3. Los cálculos y los ejemplos son orientativos</h2>
      <p>
        El coste anual se calcula con las cifras que escribes tú. Es una estimación, no un presupuesto ni un informe
        económico. Los retos y las hojas de ejemplo están marcados como ejemplo y no corresponden a clientes reales.
      </p>
      <h2>4. Licitaciones públicas</h2>
      <p>
        Los datos de las licitaciones proceden de la Plataforma de Contratación del Sector Público. Origen de los datos:
        Ministerio de Hacienda. Cada ficha indica cuándo cambió el anuncio por última vez y enlaza al original.
      </p>
      <ul>
        <li>Landu no es un organismo público. Ningún organismo participa en esta web, la patrocina ni la apoya.</li>
        <li>Los resúmenes y comentarios de Landu son una ayuda para entender el anuncio y no lo sustituyen.</li>
        <li>
          Puede haber errores o cambios posteriores. Antes de presentar una oferta, comprueba plazos, importes y
          requisitos en el anuncio y en los pliegos oficiales.
        </li>
        <li>Las ofertas se presentan fuera de Landu, por el canal que indique cada organismo.</li>
      </ul>
      <h2>5. Ayudas públicas</h2>
      <p>
        La información sobre ayudas es orientativa e indica la fecha en que se comprobó. No garantiza que tu empresa
        cumpla los requisitos ni que la ayuda siga abierta. Consulta siempre la convocatoria oficial antes de firmar un
        contrato o empezar un proyecto.
      </p>
      <h2>6. Uso de la web</h2>
      <p>Puedes usar la web para informarte y para enviarnos datos verdaderos sobre tu empresa. No está permitido:</p>
      <ul>
        <li>Hacerse pasar por otra persona o empresa.</li>
        <li>Intentar entrar en zonas ajenas, saltarse los límites de uso o estorbar el funcionamiento.</li>
        <li>Enviar programas dañinos o contenido ilícito.</li>
        <li>Intentar averiguar qué empresa hay detrás de un reto anónimo.</li>
      </ul>
      <h2>7. Propiedad intelectual</h2>
      <p>
        Los textos, el diseño, la marca y el programa de Landu son de su titular o se usan con licencia. Puedes enlazar
        la web y citar fragmentos indicando la fuente. Para copiar o reutilizar una parte sustancial hace falta permiso
        por escrito.
      </p>
      <p>
        Esta regla no se aplica a los datos oficiales de las licitaciones, que se rigen por las condiciones de
        reutilización de su fuente. Los vídeos de fondo son de archivo: las personas que salen en ellos no trabajan en
        Landu ni la recomiendan.
      </p>
      <h2>8. Enlaces a otras webs</h2>
      <p>
        Enlazamos a webs oficiales y de terceros que no controlamos. Si un enlace lleva a un contenido ilícito,
        escríbenos y lo retiraremos en cuanto lo comprobemos.
      </p>
      <h2>9. Responsabilidad</h2>
      <p>
        Trabajamos para que la web esté disponible y sea correcta, pero puede haber interrupciones y errores. Landu
        responde de los daños que cause por dolo o negligencia grave y en los demás casos que la ley no permita excluir.
        No responde de decisiones tomadas solo con la información orientativa de los apartados 3, 4 y 5.
      </p>
      <h2>10. Avisar de un contenido ilícito</h2>
      <p>
        Escribe a <Correo /> e indica:
      </p>
      <ul>
        <li>Qué contenido es y en qué dirección exacta está.</li>
        <li>Por qué crees que es ilícito.</li>
        <li>Tu nombre y tu correo.</li>
        <li>Que, hasta donde sabes, lo que cuentas es correcto y completo.</li>
      </ul>
      <p>
        Confirmaremos que lo hemos recibido, lo revisará una persona y te diremos qué decidimos y cómo recurrir. El
        mismo correo es el punto de contacto para las autoridades y para los usuarios. Atendemos en español, y las
        autoridades también pueden escribirnos en inglés.
      </p>
      <h2>11. Ley aplicable</h2>
      <p>Se aplica la ley española. Los conflictos se resuelven en los juzgados que correspondan según la ley.</p>
    </Legal>
  );
}
