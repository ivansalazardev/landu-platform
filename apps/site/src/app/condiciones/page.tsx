import { CONDICIONES_VERSION } from '@landu/contracts';
import { Correo, Legal, Tabla } from '@/components/Legal';
import { RUTAS } from '@/lib/rutas';
import { publica } from '@/lib/seo';
import { leerTitular } from '@/lib/titular';

export const metadata = publica({
  ruta: '/condiciones',
  titulo: 'Condiciones de uso de Landu para empresas y proveedores',
  descripcion:
    'Cómo funciona Landu como intermediario: retos, propuestas, acuerdos, pagos directos entre las partes, incidencias, comisión y responsabilidad.',
});

export default async function Page() {
  const t = await leerTitular();
  return (
    <Legal
      fecha={CONDICIONES_VERSION}
      titulo="Condiciones de uso"
      entrada="Landu pone en contacto a empresas y proveedores. El contrato y el pago son entre ellos. Aquí está qué hace cada parte."
    >
      <h2>1. Quiénes somos y a quién se aplican</h2>
      <p>
        Landu es un servicio de {t.nombre}, NIF {t.nif}, {t.domicilio}, <Correo />.
      </p>
      <p>
        Estas condiciones regulan el uso de la zona privada por empresas y profesionales. No están pensadas para
        consumidores. Quien las acepta por una empresa declara que puede hacerlo.
      </p>
      <p>
        Las acepta de forma expresa un responsable de cada empresa antes de usar la zona privada, y le enviamos un
        correo que lo confirma. Leerlas aquí no obliga a nada. Se pueden guardar e imprimir.
      </p>
      <h2>2. Qué hace Landu y qué no</h2>
      <p>
        Landu ayuda al cliente a definir su reto, lo presenta sin decir de quién es, evalúa las propuestas y ofrece
        herramientas para seguir el proyecto. También media cuando hay una incidencia.
      </p>
      <p>
        <b>Landu es intermediario.</b> No es parte del contrato entre cliente y proveedor, no presta el trabajo
        contratado, no actúa en nombre de ninguno y no garantiza su resultado. Tampoco garantiza que un reto reciba
        propuestas ni que un proveedor consiga encargos.
      </p>
      <p>Landu puede no admitir un reto, una propuesta o una solicitud de acceso. Explicará el motivo.</p>
      <h2>3. Tu cuenta</h2>
      <ul>
        <li>Se entra con un enlace personal que llega a tu correo. No lo reenvíes.</li>
        <li>
          Los responsables de cada empresa cliente deciden quién entra y qué puede hacer, y responden del uso que haga
          su equipo.
        </li>
        <li>Los datos deben ser verdaderos y estar al día.</li>
        <li>Si alguien usa tu cuenta sin permiso, avísanos cuanto antes.</li>
      </ul>
      <h2>4. Retos y anonimato</h2>
      <ol>
        <li>El cliente describe el reto. Landu prepara una ficha sin su nombre y el cliente la revisa y la publica.</li>
        <li>La ven los proveedores que cumplen los criterios elegidos o los invitados.</li>
        <li>Hasta que el cliente elige, las preguntas pasan por Landu, que lee cada mensaje antes de pasarlo.</li>
        <li>Al elegir una propuesta, cada parte sabe quién es la otra.</li>
      </ol>
      <p>
        Landu revisa las fichas, los mensajes y los archivos para proteger la identidad del cliente. Aun así, no puede
        garantizar que nadie la deduzca. El proveedor no debe intentar averiguarla ni contactar con el cliente por su
        cuenta antes de ser elegido.
      </p>
      <p>El cliente puede cerrar un reto sin elegir a nadie.</p>
      <h2>5. Propuestas</h2>
      <p>
        El proveedor indica solución, entregas, fechas, precio, cuota si la hay y condiciones. Debe poder cumplir lo que
        ofrece y tener las autorizaciones y seguros que exija el trabajo. Los precios se entienden sin impuestos, salvo
        que la propuesta diga otra cosa.
      </p>
      <p>
        Landu presenta, devuelve para corregir o descarta cada propuesta y explica por qué. Lo hace según la información
        recibida; no certifica la solvencia ni la capacidad del proveedor. Los casos y habilidades del perfil los
        declara el propio proveedor.
      </p>
      <p>Preparar una propuesta es gratis y no da derecho a cobrar si no se elige.</p>
      <h2>6. Profesionales que se presentan a un reto</h2>
      <p>Algunos retos buscan a una persona concreta para un encargo como freelance. No son ofertas de empleo.</p>
      <ul>
        <li>La prueba es corta, sirve solo para valorar a quien se presenta y no se paga.</li>
        <li>Las respuestas deben ser propias.</li>
        <li>El cliente no puede usar lo que contesten los candidatos no elegidos.</li>
        <li>
          Ninguna IA puntúa, ordena ni descarta. Si algún día hace preguntas adicionales, la pantalla lo dirá antes.
        </li>
        <li>El cliente ve la prueba sin que Landu diga quién es el candidato, y decide él.</li>
      </ul>
      <p>
        Landu no busca trabajadores en plantilla ni actúa como agencia de colocación. Cliente y profesional deben
        organizar el encargo de forma que sea realmente autónomo: el profesional decide cómo y cuándo trabaja, con sus
        propios medios. Si en la práctica hay una relación laboral, se aplicará la ley laboral, digan lo que digan estas
        condiciones.
      </p>
      <h2>7. El acuerdo</h2>
      <p>
        La propuesta elegida se convierte en el acuerdo, con sus entregas, importes, fechas y criterios. Cada parte lo
        lee y puede pedir cambios antes de aceptarlo. El contrato nace cuando lo aceptan las dos en Landu. Se hace en
        español.
      </p>
      <p>
        Landu guarda el acuerdo, quién lo aceptó y cuándo, y las dos partes pueden consultarlo en su zona. Como ninguna
        es consumidora, acuerdan que esa constancia basta como confirmación del contrato.
      </p>
      <p>
        Las partes pueden firmar además su propio contrato. Si se contradicen, manda el que ellas digan y, si no dicen
        nada, el acuerdo aceptado en Landu en lo que se refiere a entregas, importes y plazos.
      </p>
      <p>Antes de aceptar, el cliente debe comprobar si firmar puede hacerle perder una ayuda pública.</p>
      <h2>8. Entregas y pagos</h2>
      <ol>
        <li>El proveedor envía la entrega y explica cómo cumple cada criterio.</li>
        <li>El cliente la revisa en 5 días laborables. La aprueba o pide cambios con un motivo.</li>
        <li>Al aprobarla, reconoce que cumple lo acordado y autoriza su pago.</li>
      </ol>
      <p>
        Si el cliente no contesta, la entrega <b>no</b> queda aprobada de forma automática. El retraso queda registrado,
        afecta a su reputación y amplía el plazo del proveedor.
      </p>
      <p>
        <b>El silencio no retrasa el cobro.</b> Si a los 30 días naturales de recibir la entrega el cliente no la ha
        aprobado ni ha pedido cambios con un motivo, el plazo de pago empieza a contar, aunque en Landu siga pendiente.
        El cliente conserva su derecho a reclamar por defectos.
      </p>
      <p>
        <b>Landu no cobra, guarda ni transfiere el dinero del proyecto.</b> El proveedor factura al cliente y este le
        paga directamente, en los 30 días naturales siguientes a la aprobación. Las partes pueden pactar otro plazo, que
        nunca pasará de 60 días naturales. Si el cliente se retrasa, debe los intereses y los costes de cobro que fija
        la ley contra la morosidad.
      </p>
      <p>«Autorizado» en la pantalla de pagos significa que la entrega está aprobada, no que se haya pagado.</p>
      <h2>9. Incidencias y mediación de Landu</h2>
      <p>
        Cualquiera de las partes puede abrir una incidencia. La otra tiene 2 días laborables para contestar, o 4 horas
        laborables si es urgente. Mientras siga abierta una incidencia del cliente sobre una entrega, esa entrega no se
        puede aprobar.
      </p>
      <p>
        Si no se arregla, se puede pedir a Landu que medie. Una persona lee el caso y propone una salida, que solo vale
        si la aceptan las dos partes. Si no hay acuerdo, Landu cierra la incidencia, explica por qué y puede atribuirla
        a una de ellas <b>a efectos de reputación</b>.
      </p>
      <p>
        Esta ayuda no es un arbitraje ni una mediación de las reguladas por la Ley 5/2012. No obliga a nadie, no
        sustituye a los tribunales y no impide reclamar. Tampoco acredita por sí sola el intento de negociación que la
        ley exige antes de demandar.
      </p>
      <p>
        <b>Cómo se cuentan los plazos:</b> los días laborables van de lunes a viernes, y las horas, de 9 a 18 en horario
        peninsular. No se descuentan los festivos.
      </p>
      <h2>10. Cancelar un proyecto</h2>
      <p>
        Antes de que las dos partes acepten el acuerdo, basta con que una lo cancele. Después, lo pide una y debe
        aceptarlo la otra. Primero hay que aprobar o devolver las entregas pendientes de revisar.
      </p>
      <p>
        Las entregas aprobadas se pagan. Esto no quita a ninguna parte el derecho a resolver el contrato por
        incumplimiento según la ley.
      </p>
      <h2>11. Valoraciones y Top Landu</h2>
      <p>
        Al terminar, cada parte puntúa a la otra. Las notas se ven cuando han valorado las dos o cuando pasan 14 días
        desde la primera. La nota media se enseña a partir de tres valoraciones y tiene en cuenta el último año.
      </p>
      <p>
        Es <b>Top Landu</b> quien reúne a la vez, en el último año: 6 valoraciones o más, una media de 4,4 o más, un 90
        % a tiempo y ninguna incidencia sin solución que se le haya atribuido. Pagar no mejora la nota ni da la
        distinción.
      </p>
      <p>
        Las valoraciones deben ser sinceras y respetuosas y basarse en el proyecto. Quien crea que una es falsa u
        ofensiva, o que una incidencia se le ha atribuido mal, puede pedir que la revise una persona en <Correo />.
      </p>
      <h2>12. Contenidos y archivos</h2>
      <p>
        Cada parte sigue siendo dueña de lo que sube y declara que puede compartirlo. Da permiso a Landu para guardarlo,
        adaptarlo y enseñarlo a quien corresponda, solo para prestar el servicio.
      </p>
      <p>
        No se puede subir contenido ilícito, programas dañinos, secretos ajenos ni datos personales que no hagan falta.
        Un antivirus revisa cada archivo y rechaza los que parecen dañinos. No lo detecta todo: ten cuidado con lo que
        descargues.
      </p>
      <p>
        Aparte del antivirus, lo que se revisa lo revisa una persona de Landu: las fichas, las propuestas, los archivos
        y los mensajes anteriores a la elección. Puede no pasarlos, pedir cambios o retirarlos si incumplen estas
        condiciones o la ley.
      </p>
      <p>
        Cualquiera puede avisar de un contenido ilícito en <Correo />. Si retiramos contenido o limitamos una cuenta,
        explicaremos qué hemos hecho, los hechos, la regla en que nos basamos y cómo recurrir. Para pedir que otra vez
        lo mire una persona, basta con contestar a ese correo. Siempre queda la vía judicial.
      </p>
      <h2>13. Confidencialidad</h2>
      <p>
        La información de un reto, una propuesta o un proyecto solo se puede usar para valorarlo o ejecutarlo. No se
        puede compartir con terceros, salvo empleados y asesores que la necesiten y estén obligados a guardarla.
      </p>
      <p>
        Esta obligación dura 3 años desde que termina el reto o el proyecto y, para los secretos empresariales, mientras
        lo sean. No alcanza a lo que ya era público, ya se conocía de forma lícita o deba entregarse por ley.
      </p>
      <h2>14. Propiedad intelectual del trabajo</h2>
      <p>Decide el acuerdo entre cliente y proveedor. Si no dice nada, se aplica lo siguiente:</p>
      <ul>
        <li>
          El proveedor conserva sus programas y materiales anteriores, y el cliente puede usarlos en lo necesario para
          aprovechar el resultado.
        </li>
        <li>
          Al pagarse cada entrega, el proveedor cede al cliente en exclusiva los derechos de explotación de lo hecho a
          medida, incluido el código fuente. La cesión vale para todo el mundo, por toda la duración de los derechos, e
          incluye reproducirlo, modificarlo, distribuirlo, comunicarlo al público y cederlo a otros. El software libre y
          los componentes de terceros siguen con su licencia, y el proveedor dice cuáles ha usado.
        </li>
        <li>El software que se contrata por cuota se usa según su propia licencia.</li>
        <li>Las propuestas no elegidas siguen siendo de quien las hizo.</li>
      </ul>
      <h2>15. Inteligencia artificial</h2>
      <p>
        El asistente de inteligencia artificial está apagado. Cuando se encienda, ten en cuenta que puede equivocarse.
        Comprueba sus datos y sus textos antes de usarlos o enviarlos: el responsable de lo que envías eres tú. No
        ofrece asesoramiento legal ni fiscal. Cada empresa tiene un número máximo de preguntas al día.
      </p>
      <p>
        Qué datos recibe y cuánto se conservan está en la <a href={RUTAS.privacidad}>política de privacidad</a>. Si
        conectas tu cuenta de Claude o ChatGPT, se aplican además las condiciones de esos servicios.
      </p>
      <h2>16. Precio de Landu</h2>
      <p>
        Landu cobra una comisión al proveedor por los proyectos que consigue aquí. Se la comunica por escrito, con su
        importe o porcentaje, antes de que acepte el acuerdo, y solo la debe si la ha aceptado.
      </p>
      <p>
        Landu factura la comisión aparte, con sus impuestos. No la descuenta del dinero del proyecto, que no pasa por
        Landu.
      </p>
      <p>Ningún precio se aplicará sin que quien deba pagarlo lo haya aceptado antes.</p>
      <h2>17. Responsabilidad</h2>
      <p>
        Cada parte responde de lo que promete y de lo que hace. Landu responde de sus propios servicios, pero no de los
        incumplimientos del cliente o del proveedor.
      </p>
      <p>
        Salvo dolo, negligencia grave u otros casos que la ley no permita limitar, la responsabilidad de Landu ante cada
        empresa se limita a lo que esa empresa haya pagado a Landu en los últimos 12 meses, con un mínimo de 1.000 €.
      </p>
      <p>Landu puede interrumpir el servicio por mantenimiento o por causas ajenas. Avisará con tiempo cuando pueda.</p>
      <h2>18. Suspensión y baja</h2>
      <p>
        Puedes dejar Landu cuando quieras escribiendo a <Correo />. Los proyectos en marcha siguen obligando a sus
        partes. Antes de cerrar la cuenta puedes pedir una copia de tus datos.
      </p>
      <p>
        Landu puede suspender una cuenta por incumplimientos graves o repetidos, por seguridad o porque lo ordene una
        autoridad. Avisará con 15 días y explicará el motivo, salvo que haya urgencia. La empresa podrá contestar y
        pedir que lo revise una persona.
      </p>
      <h2>19. Cambios en estas condiciones</h2>
      <p>
        Avisaremos por correo con al menos 15 días. Quien no esté de acuerdo puede darse de baja antes. Los acuerdos ya
        aceptados se rigen por las condiciones que había al aceptarlos.
      </p>
      <p>
        Hoy el titular de Landu es una persona física. Al aceptar estas condiciones, consientes que las ceda a la
        sociedad que constituya para gestionar el servicio, que asumirá todas sus obligaciones contigo. Te avisará por
        correo con 15 días, y si no estás de acuerdo puedes darte de baja.
      </p>
      <h2>20. Contacto, ley y tribunales</h2>
      <p>
        Para dudas y reclamaciones, escribe a <Correo />. Respondemos en 10 días laborables. Antes de demandar, quien
        reclama propondrá a la otra parte negociar, por escrito y de forma que conste que lo ha recibido. Si en 30 días
        naturales no hay respuesta o acuerdo, podrá ir a juicio. Esto no impide pedir medidas urgentes.
      </p>
      <p>
        Se aplica la ley española y son competentes los tribunales que correspondan según la ley. Las condiciones y los
        contratos se hacen en español.
      </p>
      <h2>Anexo. Datos que Landu trata por encargo del cliente</h2>
      <p>
        Se aplica cuando la empresa cliente usa Landu para gestionar las ideas, los mensajes y los archivos de su
        equipo.
      </p>
      <Tabla
        titulo="Datos que Landu trata por encargo del cliente"
        columnas={['Punto', 'Qué se acuerda']}
        filas={[
          [
            'Objeto y duración',
            'Alojar, ordenar y mostrar ese contenido para que la empresa recoja y madure ideas, mientras use Landu',
          ],
          ['Personas', 'Empleados y colaboradores del cliente, y quien aparezca en sus textos o archivos'],
          ['Datos', 'Identificación, correo de trabajo, ideas, mensajes y archivos'],
          [
            'Instrucciones',
            'Landu solo los trata para prestar el servicio y según lo que pida el cliente por escrito o desde la plataforma, también para las transferencias. Si cree que una instrucción incumple la ley, le avisa enseguida',
          ],
          ['Confidencialidad', 'Solo accede el personal que lo necesita y está obligado a guardar secreto'],
          ['Seguridad', 'Acceso por empresa y papel, enlaces de un solo uso, conexión cifrada y copias de seguridad'],
          [
            'Subencargados',
            'Los que figuran en la política de privacidad. Landu avisará de los cambios con 15 días y el cliente podrá oponerse. Landu les exige las mismas obligaciones y responde ante el cliente si las incumplen',
          ],
          ['Transferencias', 'Solo con una garantía válida, como las cláusulas contractuales tipo'],
          [
            'Ayuda',
            'Landu colabora con los derechos de las personas, las evaluaciones de impacto y las consultas a la autoridad',
          ],
          ['Brechas', 'Aviso al cliente sin demora indebida y, si es posible, en 48 horas desde que Landu lo sepa'],
          ['Al terminar', 'Devolución o borrado, a elección del cliente, salvo lo que la ley obligue a conservar'],
          [
            'Control',
            'Landu entrega la información necesaria para demostrar que cumple y permite auditorías razonables',
          ],
        ]}
      />
    </Legal>
  );
}
