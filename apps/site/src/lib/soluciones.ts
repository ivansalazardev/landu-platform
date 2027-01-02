import type { NombrePlan } from '@landu/contracts';
import type { TipoReto } from '@landu/core';

/** Lo que se ve funcionar en la página del reto. */
export type Muestra =
  | { tipo: 'pasos'; llega: string; mensaje: string; pasos: [quien: string, hace: string][]; duda: string }
  | {
      tipo: 'tabla';
      pestanas: string[];
      columnas: string[];
      filas: string[][];
      remate: [fuerte: string, resto: string];
    }
  | { tipo: 'movil' };

export interface Solucion {
  ruta: NombrePlan;
  /** Dónde más se da. No es una lista cerrada. */
  sector: string;
  /** El problema, como lo diría quien lo tiene. */
  reto: string;
  /** Lo que se construye. */
  solucion: string;
  titulo: string;
  descripcion: string;
  /** Lo primero que se lee: cómo se resuelve. Se tiene que entender sin el resto de la página. */
  respuesta: string;
  senales: string[];
  /** Con esto se calcula lo que cuesta el problema, igual que en la portada. */
  tipo: TipoReto;
  cifras: Record<string, number>;
  /** Trabajo del proveedor, de menos a más. De aquí sale el coste. */
  jornadas: [number, number];
  fases: [que: string, como: string, semanas: number][];
  recibes: string[];
  equipo: [perfil: string, aporta: string][];
  medir: string[];
  preguntas: string[];
  /** Un dato de fuera que se puede comprobar. */
  fuente?: { texto: string; de: string; enlace: string };
  muestra: Muestra;
}

/** Precio de una jornada de un equipo especializado. Estimación de Landu: la página explica la cuenta. */
export const JORNADA = [400, 600] as const;
export const semanas = (s: Solucion) => s.fases.reduce((n, f) => n + f[2], 0);
export const coste = (s: Solucion) => [s.jornadas[0] * JORNADA[0], s.jornadas[1] * JORNADA[1]] as const;
export const rutaSolucion = (s: Solucion) => `/soluciones/${s.ruta}`;

/**
 * Los retos que mejor encajan con las empresas a las que se dirige Landu, contados como planes de proyecto.
 * No cuentan trabajos hechos: ningún texto puede dar a entender que Landu ya los ha resuelto para alguien.
 */
