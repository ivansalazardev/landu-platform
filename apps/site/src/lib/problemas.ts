import { NOMBRE_TIPO, type TipoReto } from '@landu/core';

export interface CampoCifra {
  clave: string;
  etiqueta: string;
  unidad: string;
}

export interface ContenidoProblema {
  nombre: string;
  pregunta: string;
  ayudaDescripcion: string;
  campos: CampoCifra[];
  /** Cómo se obtiene el coste, en palabras. */
  calculo: string;
  soluciones: string[];
  preguntas: string[];
}

const HORAS_PERSONAS: CampoCifra[] = [
  { clave: 'personas', etiqueta: 'Personas que dedican tiempo a esto', unidad: 'personas' },
  { clave: 'horasSemana', etiqueta: 'Horas por persona a la semana', unidad: 'h' },
  { clave: 'costeHoraPersona', etiqueta: 'Coste de la hora de cada persona', unidad: '€/h' },
];

export const PROBLEMAS: Record<TipoReto, ContenidoProblema> = {
  tareas: {
    nombre: NOMBRE_TIPO.tareas,
    pregunta: '¿Qué se sigue copiando, revisando o pasando a mano?',
    ayudaDescripcion:
      'Por ejemplo: los pedidos llegan por correo y alguien los copia uno a uno al programa de gestión.',
    campos: HORAS_PERSONAS,
    calculo: 'Personas × horas × coste por hora × 46 semanas',
    soluciones: [
      'Conectar los programas que ya usáis, para que el dato se escriba una sola vez',
      'Lectura automática de correos y documentos, con una persona que confirma los dudosos',
    ],
    preguntas: [
      '¿Con qué versión de nuestro programa de gestión lo habéis conectado ya?',
      '¿Qué ocurre cuando un documento se lee mal?',
      '¿Cuánto cambia el precio si se duplica el volumen?',
      '¿Quién mantiene la conexión cuando uno de los programas se actualice?',
    ],
  },
  ventas: {
    nombre: NOMBRE_TIPO.ventas,
    pregunta: '¿Cuántas ventas se escapan por responder tarde o no hacer seguimiento?',
    ayudaDescripcion: 'Por ejemplo: los presupuestos tardan una semana en salir y nadie llama después.',
    campos: [
      { clave: 'ventasPerdidasMes', etiqueta: 'Ventas que se pierden al mes por esto', unidad: 'ventas' },
      { clave: 'margenVenta', etiqueta: 'Margen que deja cada una', unidad: '€' },
    ],
    calculo: 'Ventas perdidas × margen × 11 meses',
    soluciones: [
      'Un registro común de clientes y presupuestos, con aviso cuando toca llamar',
      'Presupuestos y primeras respuestas preparados de forma automática, que una persona revisa antes de enviar',
    ],
    preguntas: [
      '¿Cuánto tarda el equipo en registrar un contacto o un presupuesto?',
      '¿Quién pasa los clientes que tenemos ahora y cuánto cuesta?',
      '¿Se conecta con nuestro correo, la web y la facturación?',
      'Si dejamos el servicio, ¿cómo nos lleváis los datos?',
    ],
  },
  paradas: {
    nombre: NOMBRE_TIPO.paradas,
    pregunta: '¿Cuántas veces se para el trabajo porque algo falla?',
    ayudaDescripcion: 'Por ejemplo: el sistema de reservas se cae los viernes, o una máquina falla sin avisar.',
    campos: [
      { clave: 'paradasMes', etiqueta: 'Paradas o caídas al mes', unidad: 'veces' },
      { clave: 'horasPorParada', etiqueta: 'Horas que dura cada una', unidad: 'h' },
      { clave: 'costeHora', etiqueta: 'Coste de una hora parada', unidad: '€/h' },
    ],
    calculo: 'Paradas × horas × coste por hora × 11 meses',
    soluciones: [
      'Registro de cada incidencia con su causa, para arreglar primero la que más pesa',
      'Avisos antes de que falle, solo en los sistemas o equipos que detienen el trabajo',
    ],
    preguntas: [
      '¿En cuánto tiempo respondéis y qué ocurre si no cumplís?',
      '¿Con qué datos avisáis de un fallo y cuánto hace falta para fiarse del aviso?',
      '¿Qué seguimos pudiendo hacer si vuestro sistema se cae?',
      '¿Cuánto cuesta en total a tres años, con cuota y soporte?',
    ],
  },
  errores: {
    nombre: NOMBRE_TIPO.errores,
    pregunta: '¿Cuánto cuesta rehacer lo que sale mal y averiguar por qué?',
    ayudaDescripcion: 'Por ejemplo: ante una reclamación, tardamos dos días en saber qué pasó.',
    campos: [
      { clave: 'erroresMes', etiqueta: 'Errores o devoluciones al mes', unidad: 'casos' },
      { clave: 'costeError', etiqueta: 'Coste de cada uno', unidad: '€' },
      { clave: 'horasMes', etiqueta: 'Horas al mes buscando el origen', unidad: 'h' },
      { clave: 'costeHoraPersona', etiqueta: 'Coste de la hora de esa persona', unidad: '€/h' },
    ],
    calculo: '(Casos × coste + horas × coste por hora) × 11 meses',
    soluciones: [
      'Historial de cada pedido o servicio en un solo sitio: quién, cuándo y con qué',
      'Comprobación automática de los errores que se repiten, antes de que lleguen al cliente',
    ],
    preguntas: [
      '¿Podéis probar con casos nuestros antes de firmar?',
      '¿Cuántas veces avisaría el sistema de un error que no lo es?',
      '¿Se conecta con los programas que ya usamos?',
      '¿Quién lo ajusta cuando cambie nuestra forma de trabajar?',
    ],
  },
  datos: {
    nombre: NOMBRE_TIPO.datos,
    pregunta: '¿Cuánto se tarda en saber cómo va el negocio?',
    ayudaDescripcion: 'Por ejemplo: cada lunes juntamos cinco hojas de cálculo para saber qué se ha vendido.',
    campos: HORAS_PERSONAS,
    calculo: 'Personas × horas × coste por hora × 46 semanas',
    soluciones: [
      'Un panel con las pocas cifras que se usan para decidir, que se actualiza solo',
      'Reunir los datos en un sitio y acordar qué significa cada uno, antes de pensar en inteligencia artificial',
    ],
    preguntas: [
      '¿De qué programas sacáis los datos y cada cuánto se actualizan?',
      '¿Quién corrige una cifra que no cuadra?',
      '¿Podremos cambiar un informe sin llamaros?',
      '¿Dónde se guardan los datos y quién puede verlos?',
    ],
  },
  otro: {
    nombre: NOMBRE_TIPO.otro,
    pregunta: 'Una aplicación nueva, inteligencia artificial, seguridad o cualquier otra cosa.',
    ayudaDescripcion:
      'Por ejemplo: queremos que los clientes hagan sus gestiones en línea y no sabemos por dónde empezar.',
    campos: [
      { clave: 'horasMes', etiqueta: 'Horas al mes que os quita', unidad: 'h' },
      { clave: 'costeHoraPersona', etiqueta: 'Coste de la hora', unidad: '€/h' },
      { clave: 'otrosGastosMes', etiqueta: 'Otros gastos al mes que provoca, o 0', unidad: '€' },
    ],
    calculo: '(Horas × coste por hora + otros gastos) × 11 meses',
    // Depende del caso: lo escribe una persona al revisar la hoja.
    soluciones: [],
    preguntas: [
      '¿Habéis resuelto algo parecido? ¿Podemos hablar con ese cliente?',
      '¿Qué entregáis primero y cómo sabremos que funciona?',
      '¿Cuánto cuesta en total a tres años, con cuota y soporte?',
      'Si dejamos el servicio, ¿qué nos llevamos?',
    ],
  },
};

