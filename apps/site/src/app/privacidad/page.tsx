import { Correo, Legal, Tabla } from '@/components/Legal';
import { publica } from '@/lib/seo';
import { leerTitular } from '@/lib/titular';

export const metadata = publica({
  ruta: '/privacidad',
  titulo: 'Política de privacidad de Landu: qué datos usamos',
  descripcion:
    'Qué datos trata Landu de clientes, proveedores y visitantes, para qué, quién los ve, cuánto se guardan y cómo ejercer tus derechos.',
});

export default async function Page() {
  const t = await leerTitular();
  return (
    <Legal
      titulo="Política de privacidad"
      entrada="Qué datos tuyos tratamos, para qué, quién los ve y cómo pedir que los corrijamos o los borremos."
    >
      <h2>Lo esencial</h2>
      <ul>
        <li>
          <b>Quién trata tus datos:</b> {t.nombre}, titular de Landu.
        </li>
        <li>
          <b>Para qué:</b> responder a tu reto o a tu solicitud, poner en contacto a clientes y proveedores y acompañar
          el proyecto. Con las valoraciones y los plazos calculamos la reputación de empresas y profesionales.
        </li>
        <li>
          <b>No vendemos tus datos</b> ni los usamos para publicidad de terceros.
        </li>
        <li>
          <b>Inteligencia artificial:</b> el asistente y el paso de audio a texto están apagados. Si los encendemos,
          cambiaremos antes esta política.
        </li>
        <li>
          <b>Tus derechos:</b> puedes acceder a tus datos, corregirlos, borrarlos u oponerte escribiendo a <Correo />.
        </li>
      </ul>
      <h2>1. Responsable</h2>
      <p>
        {t.nombre}, NIF {t.nif}, {t.domicilio}. Correo: <Correo />.
      </p>
      <p>
        Cuando una empresa cliente usa Landu para recoger y madurar las ideas de su equipo, esa empresa decide sobre
        esos datos y Landu los trata por encargo suyo. En ese caso, dirígete primero a tu empresa. Landu sí es
        responsable de las cuentas, de la intermediación con proveedores, de las valoraciones y de la seguridad.
      </p>
      <h2>2. Qué datos tratamos</h2>
      <Tabla
        titulo="Qué datos tratamos"
        columnas={['Quién eres', 'Datos']}
        filas={[
          [
            'Envías un reto desde la web',
            'Nombre, empresa, correo, teléfono si lo das, sector, provincia, tamaño, quién decide, presupuesto y lo que cuentas del reto',
          ],
          [
            'Pides un plan de proyecto',
            'Correo, qué plan y fecha. Si nos das permiso para enviarte novedades, cuándo lo diste y con qué texto',
          ],
          [
            'Pides acceso como proveedor',
            'Nombre, empresa, correo, web, provincia, años de experiencia, qué ofreces, habilidades y casos',
          ],
          [
            'Entras en la zona privada',
            'Nombre, correo, empresa, papel en ella, preferencias de avisos, licitaciones guardadas y fechas de acceso',
          ],
          ['Propones ideas en tu empresa', 'Tus ideas, mensajes y archivos, y lo que se decidió sobre ellas'],
          [
            'Te presentas a un reto como profesional',
            'Tu perfil, tus casos, tu propuesta y tus respuestas a la prueba y a las preguntas adicionales',
          ],
          [
            'Trabajas en un proyecto',
            'Acuerdo y quién lo aceptó, entregas, mensajes, incidencias, importes y valoraciones',
          ],
          ['Nos escribes por WhatsApp', 'Tu número, tu nombre de perfil y lo que nos cuentes'],
          [
            'Visitas la web',
            'Dirección IP y datos técnicos de la conexión, solo para atenderla y frenar abusos. No guardamos un registro de visitas',
          ],
        ]}
      />
      <p>
        No incluyas datos de salud, ideología, origen, afiliación sindical u otros especialmente protegidos. Tampoco
        nombres de clientes o compañeros si no hacen falta.
      </p>
      <p>
        Casi todos los datos nos los das tú. También puede dárnoslos tu empresa, cuando te invita o te menciona. Si tu
        empresa activa el acceso por dominio, basta con que pidas entrar con tu correo de trabajo. Los campos opcionales
        están indicados. Los demás son necesarios para atenderte.
      </p>
      <h2>3. Para qué los usamos y con qué base legal</h2>
      <Tabla
        titulo="Para qué los usamos y con qué base legal"
        columnas={['Finalidad', 'Base legal']}
        filas={[
          [
            'Responder a tu reto y preparar la hoja revisada',
            'Pasos previos a un contrato, a petición tuya, o interés legítimo si escribes en nombre de una empresa',
          ],
          ['Enviarte el plan de proyecto que pides', 'Atender tu petición'],
          ['Enviarte novedades de Landu', 'Tu consentimiento, que puedes retirar cuando quieras'],
          [
            'Valorar tu solicitud de acceso',
            'Pasos previos a un contrato, a petición tuya, o interés legítimo si escribes en nombre de una empresa',
          ],
          [
            'Contestarte si nos escribes por WhatsApp',
            'Pasos previos a un contrato, a petición tuya, o interés legítimo en atender lo que nos preguntas',
          ],
          [
            'Dar acceso a la zona privada y prestar el servicio',
            'Contrato contigo o, si actúas por tu empresa, interés legítimo en mantener la relación con ella',
          ],
          [
            'Presentar propuestas y candidatos a un cliente',
            'Pasos previos a un contrato, a petición de quien se presenta',
          ],
          ['Mediar en incidencias', 'Contrato, e interés legítimo en resolver el conflicto'],
          [
            'Calcular la reputación y la distinción Top Landu',
            'Interés legítimo en que clientes y proveedores elijan con información fiable',
          ],
          ['Enviar avisos sobre tus retos, propuestas y proyectos', 'Prestación del servicio'],
          [
            'Avisar a proveedores de retos nuevos que encajan',
            'Prestación del servicio; se puede desactivar en la cuenta',
          ],
          ['Proteger la web y evitar abusos', 'Interés legítimo en la seguridad'],
          ['Cumplir obligaciones fiscales y contables y atender a autoridades', 'Obligación legal'],
        ]}
      />
      <p>
        Solo te enviamos novedades y comunicaciones comerciales si nos das permiso en la página del plan que has pedido.
        Puedes darte de baja en esa misma página o escribiendo a <Correo />. Cada correo de novedades dirá cómo hacerlo.
      </p>
      <h2>4. Quién puede verlos</h2>
      <p>
        <b>Antes de que el cliente elija:</b>
      </p>
      <ul>
        <li>
          Los proveedores ven una ficha del reto sin el nombre de la empresa, su municipio ni sus contactos. Puede
          indicar una zona amplia.
        </li>
        <li>
          El cliente ve las propuestas sin que Landu identifique al proveedor. Si este ha escrito su nombre o su
          contacto en la propuesta, el cliente puede verlo.
        </li>
        <li>
          Una persona de Landu lee las propuestas, las pruebas y los mensajes entre las dos partes, y decide si los
          pasa.
        </li>
        <li>Una persona de Landu abre los archivos del reto y decide cuáles ven los proveedores.</li>
      </ul>
      <p>
        <b>Después de elegir</b>, cada parte sabe quién es la otra, y ambas ven el acuerdo, las entregas, los mensajes y
        las incidencias. Landu consulta el proyecto cuando media, cuando se pide cancelarlo o cuando hace falta para dar
        soporte.
      </p>
      <p>
        <b>Dentro de una empresa cliente</b>, los responsables ven las ideas de su equipo y quién las propuso.
      </p>
      <p>
        <b>Proveedores de servicios</b> que tratan datos por encargo nuestro:
      </p>
      <Tabla
        titulo="Quién puede verlos"
        columnas={['Proveedor', 'Para qué', 'Dónde']}
        filas={[
          ['Amazon Web Services EMEA SARL', 'Alojamiento, base de datos, archivos y copias', 'España'],
          ['Spaceship, Inc. (Spacemail)', 'Enviar y recibir los correos de Landu', 'Estados Unidos: ver apartado 6'],
        ]}
      />
      <p>
        <b>WhatsApp</b> es opcional. Si nos escribes por ahí, lo presta WhatsApp Ireland Limited, del grupo Meta, que
        trata tus datos también por su cuenta, según{' '}
        <a href="https://www.whatsapp.com/legal/privacy-policy-eea">su política de privacidad</a>, y puede llevarlos
        fuera de Europa. Si lo prefieres, escríbenos a <Correo />. No nos mandes por WhatsApp documentos ni datos
        confidenciales.
      </p>
      <p>También podemos comunicar datos a administraciones, juzgados y autoridades cuando la ley obligue.</p>
      <h2>5. Inteligencia artificial</h2>
      <p>
        El asistente de inteligencia artificial y el paso de audio a texto están apagados. Ninguna IA de Landu lee tus
        datos ni lo que escribes. Si los encendemos, cambiaremos antes esta política y te avisaremos.
      </p>
      <h3>Cómo se muestran los retos</h3>
      <p>
        La plataforma compara las palabras de tu perfil con las del reto para mostrar en qué se parecen y ordenar la
        información. Ese cálculo no usa IA ni deja fuera a nadie.
      </p>
      <p>
        Los retos solo se muestran a proveedores que cumplen los criterios que marcó el cliente, como provincia, tipo o
        años de experiencia. Si crees que un criterio se te ha aplicado mal, escríbenos y lo revisará una persona.
      </p>
      <h3>Conexión con Claude o ChatGPT</h3>
      <p>
        Puedes conectar tu propia cuenta de Claude o ChatGPT para proponer ideas. Landu recibe el título y el texto de
        la idea, y devuelve en qué situación están tus ideas. No recibe el resto de tu conversación. Lo que haces en
        esas aplicaciones se rige por sus propias condiciones. Puedes quitar la conexión en tu zona cuando quieras.
      </p>
      <h2>6. Transferencias fuera de Europa</h2>
      <p>
        Los datos de la plataforma se guardan en España. El correo es una excepción: lo presta Spaceship, Inc., que
        trata datos en Estados Unidos. Por él pasan nuestros avisos, lo que nos escribes a <Correo /> y una copia de lo
        que envías en los formularios públicos. Su contrato de tratamiento de datos incluye las cláusulas contractuales
        tipo aprobadas por la Comisión Europea.
      </p>
      <p>
        Puedes pedirnos una copia de estas garantías en <Correo />.
      </p>
      <h2>7. Cuánto tiempo los guardamos</h2>
      <Tabla
        titulo="Cuánto tiempo los guardamos"
        columnas={['Datos', 'Plazo']}
        filas={[
          [
            'Retos de la web que no siguen adelante',
            '12 meses desde que llegan o desde la última vez que los revisamos',
          ],
          ['Conversaciones de WhatsApp que no siguen adelante', '12 meses desde el último mensaje'],
          ['Correo para recibir un plan, sin permiso para novedades', '30 días'],
          [
            'Correo para recibir novedades',
            'Hasta que te das de baja, y como mucho 12 meses desde que diste el permiso',
          ],
          ['Solicitudes de acceso rechazadas', '6 meses'],
          [
            'Propuestas y pruebas no elegidas, con sus mensajes',
            '12 meses desde que se elige otra o se cierra el reto',
          ],
          ['Cuenta, ideas y archivos', 'Mientras la empresa use Landu y 3 meses después'],
          ['Acuerdos, entregas, incidencias, mensajes y pagos autorizados', '6 años desde que termina el proyecto'],
          ['Valoraciones', 'Cuentan durante un año para la nota; se conservan con el proyecto'],
          ['Enlaces para entrar y sesión', 'El enlace vale 7 días; la sesión, 14'],
          ['Invitaciones por el dominio de tu empresa que no se abren', '30 días'],
          ['Copia en la plataforma de los avisos que te enviamos', '30 días'],
          ['Registros técnicos', 'Los de errores se sustituyen al llenarse su espacio. No hay registro de visitas'],
          ['Copias de seguridad', 'Lo que borramos puede seguir en las copias hasta 40 días, y los archivos, 30'],
        ]}
      />
      <p>
        Cuando un plazo termina o pides el borrado, bloqueamos lo que la ley nos obligue a conservar. Solo lo podrán ver
        jueces, fiscales y administraciones competentes. Después se destruye.
      </p>
      <h2>8. Tus derechos</h2>
      <p>
        <b>Derecho a oponerte.</b> Puedes oponerte en cualquier momento, por motivos relacionados con tu situación, a lo
        que hacemos por interés legítimo, como calcular la reputación. Dejaremos de hacerlo salvo que tengamos motivos
        imperiosos o lo necesitemos para una reclamación.
      </p>
      <p>
        También puedes pedir el acceso a tus datos, su corrección o borrado, que limitemos su uso, o recibirlos en un
        formato que puedas llevarte. Si nos has dado un consentimiento, puedes retirarlo cuando quieras.
      </p>
      <p>
        Escribe a <Correo /> desde el correo con el que entras y dinos qué derecho quieres ejercer. Solo pediremos más
        datos si hay dudas razonables sobre quién eres. Respondemos en un mes como máximo. Si la petición es compleja,
        podemos ampliarlo dos meses más, y te lo diríamos dentro del primero.
      </p>
      <p>
        Si no te convence la respuesta, puedes reclamar ante la Agencia Española de Protección de Datos en{' '}
        <a href="https://www.aepd.es">www.aepd.es</a>.
      </p>
      <h2>9. Seguridad</h2>
      <p>
        Se entra con un enlace personal de un solo uso, sin contraseña. De los enlaces y las sesiones solo guardamos una
        huella que no permite recuperarlos. Cada empresa ve únicamente lo que le corresponde. La conexión, los discos,
        los archivos y las copias van cifrados.
      </p>
      <p>Ninguna medida es infalible. Si hubiera un incidente con riesgo alto para ti, te lo diríamos.</p>
      <h2>10. Cookies y almacenamiento del navegador</h2>
      <p>
        Landu no usa cookies de publicidad ni de análisis. Solo guarda lo necesario para lo que pides, y por eso no
        mostramos un aviso para aceptar cookies.
      </p>
      <Tabla
        titulo="Cookies y almacenamiento del navegador"
        columnas={['Nombre', 'Tipo', 'Para qué', 'Duración']}
        filas={[
          [<code>landu_zona</code>, 'Cookie propia', 'Mantener abierta tu sesión', '14 días o hasta salir'],
          [
            <code>landu-reto-borrador</code>,
            'Pestaña',
            'No perder el reto que estás escribiendo',
            'Hasta enviarlo o cerrar la pestaña',
          ],
          [
            <code>landu-prueba-…</code>,
            'Pestaña',
            'No perder las respuestas de una prueba',
            'Hasta enviarlas, salir o cerrar la pestaña',
          ],
          [<code>landu-conectar</code>, 'Navegador', 'Terminar la conexión con Claude o ChatGPT', '1 hora de validez'],
          [<code>landu-menu</code>, 'Navegador', 'Recordar si el menú está comprimido', 'Hasta que lo borres'],
          [
            <code>landu-top-visto-…</code>,
            'Navegador',
            'Avisar una vez de que tu empresa pasa a ser Top Landu',
            'Hasta que lo borres',
          ],
        ]}
      />
      <p>
        Puedes borrarlo todo desde los ajustes de tu navegador. Si borras la cookie de sesión, tendrás que volver a
        entrar.
      </p>
      <h2>11. Menores</h2>
      <p>Landu es para empresas y profesionales. No está dirigida a menores de 18 años.</p>
      <h2>12. Cambios</h2>
      <p>
        Si cambiamos algo importante, avisaremos por correo a quien tenga cuenta antes de que se aplique. Aquí figurará
        siempre la fecha de la última versión.
      </p>
      <p>
        Cuando se constituya la sociedad que gestionará Landu, pasará a ser la responsable de estos datos, para los
        mismos fines. Avisaremos por correo a quien tenga cuenta y cambiaremos los datos del apartado 1.
      </p>
    </Legal>
  );
}