export const SOLUCIONES: Solucion[] = [
  {
    ruta: 'pedidos-por-correo',
    sector: 'Distribución',
    reto: 'Copiamos cada pedido del correo a nuestro programa',
    solucion: 'Agentes de IA que leen los pedidos y los dejan creados',
    titulo: 'Pasar pedidos del correo al ERP con IA: cómo se hace · Landu',
    descripcion:
      'Cómo dejar de copiar a mano los pedidos que llegan por correo, PDF o WhatsApp: qué se construye, en cuántas semanas y qué preguntar al proveedor.',
    respuesta:
      'Se resuelve con un sistema que lee el correo, el PDF o el mensaje, reconoce cliente, referencias y cantidades, los comprueba contra tu programa de gestión y deja el pedido creado. Lo que no está claro pasa a una bandeja y lo decide una persona.',
    senales: [
      'Alguien teclea pedidos que ya estaban escritos en un correo, un PDF o un mensaje.',
      'En los días fuertes salen tarde o con una referencia equivocada.',
      'Cuando falta quien conoce a los clientes, nadie entiende sus pedidos.',
    ],
    tipo: 'tareas',
    cifras: { personas: 4, horasSemana: 8, costeHoraPersona: 24 },
    jornadas: [40, 60],
    fases: [
      [
        'Reunir pedidos reales',
        'Se juntan unos 200 de las últimas semanas, también los raros, y se apunta cómo se resolvió cada uno.',
        1,
      ],
      [
        'Probar con un grupo de clientes',
        'El sistema propone el pedido y una persona lo confirma. Así se mide cuántos acierta.',
        3,
      ],
      ['Conectar con el programa de gestión', 'Comprueba precio, existencias y dirección antes de crear nada.', 2],
      ['Abrirlo al resto', 'Los pedidos claros entran solos. Los dudosos siguen pasando por una persona.', 2],
    ],
    recibes: [
      'Lectura de correos, PDF y mensajes',
      'Pedidos creados en tu programa',
      'Una bandeja con los casos dudosos',
    ],
    equipo: [
      ['Inteligencia artificial', 'Crea los agentes y mide sus aciertos'],
      ['Integración', 'Los conecta a tu programa'],
      ['Administración, de tu empresa', 'Pone las normas'],
    ],
    medir: [
      'Horas a la semana copiando pedidos: de 32 a menos de 8.',
      'Pedidos que entran sin que nadie los toque: al menos 7 de cada 10.',
    ],
    preguntas: [
      '¿Lo habéis conectado ya con nuestro programa de gestión?',
      '¿Qué pasa cuando lee mal un pedido y quién se entera?',
      '¿Cuánto cambia la cuota si entran el doble de pedidos?',
    ],
    fuente: {
      texto:
        'Un caso publicado, ajeno a Landu: García Carrión recibía unos 120 pedidos al día por correo y fax. Según contó en 2016, bajó un 70 % el coste de gestionarlos, con una implantación de unos dos meses.',
      de: 'CIO, 5 de mayo de 2016',
      enlace: 'https://www.cio.com/retail/garcia-carrion-reduce-sus-costes-de-gestion-de-pedidos-en-un-70',
    },
    muestra: {
      tipo: 'pasos',
      llega: 'Correo de un cliente, 9:02',
      mensaje: '«Hola, ¿me mandáis 40 cajas de la A‑12 para el jueves?»',
      pasos: [
        ['Agente que lee', '40 cajas, referencia A-12, para el jueves'],
        ['Agente que comprueba', 'Hay 62 en almacén y el precio es correcto'],
        ['Agente que tramita', 'Pedido 1042 creado y cliente avisado'],
      ],
      duda: 'Si algo no cuadra, se para y pregunta a una persona.',
    },
  },
  {
    ruta: 'albaranes-y-facturas',
    sector: 'Logística y transporte',
    reto: 'Cuadramos a mano pedidos, albaranes y facturas',
    solucion: 'Un sistema que empareja los documentos y avisa de lo que no coincide',
    titulo: 'Cuadrar albaranes y facturas sin hacerlo a mano · Landu',
    descripcion:
      'Cómo emparejar de forma automática pedidos, albaranes firmados y facturas para cobrar antes y ver las diferencias. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve leyendo cada documento al llegar, en papel escaneado, foto o PDF, y emparejándolo con su pedido. Si cantidades, precios y firma coinciden, queda listo para facturar o pagar. Si no, aparece en una lista con la diferencia ya señalada.',
    senales: [
      'Los justificantes vuelven en papel, en fotos sueltas o no vuelven.',
      'Se factura días o semanas después de entregar.',
      'Nadie sabe cuánto se paga o se cobra de menos por diferencias que no se vieron.',
    ],
    tipo: 'tareas',
    cifras: { personas: 3, horasSemana: 12, costeHoraPersona: 23 },
    jornadas: [40, 60],
    fases: [
      [
        'Elegir un tipo de documento',
        'Se empieza por los justificantes de entrega, que son los que retrasan el cobro.',
        1,
      ],
      ['Leer y emparejar', 'Se prueba con los de un mes ya cerrado, del que se sabe el resultado correcto.', 3],
      ['Acordar las normas', 'Qué diferencia se acepta sola y cuál tiene que mirar alguien.', 1],
      ['Conectar con facturación', 'Lo que coincide queda listo para facturar, con su justificante adjunto.', 3],
    ],
    recibes: ['Lectura de albaranes, fotos y PDF', 'Una lista con las diferencias', 'Cada factura con su justificante'],
    equipo: [
      ['Lectura de documentos', 'Reconoce datos y firmas'],
      ['Integración', 'Lo une a pedidos y facturación'],
      ['Finanzas, de tu empresa', 'Decide qué se acepta'],
    ],
    medir: [
      'Días entre entregar y facturar: de varios a uno.',
      'Horas a la semana cotejando documentos: de 36 a menos de 10.',
    ],
    preguntas: [
      '¿Qué hace con una foto movida o un albarán escrito a mano?',
      '¿Dónde se guardan los documentos y durante cuánto tiempo?',
      '¿Podemos cambiar nosotros las normas de lo que se acepta?',
    ],
    fuente: {
      texto:
        'El documento de control del transporte público de mercancías por carretera dentro de España tiene que ser electrónico desde el 5 de octubre de 2026. Conviene que el mismo proyecto lo tenga en cuenta.',
      de: 'Universitat Oberta de Catalunya',
      enlace:
        'https://www.uoc.edu/es/mirada-oberta/economia-empresa/deca-obligatorio-digitalizacion-transporte-mercancias',
    },
    muestra: {
      tipo: 'tabla',
      pestanas: ['Entregas', 'Diferencias', 'Facturas'],
      columnas: ['Entrega', 'Justificante', 'Factura'],
      filas: [
        ['2207', 'Firmado', 'Lista'],
        ['2206', 'Faltan 2 bultos', 'Parada'],
        ['2205', 'Firmado', 'Enviada'],
      ],
      remate: ['Llega la foto del albarán', 'y la factura queda lista con su justificante.'],
    },
  },
  {
    ruta: 'presupuestos-rapidos',
    sector: 'Instalaciones e ingeniería',
    reto: 'Los presupuestos tardan una semana en salir',
    solucion: 'Un preparador de presupuestos con vuestras tarifas y trabajos anteriores',
    titulo: 'Hacer presupuestos técnicos más rápido con IA · Landu',
    descripcion:
      'Cómo preparar presupuestos técnicos más rápido con tus tarifas y trabajos anteriores, sin perder el control del precio. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve con una herramienta que lee la petición del cliente, busca trabajos parecidos, propone partidas con vuestras tarifas y deja un borrador. Un técnico lo revisa, ajusta y envía: el precio lo sigue decidiendo una persona.',
    senales: [
      'Cada oferta se empieza de cero aunque se parezca a otra.',
      'Los técnicos presupuestan cuando pueden, entre obra y obra.',
      'Algunos clientes contestan que ya han contratado a otro.',
    ],
    tipo: 'tareas',
    cifras: { personas: 3, horasSemana: 10, costeHoraPersona: 30 },
    jornadas: [45, 65],
    fases: [
      [
        'Ordenar tarifas y ofertas',
        'Se limpian las tarifas y se reúnen las ofertas de los dos últimos años, ganadas y perdidas.',
        2,
      ],
      [
        'Empezar por lo que más se repite',
        'Un solo tipo de trabajo, para comparar el borrador con lo que habría hecho el técnico.',
        3,
      ],
      ['Ajustar con los técnicos', 'Cada corrección se apunta y mejora las siguientes propuestas.', 2],
      ['Añadir el seguimiento', 'Cada oferta enviada avisa cuándo toca llamar al cliente.', 2],
    ],
    recibes: [
      'Borradores con partidas y precios',
      'Un buscador de trabajos parecidos',
      'Aviso de las ofertas sin respuesta',
    ],
    equipo: [
      ['Inteligencia artificial', 'Lee la petición y propone partidas'],
      ['Desarrollo de software', 'Construye la herramienta'],
      ['Oficina técnica, de tu empresa', 'Valida precios y márgenes'],
    ],
    medir: [
      'Días entre la petición y la oferta: de seis a uno o dos, en los trabajos que más se repiten.',
      'Horas de cada técnico a la semana: de 10 a unas 4.',
    ],
    preguntas: [
      '¿De dónde sale cada precio y cómo lo comprobamos?',
      '¿Nuestras tarifas se usan para entrenar modelos de otros?',
      '¿Quién cambia una tarifa y cuánto tarda en verse?',
    ],
    muestra: {
      tipo: 'pasos',
      llega: 'Petición de un cliente, 11:40',
      mensaje: '«Necesito cambiar la iluminación de dos naves. Os paso el plano.»',
      pasos: [
        ['Lee la petición', 'Dos naves, 84 puntos de luz según el plano'],
        ['Busca trabajos parecidos', 'Encuentra 3 y toma sus partidas'],
        ['Prepara el borrador', '11 partidas con la tarifa de este mes'],
      ],
      duda: 'El técnico lo revisa, ajusta el margen y lo envía.',
    },
  },
  {
    ruta: 'partes-de-trabajo',
    sector: 'Mantenimiento y servicios técnicos',
    reto: 'Los partes se rellenan en papel y luego hay que teclearlos',
    solucion: 'Una aplicación móvil para el equipo que está fuera',
    titulo: 'App de partes de trabajo conectada a facturación · Landu',
    descripcion:
      'Cómo pasar los partes de trabajo del papel al móvil, con foto, firma y sin cobertura, y que lleguen solos a facturación. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve con una aplicación en la que el técnico abre el aviso, apunta horas y material, hace la foto y recoge la firma, aunque no haya cobertura. Al recuperar la conexión, el parte llega a la oficina y prepara la factura.',
    senales: [
      'Los partes llegan a la oficina al final de la semana, y hay que teclearlos.',
      'Hay que llamar al técnico para aclarar la letra o el material.',
      'Se descubre tarde lo que no se apuntó y ya no se cobra.',
    ],
    tipo: 'tareas',
    cifras: { personas: 2, horasSemana: 15, costeHoraPersona: 22 },
    jornadas: [55, 75],
    fases: [
      [
        'Acompañar a dos técnicos',
        'Se ve qué apuntan de verdad y en qué condiciones, antes de dibujar ninguna pantalla.',
        2,
      ],
      ['Probar con un equipo pequeño', 'Cinco técnicos la usan dos semanas, con el papel como respaldo.', 4],
      [
        'Conectar material y facturación',
        'El material sale de la furgoneta correcta y la factura queda lista para revisar.',
        2,
      ],
      ['Formar y quitar el papel', 'Se retira por equipos, cuando cada uno ya se maneja con la aplicación.', 2],
    ],
    recibes: [
      'La aplicación para Android y iPhone',
      'Partes con foto y firma, también sin cobertura',
      'Conexión con tu facturación',
    ],
    equipo: [
      ['Diseño de producto', 'La hace rápida de usar'],
      ['Desarrollo móvil', 'Construye la aplicación'],
      ['Jefatura de equipo, de tu empresa', 'Decide qué datos hacen falta'],
    ],
    medir: [
      'Partes que llegan el mismo día: al menos 9 de cada 10.',
      'Horas a la semana tecleando y aclarando partes: de 30 a menos de 8.',
    ],
    preguntas: [
      '¿Qué pasa con un parte hecho sin cobertura si se apaga el móvil?',
      '¿Habéis valorado una aplicación ya hecha antes que una a medida?',
      '¿Quién la actualiza cuando cambien Android o iPhone?',
    ],
    muestra: { tipo: 'movil' },
  },
  {
    ruta: 'datos-de-varias-sedes',
    sector: 'Comercio y distribución',
    reto: 'Cada sede lleva sus datos y el informe tarda días',
    solucion: 'Un panel único que reúne los datos de todas las sedes',
    titulo: 'Unir los datos de varias sedes en un solo panel · Landu',
    descripcion:
      'Cómo juntar ventas, existencias y márgenes de varias sedes o empresas compradas en un solo panel, sin cambiar todos los programas. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve conectando los programas de cada sede a un almacén de datos común, acordando qué significa cada cifra y enseñándolas en un panel que se actualiza solo. No hace falta cambiar antes todos los programas.',
    senales: [
      'Cada lunes alguien junta hojas de cálculo de varios sitios.',
      'Dos personas llevan a la misma reunión cifras distintas.',
      'Una sede o una empresa comprada trabaja con otro programa.',
    ],
    tipo: 'datos',
    cifras: { personas: 3, horasSemana: 6, costeHoraPersona: 28 },
    jornadas: [35, 55],
    fases: [
      ['Elegir pocas cifras', 'Las cinco o seis con las que se decide. El resto puede esperar.', 1],
      ['Acordar qué significa cada una', 'Por ejemplo, si una venta cuenta al pedir, al entregar o al cobrar.', 1],
      ['Conectar sede a sede', 'Primero la que más vende. Cada una se comprueba contra el informe antiguo.', 3],
      ['Dejar el panel en marcha', 'Con avisos cuando una sede deja de enviar datos o una cifra se dispara.', 2],
    ],
    recibes: [
      'Un panel con las cifras que usáis',
      'Datos que se actualizan solos',
      'Un documento que explica cada cifra',
    ],
    equipo: [
      ['Ingeniería de datos', 'Conecta los programas'],
      ['Análisis de negocio', 'Diseña el panel'],
      ['Dirección, de tu empresa', 'Elige las cifras'],
    ],
    medir: [
      'Horas a la semana preparando el informe: de 18 a unas 2.',
      'Diferencia entre el panel y la contabilidad al cierre: la que se acuerde antes de empezar.',
    ],
    preguntas: [
      '¿Podremos cambiar un informe sin llamaros?',
      '¿Qué se ve en el panel si una sede deja de enviar datos?',
      '¿Cuánto cuesta añadir otra sede?',
    ],
    fuente: {
      texto:
        'El 60,9 % de las empresas de 10 o más empleados usa un ERP, pero solo el 34,3 % analiza datos con su propio personal. Los datos suelen estar: falta juntarlos.',
      de: 'INE, 22 de octubre de 2026',
      enlace: 'https://www.ine.es/dyngs/Prensa/ETICCE20251T2026.htm',
    },
    muestra: {
      tipo: 'tabla',
      pestanas: ['Ventas', 'Existencias', 'Margen'],
      columnas: ['Sede', 'Esta semana', 'Datos'],
      filas: [
        ['Centro', '18.400 €', 'Al día'],
        ['Puerto', '12.950 €', 'Al día'],
        ['Mayor', '41.200 €', 'Al día'],
      ],
      remate: ['Lunes, 8:00', 'Las ventas de todas las sedes, ya juntas y con el mismo criterio.'],
    },
  },
  {
    ruta: 'existencias-y-compras',
    sector: 'Comercio mayorista',
    reto: 'Las existencias no cuadran y compramos a ojo',
    solucion: 'Existencias fiables y una propuesta de compra cada mañana',
    titulo: 'Controlar existencias y prever compras con datos · Landu',
    descripcion:
      'Cómo conseguir que las existencias cuadren entre almacenes y prever qué comprar con las ventas reales. Fases, semanas, coste orientativo y preguntas al proveedor.',
    respuesta:
      'Se resuelve en dos partes. Primero, que cada movimiento quede apuntado al hacerlo, con un lector o el móvil. Después, un cálculo que mira ventas, temporada y plazos de cada proveedor y propone qué comprar. Sin la primera, la segunda falla.',
    senales: [
      'El programa dice que hay y en la estantería no está.',
      'Faltan unas cosas mientras otras llevan un año sin moverse.',
      'Comprar bien depende de la memoria de una persona.',
    ],
    tipo: 'errores',
    cifras: { erroresMes: 30, costeError: 45, horasMes: 40, costeHoraPersona: 25 },
    jornadas: [50, 70],
    fases: [
      ['Contar y corregir', 'Un recuento de las referencias que más se mueven, para partir de un dato bueno.', 2],
      ['Apuntar al mover', 'Entradas, salidas y traspasos se leen en el momento, primero en un almacén.', 3],
      ['Calcular sin comprar', 'Durante un mes se compara la propuesta con lo que habría pedido el equipo.', 4],
      ['Usar la propuesta', 'Compras la revisa cada mañana y la cambia cuando sabe algo que los datos no dicen.', 1],
    ],
    recibes: [
      'Movimientos apuntados con lector o móvil',
      'Existencias de los dos almacenes',
      'Una propuesta de compra diaria',
    ],
    equipo: [
      ['Integración', 'Une almacén y programa de gestión'],
      ['Ciencia de datos', 'Calcula qué hará falta'],
      ['Compras, de tu empresa', 'Decide y corrige'],
    ],
    medir: [
      'Pedidos incompletos al mes: de 30 a menos de 10.',
      'Dinero parado en lo que no se vende: se mide el primer día y cada trimestre.',
    ],
    preguntas: [
      '¿Nuestro programa ya hace esto y no lo usamos?',
      '¿Cómo calcula lo que no se ha vendido nunca?',
      '¿Cómo sabremos si acierta más que nosotros?',
    ],
    muestra: {
      tipo: 'tabla',
      pestanas: ['Comprar hoy', 'Existencias', 'Traspasos'],
      columnas: ['Referencia', 'Quedan', 'Propuesta'],
      filas: [
        ['Cable 2,5', '4 días', 'Pedir 60'],
        ['Caja estanca', '31 días', 'Nada'],
        ['Foco 50 W', '9 días', 'Traer de Norte'],
      ],
      remate: ['Antes de comprar,', 'mira si sobra en el otro almacén.'],
    },
  },
  {
    ruta: 'planificar-produccion',
    sector: 'Fabricación',
    reto: 'Planificamos el trabajo en una hoja de cálculo que solo entiende una persona',
    solucion: 'Un planificador que ordena los trabajos y se rehace cuando algo cambia',
    titulo: 'Planificar la producción sin hojas de cálculo · Landu',
    descripcion:
      'Cómo pasar la planificación de una hoja de cálculo a un planificador conectado con pedidos y materiales. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve con un planificador que toma los pedidos, los materiales y la capacidad de cada puesto y propone el orden de trabajo. Si entra una urgencia o falta material, calcula el plan de nuevo y enseña qué entregas se mueven. La última palabra la tiene quien planifica.',
    senales: [
      'El plan vive en una hoja que entiende una sola persona.',
      'Cada urgencia obliga a rehacerlo y a avisar de palabra.',
      'Se empieza un trabajo y a mitad falta material.',
    ],
    tipo: 'paradas',
    cifras: { paradasMes: 4, horasPorParada: 5, costeHora: 180 },
    jornadas: [55, 75],
    fases: [
      [
        'Escribir las normas',
        'Qué puede ir antes, qué no puede ir junto y cuánto se tarda en cambiar de un trabajo a otro.',
        2,
      ],
      ['Planificar en paralelo', 'Durante un mes se comparan el plan de la hoja y el del sistema.', 4],
      ['Conectar pedidos y materiales', 'Nada entra en el plan si no está lo que hace falta para hacerlo.', 4],
      ['Enseñarlo a todos', 'Cada puesto ve su orden de trabajo en una pantalla, siempre la última versión.', 2],
    ],
    recibes: [
      'Un plan semanal que se rehace solo',
      'Aviso de las entregas en riesgo',
      'Una pantalla por puesto de trabajo',
    ],
    equipo: [
      ['Optimización', 'Convierte las normas en un plan'],
      ['Integración', 'Lo une a pedidos y materiales'],
      ['Quien planifica ahora', 'Aporta lo que no está escrito'],
    ],
    medir: [
      'Paradas al mes por falta de material o de aviso: de cuatro a una.',
      'Entregas en la fecha prometida: se mide antes de empezar y cada mes.',
    ],
    preguntas: [
      '¿Puede una persona cambiar el plan a mano y qué pasa después?',
      '¿Qué hacéis si nuestros tiempos no son buenos?',
      '¿Cuánto tarda en rehacer el plan con una urgencia?',
    ],
    muestra: {
      tipo: 'tabla',
      pestanas: ['Hoy', 'Semana', 'Materiales'],
      columnas: ['Trabajo', 'Empieza', 'Entrega'],
      filas: [
        ['Urgente 88', '10:30', 'Hoy'],
        ['Serie 85', '13:00', 'A tiempo'],
        ['Serie 86', 'Mañana', 'A tiempo'],
      ],
      remate: ['Entra una urgencia', 'y el plan se rehace sin retrasar las otras dos entregas.'],
    },
  },
  {
    ruta: 'reclamaciones-y-trazabilidad',
    sector: 'Alimentación',
    reto: 'Ante una reclamación tardamos días en saber qué pasó',
    solucion: 'El historial completo de cada lote o pedido, en una sola búsqueda',
    titulo: 'Trazabilidad por lote para responder reclamaciones · Landu',
    descripcion:
      'Cómo reunir en una búsqueda el historial de cada lote o pedido para responder a una reclamación en minutos. Fases, semanas y coste orientativo.',
    respuesta:
      'Se resuelve uniendo lo que ya se apunta en compras, trabajo, controles y envíos bajo un mismo número de lote o pedido. Con ese número se ve qué entró, quién lo trabajó, qué controles pasó y a qué clientes llegó.',
    senales: [
      'Controles en papel, entradas en una hoja y envíos en otro programa.',
      'Responder a una reclamación lleva días y varias llamadas.',
      'Por si acaso, se retira más producto del necesario.',
    ],
    tipo: 'errores',
    cifras: { erroresMes: 8, costeError: 220, horasMes: 24, costeHoraPersona: 26 },
    jornadas: [40, 60],
    fases: [
      ['Seguir un lote real', 'De la entrada al cliente, para ver dónde se pierde el rastro.', 1],
      ['Pasar los controles a la tableta', 'Los mismos de ahora, con el lote leído y no escrito.', 3],
      ['Unir los registros', 'Entradas, trabajo, controles y envíos se encuentran por el mismo número.', 3],
      ['Hacer un simulacro', 'Se elige un lote al azar y se mide cuánto se tarda en saber dónde está.', 1],
    ],
    recibes: [
      'Una búsqueda por lote, pedido o cliente',
      'Controles en tableta, con fecha y persona',
      'El informe para el cliente, ya preparado',
    ],
    equipo: [
      ['Integración', 'Une los registros que ya existen'],
      ['Desarrollo de software', 'Construye la búsqueda y los controles'],
      ['Calidad, de tu empresa', 'Dice qué hay que guardar'],
    ],
    medir: [
      'Tiempo en encontrar el origen de un lote: de dos días a menos de una hora.',
      'Producto apartado en cada reclamación: solo el lote afectado.',
    ],
    preguntas: [
      '¿Qué pasa si alguien se equivoca al apuntar un lote?',
      '¿Se puede corregir un registro sin borrar el anterior?',
      '¿Habéis pasado una auditoría con este sistema?',
    ],
    fuente: {
      texto:
        'En alimentación no es opcional: el Reglamento 178/2002 obliga a tener un sistema que identifique a los proveedores y clientes inmediatos.',
      de: 'AESAN',
      enlace: 'https://www.aesan.gob.es/AECOSAN/web/seguridad_alimentaria/detalle/trazabilidad.htm',
    },
    muestra: {
      tipo: 'pasos',
      llega: 'Reclamación de un cliente, 12:15',
      mensaje: '«La caja 7 del lote L-204 ha llegado mal cerrada.»',
      pasos: [
        ['De dónde viene', 'Envasado el martes, en el segundo turno'],
        ['Qué controles pasó', 'Peso correcto y cierre revisado a las 16:10'],
        ['A quién más llegó', '2 clientes y 14 cajas, ya localizadas'],
      ],
      duda: 'Calidad decide qué se retira, con todo a la vista.',
    },
  },
];
