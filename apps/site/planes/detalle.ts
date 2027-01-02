import type { NombrePlan } from '@landu/contracts';

/** Lo que el plan en PDF cuenta de más. Lo común está en `soluciones.ts` y aquí no se repite. */
export interface Detalle {
  /** Qué hay que tener antes de pedir precio. */
  preparar: string[];
  /** Con qué se cierra cada fase. En el mismo orden que las fases. */
  entregas: string[];
  /** Qué pone la empresa en cada fase, en el mismo orden. */
  tuParte: string[];
  riesgos: [que: string, hacer: string][];
  /** Cómo suena una buena respuesta a cada pregunta, en el mismo orden. */
  respuestas: string[];
  /** Cuándo no hace falta este proyecto. */
  antes: string;
}

export const DETALLES: Record<NombrePlan, Detalle> = {
  'pedidos-por-correo': {
    antes:
      'Si unos pocos clientes hacen la mayoría de los pedidos, prueba antes a recibirlos en un formato fijo o por un enlace entre programas. Cuesta menos y no hay nada que interpretar.',
    preparar: [
      'Qué programa de gestión usáis, en qué versión y quién os da soporte.',
      'Cuántos pedidos entran a la semana y cuántos por cada vía.',
      'Unos 200 pedidos reales con el resultado correcto al lado.',
      'Qué hacéis hoy cuando falta una referencia o el precio no coincide.',
    ],
    entregas: [
      'Un juego de pedidos de prueba, con su resultado correcto, aceptado por administración.',
      'Informe de aciertos con pedidos reales: cuántos propone bien, cuántos duda y cuántos falla.',
      'Pedidos creados en el programa de gestión, primero en un entorno de pruebas.',
      'Todos los clientes dentro, bandeja de dudas en uso y manual de dos páginas.',
    ],
    tuParte: [
      'Una persona de administración, medio día a la semana, que sepa cómo pide cada cliente.',
      'Confirmar a diario las propuestas y apuntar por qué se corrige cada una.',
      'Dar acceso al programa de gestión y avisar a quien os lo mantiene.',
      'Decidir desde qué porcentaje de seguridad entra un pedido sin revisar.',
    ],
    riesgos: [
      [
        'Lee bien la cantidad y mal la referencia',
        'Comparar siempre con lo que ese cliente suele pedir y parar lo que se salga.',
      ],
      [
        'El programa de gestión no deja crear pedidos desde fuera',
        'Comprobarlo en la primera semana, antes de construir nada más.',
      ],
      [
        'El equipo lo revisa todo otra vez por desconfianza',
        'Enseñar cada semana los aciertos y quitar la revisión por grupos de clientes.',
      ],
    ],
    respuestas: [
      'Nombra la versión, enseña el pedido creado y te deja hablar con quien lo usa.',
      'El pedido dudoso se para solo, llega a una persona y queda apuntado qué se corrigió.',
      'Te da el precio por tramos y por escrito, también el de pasarse.',
    ],
  },
  'albaranes-y-facturas': {
    antes:
      'Si el problema es solo que los conductores no devuelven el papel, empieza por que lo fotografíen al entregar. A veces con eso basta para facturar a tiempo.',
    preparar: [
      'Un mes completo de documentos ya cuadrados, con sus diferencias.',
      'Cuántos días pasan hoy entre entregar y facturar.',
      'Qué diferencias dais por buenas y hasta qué importe.',
      'Cómo lleváis el documento de control electrónico y con qué programa.',
    ],
    entregas: [
      'Lista de tipos de documento, con cuántos hay de cada uno y por cuál se empieza.',
      'Prueba con el mes cerrado: cuántos empareja bien y qué diferencias encuentra.',
      'Normas escritas y firmadas por finanzas: qué pasa solo y qué se revisa.',
      'Facturas listas con su justificante, conectadas a vuestro programa.',
    ],
    tuParte: [
      'Reunir los documentos, también los malos: arrugados, movidos o escritos a mano.',
      'Una persona de administración que diga si cada diferencia es real.',
      'Una reunión con finanzas y tráfico para cerrar las normas.',
      'Acceso al programa de facturación y una semana facturando por las dos vías.',
    ],
    riesgos: [
      ['Fotos que no se leen', 'Avisar al conductor en el momento, cuando todavía puede repetirla.'],
      ['Se aceptan diferencias que no tocaban', 'Empezar con márgenes muy pequeños y ampliarlos con datos.'],
      ['Nadie mira la lista de diferencias', 'Ponerle responsable y plazo, y enseñar el importe parado.'],
    ],
    respuestas: [
      'Te pide los peores documentos que tengas y los prueba antes de darte precio.',
      'En Europa, con un plazo por escrito y una forma de llevártelos todos.',
      'Sí, desde una pantalla, y queda apuntado quién cambió qué.',
    ],
  },
  'presupuestos-rapidos': {
    antes:
      'Si casi todas las ofertas son iguales, una hoja de tarifas bien ordenada o la función de presupuestos de vuestro programa pueden bastar. Pruébalo dos semanas.',
    preparar: [
      'La tarifa vigente y quién la actualiza.',
      'Entre 50 y 100 ofertas anteriores, con su resultado.',
      'Qué tipo de trabajo se presupuesta más veces.',
      'Cuántas ofertas salen al mes y cuántas se ganan.',
    ],
    entregas: [
      'Tarifa limpia y ofertas ordenadas, con las que se dan por buenas.',
      'Borradores de un solo tipo de trabajo, comparados con los que hizo un técnico.',
      'Lista de correcciones aplicadas y borradores que los técnicos aceptan con pocos cambios.',
      'Ofertas enviadas desde la herramienta, con aviso para llamar.',
    ],
    tuParte: [
      'Dos días de oficina técnica para decidir qué ofertas sirven de modelo.',
      'Un técnico que revise cada borrador y diga qué falta.',
      'Una reunión corta a la semana para revisar correcciones.',
      'Decidir quién llama, cuándo y qué se apunta de la respuesta.',
    ],
    riesgos: [
      ['Un precio antiguo llega al cliente', 'Cada partida enseña de dónde sale su precio y de qué fecha es.'],
      [
        'Inventa partidas que nadie ha pedido',
        'Solo puede usar las de vuestra tarifa. Lo demás sale marcado para revisar.',
      ],
      ['Los técnicos no lo usan', 'Empezar por el trabajo que menos les gusta hacer a mano.'],
    ],
    respuestas: [
      'Cada línea lleva a la tarifa o a la oferta de la que sale.',
      'No, y lo pone en el contrato, también para los servicios que use por debajo.',
      'Alguien de tu equipo, en el momento, sin llamar al proveedor.',
    ],
  },
  'partes-de-trabajo': {
    antes:
      'Hay muchas aplicaciones de partes ya hechas. Si una cubre ocho de cada diez cosas que necesitas y se conecta con tu facturación, sale más a cuenta que construir. Lo a medida tiene sentido cuando vuestros partes son muy particulares.',
    preparar: [
      'Un parte en papel de cada tipo, ya rellenado.',
      'Qué móviles lleva el equipo y de quién son.',
      'Con qué programa facturáis y cómo controláis el material.',
      'En qué sitios trabajáis sin cobertura.',
    ],
    entregas: [
      'Pantallas dibujadas y probadas con dos técnicos, antes de programar.',
      'Aplicación en uso con cinco técnicos y lista de lo que ha fallado.',
      'Partes que descuentan material y dejan la factura preparada.',
      'Todo el equipo dentro y el papel retirado.',
    ],
    tuParte: [
      'Dejar que alguien acompañe a dos técnicos una jornada.',
      'Elegir a cinco técnicos, también a uno poco amigo del móvil.',
      'Acceso a facturación y una lista de material al día.',
      'Una persona de referencia por equipo para resolver dudas.',
    ],
    riesgos: [
      [
        'Se pierden partes sin cobertura',
        'Probarlo en modo avión y apagando el móvil a mitad, antes de aceptar la entrega.',
      ],
      ['Piden demasiados datos y nadie los rellena', 'Un parte normal tiene que poder hacerse en dos minutos.'],
      ['El equipo lo vive como un control', 'Contar para qué se usa la ubicación, o no pedirla.'],
    ],
    respuestas: [
      'Se guarda en el móvil según se escribe y se envía solo al volver la conexión. Te lo enseña en modo avión.',
      'Te dice con qué aplicaciones se ha comparado y qué les falta para tu caso.',
      'Hay una cuota de mantenimiento con plazos por escrito.',
    ],
  },
  'datos-de-varias-sedes': {
    antes:
      'Si todas las sedes usan el mismo programa, mira primero qué informes trae. Puede que falte configurarlo, no un proyecto.',
    preparar: [
      'Qué programa usa cada sede y quién puede dar acceso.',
      'El informe que hacéis ahora, aunque sea una hoja de cálculo.',
      'Quién tiene la última palabra cuando dos cifras no coinciden.',
      'Qué decisiones se toman con ese informe y cuáles no se pueden tomar.',
    ],
    entregas: [
      'Lista de cinco o seis cifras, aceptada por dirección.',
      'Documento de una página que explica cómo se calcula cada una.',
      'Datos de todas las sedes, comprobados contra un mes cerrado.',
      'Panel en uso, con avisos y una persona que sabe cambiarlo.',
    ],
    tuParte: [
      'Una reunión con quienes usan el informe. Hay que dejar cifras fuera.',
      'Finanzas y ventas acuerdan qué cuenta como venta y cuándo.',
      'Accesos de solo lectura y un mes cerrado que se dé por bueno.',
      'Dejar de hacer el informe antiguo en una fecha concreta.',
    ],
    riesgos: [
      ['Las cifras no cuadran con contabilidad', 'Acordar antes qué diferencia es normal y quién la explica.'],
      ['Se piden treinta indicadores', 'Cada cifra nueva tiene que decir qué decisión cambia.'],
      ['El mismo cliente tiene dos códigos', 'Hacer una tabla de equivalencias y ponerle responsable.'],
    ],
    respuestas: [
      'Sí, y la formación para hacerlo está incluida en el precio.',
      'Se ve desde cuándo faltan los datos. Nunca enseña una cifra a medias como si fuera buena.',
      'Te da un precio por sede, ya en la oferta.',
    ],
  },
  'existencias-y-compras': {
    antes:
      'Mira si vuestro programa de gestión ya tiene lectura de códigos y punto de pedido sin activar. Activarlo suele costar mucho menos que añadir otro sistema.',
    preparar: [
      'Dos años de ventas por referencia, si los tenéis.',
      'Plazos de entrega y pedido mínimo de los proveedores principales.',
      'Cuántos pedidos salen incompletos al mes y por qué.',
      'El valor de lo que hay en el almacén, por antigüedad.',
    ],
    entregas: [
      'Recuento de las referencias que más se mueven y causa de las diferencias.',
      'Un almacén apuntando cada movimiento, con un recuento de control al final.',
      'Cuatro semanas de propuestas comparadas con lo que se compró de verdad.',
      'Los dos almacenes dentro y la propuesta diaria en uso.',
    ],
    tuParte: [
      'Dos o tres días de recuento con gente del almacén.',
      'Acordar que nada se mueve sin apuntarlo, tampoco con prisa.',
      'Compras apunta por qué cambia cada propuesta.',
      'Un recuento corto cada semana, para que no se vuelva a torcer.',
    ],
    riesgos: [
      [
        'Se calcula sobre existencias equivocadas',
        'No pasar a la tercera fase hasta que el recuento de control salga bien.',
      ],
      ['Una venta excepcional dispara las compras', 'Marcarla para que no cuente, y revisar a mano lo que se sale.'],
      ['Cambia un proveedor y nadie actualiza su plazo', 'Medir los plazos reales con cada entrada.'],
    ],
    respuestas: [
      'Lo mira antes de venderte nada y te dice qué parte ya tienes.',
      'Te dice que no lo sabe, y propone partir de un producto parecido.',
      'Con las semanas en paralelo: se comparan faltas y dinero parado.',
    ],
  },
  'planificar-produccion': {
    antes:
      'Si el plan cambia sobre todo porque falta material, arregla primero las existencias. Un planificador con datos malos solo se equivoca más deprisa.',
    preparar: [
      'La hoja de cálculo de las últimas ocho semanas.',
      'Tiempos de cada trabajo y de cada cambio, aunque sean aproximados.',
      'Cuántas veces al mes se cambia el plan y por qué.',
      'Qué clientes o pedidos pasan siempre delante.',
    ],
    entregas: [
      'Normas escritas y comprobadas con planes de semanas pasadas.',
      'Cuatro semanas con los dos planes, y en qué se diferencian.',
      'Plan que solo incluye trabajos con el material disponible.',
      'Pantallas en cada puesto y la hoja antigua retirada.',
    ],
    tuParte: [
      'Varias mañanas de quien planifica ahora. Es la parte que más se subestima.',
      'Revisar juntos las diferencias una vez a la semana.',
      'Existencias fiables de los materiales principales.',
      'Explicar a cada turno cómo se ve y cómo se avisa de un problema.',
    ],
    riesgos: [
      [
        'Los tiempos apuntados no son los reales',
        'Medir unos días los trabajos que más se repiten y corregir con cada orden.',
      ],
      ['Todo depende de quien hacía la hoja', 'Formar a dos personas desde la segunda fase.'],
      ['El plan cambia tanto que nadie le hace caso', 'Fijar los próximos dos días y mover solo lo que viene después.'],
    ],
    respuestas: [
      'Sí: lo que fija una persona no se toca y el resto se recoloca alrededor.',
      'Empezar con márgenes amplios y ajustarlos con lo que tarda cada orden.',
      'Te lo enseña con tus datos, y es cuestión de minutos.',
    ],
  },
  'reclamaciones-y-trazabilidad': {
    antes:
      'Haz primero el simulacro de la última fase con lo que tenéis hoy. Si encontráis un lote en menos de una hora, el problema es de orden y no de sistema.',
    preparar: [
      'Las últimas cinco reclamaciones y cuánto llevó cada una.',
      'Los modelos de control que usáis en papel.',
      'Qué os exige guardar cada cliente o norma, y cuánto tiempo.',
      'Cómo se numera hoy un lote y dónde se pierde ese número.',
    ],
    entregas: [
      'Dibujo del recorrido de un lote, con los puntos donde se pierde el rastro.',
      'Controles en tableta en una línea o zona, con el lote leído.',
      'Búsqueda que devuelve proveedores, controles y clientes de un lote.',
      'Simulacro cronometrado, con su informe.',
    ],
    tuParte: [
      'Calidad y almacén siguen juntos un lote durante una mañana.',
      'Elegir la zona por la que se empieza y a quién la prueba.',
      'Acceso a compras y a envíos, y un mes de datos para comprobar.',
      'Elegir el lote del simulacro sin avisar a nadie.',
    ],
    riesgos: [
      [
        'Alguien apunta el lote equivocado',
        'Leerlo con la tableta y avisar si no corresponde con lo que se está haciendo.',
      ],
      ['Se mezclan lotes al rellenar', 'Apuntar también la mezcla: dos lotes de entrada, uno de salida.'],
      ['Falta la red en la zona de trabajo', 'Que los controles se guarden en la tableta y se envíen después.'],
    ],
    respuestas: [
      'Se corrige, y se ve quién lo cambió, cuándo y qué ponía antes.',
      'Sí, con las dos versiones guardadas. Nunca se borra la primera.',
      'Te dice cuál, y te deja hablar con la persona de calidad que la pasó.',
    ],
  },
};
