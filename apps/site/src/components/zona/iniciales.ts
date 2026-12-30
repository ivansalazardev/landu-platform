/** Dos letras para el recuadro de una persona o una empresa. Las palabras en minúscula («de», «y») no cuentan. */
export const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter((p) => p !== p.toLowerCase())
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
