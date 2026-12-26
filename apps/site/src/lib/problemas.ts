import type { ProblemaPlanta } from '@landu/core';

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

export const PROBLEMAS: Record<ProblemaPlanta, ContenidoProblema> = {
  produccion: {
    nombre: 'Producción',
    pregunta: '¿Sabéis cuánto ha parado cada máquina y por qué?',
    ayudaDescripcion: 'Por ejemplo: las prensas paran varias veces al día y nadie apunta el motivo.',
    campos: [
      { clave: 'maquinas', etiqueta: 'Máquinas que sufren paradas', unidad: 'máquinas' },
      { clave: 'horasParadaSemana', etiqueta: 'Horas paradas por máquina a la semana', unidad: 'h' },
      { clave: 'costeHora', etiqueta: 'Coste de una hora parada', unidad: '€/h' },
    ],
    calculo: 'Máquinas × horas paradas × coste por hora × 46 semanas',
    soluciones: [
      'Captura automática de paradas en las máquinas que más pesan, con el motivo anotado por quien opera',
      'Panel de turno con las tres causas principales, antes de pensar en un sistema completo de fábrica',
    ],
    preguntas: [
      '¿Qué necesitáis de nuestras máquinas para leer los datos, y qué pasa con las antiguas?',
      '¿Cuánto tarda un operario en anotar una parada?',
      '¿Cuánto cuesta en total a tres años, con cuota y soporte?',
      'Si dejamos el servicio, ¿cómo nos lleváis los datos?',
    ],
  },
  mantenimiento: {
    nombre: 'Mantenimiento',
    pregunta: '¿Cuántas averías os cogen por sorpresa al mes?',
    ayudaDescripcion: 'Por ejemplo: el compresor falla sin avisar y el repuesto tarda tres días.',
    campos: [
      { clave: 'averiasMes', etiqueta: 'Averías imprevistas al mes', unidad: 'averías' },
      { clave: 'horasPorAveria', etiqueta: 'Horas paradas por avería', unidad: 'h' },
      { clave: 'costeHora', etiqueta: 'Coste de una hora parada', unidad: '€/h' },
    ],
    calculo: 'Averías × horas por avería × coste por hora × 11 meses',
    soluciones: [
      'Gestión de mantenimiento sencilla: historial por máquina, preventivo y repuestos críticos',
      'Sensores de vibración o temperatura solo en los equipos cuya parada detiene la línea',
    ],
    preguntas: [
      '¿Con qué datos avisáis de una avería y cuántos meses hacen falta para fiarse del aviso?',
      '¿Funciona desde el móvil y sin cobertura en planta?',
      '¿Quién carga el historial de las máquinas y cuánto tarda?',
      '¿En cuánto tiempo respondéis si el sistema se cae?',
    ],
  },
  calidad: {
    nombre: 'Calidad',
    pregunta: '¿Cuánto tardáis en reconstruir qué pasó con una pieza rechazada?',
    ayudaDescripcion: 'Por ejemplo: ante una reclamación, tardamos dos días en encontrar el lote.',
    campos: [
      { clave: 'piezasMes', etiqueta: 'Piezas rechazadas o rehechas al mes', unidad: 'piezas' },
      { clave: 'costePieza', etiqueta: 'Coste de cada una', unidad: '€' },
      { clave: 'horasMes', etiqueta: 'Horas al mes buscando el origen', unidad: 'h' },
      { clave: 'costeHoraPersona', etiqueta: 'Coste de la hora de esa persona', unidad: '€/h' },
    ],
    calculo: '(Piezas × coste + horas × coste por hora) × 11 meses',
    soluciones: [
      'Trazabilidad por lote: materia prima, máquina, turno y medidas en un mismo registro',
      'Visión artificial cuando el defecto se ve y se repite; antes conviene reunir fotos de piezas buenas y malas',
    ],
    preguntas: [
      '¿Podéis probar con nuestras piezas antes de firmar?',
      '¿Cuántas piezas buenas rechazaría el sistema por error?',
      '¿Se conecta con nuestro ERP y con los equipos de medida?',
      '¿Quién lo ajusta cuando entra una referencia nueva?',
    ],
  },
  papeleo: {
    nombre: 'Papeleo de planta',
    pregunta: '¿Qué partes, pedidos o albaranes se siguen pasando a mano?',
    ayudaDescripcion: 'Por ejemplo: los partes de trabajo se escriben en papel y luego se copian al ERP.',
    campos: [
      { clave: 'personas', etiqueta: 'Personas que pasan datos a mano', unidad: 'personas' },
      { clave: 'horasSemana', etiqueta: 'Horas por persona a la semana', unidad: 'h' },
      { clave: 'costeHoraPersona', etiqueta: 'Coste de la hora de cada persona', unidad: '€/h' },
    ],
    calculo: 'Personas × horas × coste por hora × 46 semanas',
    soluciones: [
      'Partes digitales en tableta o móvil que entran directamente en el ERP',
      'Lectura automática de pedidos y albaranes, con una persona que confirma los dudosos',
    ],
    preguntas: [
      '¿Con qué versión de nuestro ERP lo habéis conectado ya?',
      '¿Qué ocurre cuando un documento se lee mal?',
      '¿Cuánto cambia el precio si se duplican los documentos?',
      '¿Quién mantiene la conexión cuando se actualice el ERP?',
    ],
  },
};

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
  problema: 'Problema concreto',
  coste: 'Coste estimado',
  responsable: 'Quién decide',
  presupuesto: 'Presupuesto posible',
  fecha: 'Fecha para decidir',
} as const;
