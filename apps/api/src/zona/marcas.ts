/** Si el asistente está encendido: la zona solo lo enseña cuando lo está. */
export const HAY_ASISTENTE = Symbol('HAY_ASISTENTE');
/** Si se pueden transcribir audios. */
export const HAY_VOZ = Symbol('HAY_VOZ');
/** La dirección para conectar Claude o ChatGPT, o `null` si no está encendida. */
export const CONEXION = Symbol('CONEXION');
/** Si cualquiera puede darse de alta desde la web. */
export const REGISTRO_ABIERTO = Symbol('REGISTRO_ABIERTO');