export const SECTORES = [
  ['industria', 'Industria'],
  ['servicios', 'Servicios a empresas'],
  ['comercio', 'Comercio y distribución'],
  ['logistica', 'Logística y transporte'],
  ['construccion', 'Construcción'],
  ['salud', 'Salud'],
  ['turismo', 'Turismo y hostelería'],
  ['otro', 'Otro'],
] as const;

export const PRESUPUESTOS = [
  ['menos_15', 'Menos de 15.000 €'],
  ['15_40', 'Entre 15.000 y 40.000 €'],
  ['40_100', 'Entre 40.000 y 100.000 €'],
  ['mas_100', 'Más de 100.000 €'],
  ['no_se', 'Todavía no lo sé'],
] as const;

export const FECHAS = [
  ['menos_3', 'En menos de 3 meses'],
  ['3_6', 'Entre 3 y 6 meses'],
  ['mas_6', 'Más adelante'],
  ['sin_fecha', 'Sin fecha'],
] as const;

export const PLANTILLAS = [
  ['1_19', 'Menos de 20 personas'],
  ['20_49', 'De 20 a 49'],
  ['50_249', 'De 50 a 249'],
  ['250_mas', '250 o más'],
] as const;

export const PROVINCIAS = [
  'A Coruña',
  'Álava',
  'Albacete',
  'Alicante',
  'Almería',
  'Asturias',
  'Ávila',
  'Badajoz',
  'Barcelona',
  'Bizkaia',
  'Burgos',
  'Cáceres',
  'Cádiz',
  'Cantabria',
  'Castellón',
  'Ceuta',
  'Ciudad Real',
  'Córdoba',
  'Cuenca',
  'Gipuzkoa',
  'Girona',
  'Granada',
  'Guadalajara',
  'Huelva',
  'Huesca',
  'Illes Balears',
  'Jaén',
  'La Rioja',
  'Las Palmas',
  'León',
  'Lleida',
  'Lugo',
  'Madrid',
  'Málaga',
  'Melilla',
  'Murcia',
  'Navarra',
  'Ourense',
  'Palencia',
  'Pontevedra',
  'Salamanca',
  'Santa Cruz de Tenerife',
  'Segovia',
  'Sevilla',
  'Soria',
  'Tarragona',
  'Teruel',
  'Toledo',
  'Valencia',
  'Valladolid',
  'Zamora',
  'Zaragoza',
] as const;

export const TEXTO_REQUISITO = {
  problema: 'Reto concreto',
  coste: 'Coste estimado',
  responsable: 'Quién decide',
  presupuesto: 'Presupuesto posible',
  fecha: 'Fecha para decidir',
} as const;
