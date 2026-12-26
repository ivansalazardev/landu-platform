export type ClaveEscenario = 'oficinas' | 'almacen' | 'fabrica' | 'tienda' | 'clinica';

/** Situaciones habituales, no clientes de Landu. */
export const ESCENARIOS: { clave: ClaveEscenario; nombre: string; reto: string; solucion: string }[] = [
  {
    clave: 'tienda',
    nombre: 'Comercio',
    reto: 'Los pedidos llegan por WhatsApp y se copian a mano.',
    solucion: 'Entran solos en el programa de gestión.',
  },
  {
    clave: 'oficinas',
    nombre: 'Servicios',
    reto: 'Los presupuestos tardan una semana en salir.',
    solucion: 'El borrador se prepara solo y alguien lo revisa.',
  },
  {
    clave: 'almacen',
    nombre: 'Logística',
    reto: 'Nadie sabe por qué se devuelve cada envío.',
    solucion: 'Cada pedido guarda su historial en un solo sitio.',
  },
  {
    clave: 'clinica',
    nombre: 'Salud',
    reto: 'Las citas se cambian por teléfono, una a una.',
    solucion: 'Cada paciente cambia la suya en línea.',
  },
  {
    clave: 'fabrica',
    nombre: 'Industria',
    reto: 'Una máquina falla sin avisar y para la línea.',
    solucion: 'Un sensor avisa antes de que falle.',
  },
];
