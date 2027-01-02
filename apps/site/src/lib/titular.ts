import { connection } from 'next/server';

/** Día de la última revisión del aviso legal y la privacidad. Las condiciones tienen su propia versión. */
export const LEGALES_AL_DIA = '2027-01-02';
export const CORREO = 'info@landu.ai';

const PENDIENTE = 'dato pendiente de completar';

/**
 * Quién responde de Landu. Son datos personales y el repositorio es público: llegan al arrancar la web, no al
 * compilarla. Si falta uno, la página lo dice en vez de callarlo.
 */
export function titularDe(entorno: Record<string, string | undefined>) {
  const dato = (clave: string) => entorno[clave]?.trim() ?? '';
  return {
    nombre: dato('TITULAR_NOMBRE') || PENDIENTE,
    nif: dato('TITULAR_NIF') || PENDIENTE,
    domicilio: dato('TITULAR_DOMICILIO') || PENDIENTE,
    /** Opcional: con el correo basta. */
    telefono: dato('TITULAR_TELEFONO'),
  };
}

export async function leerTitular() {
  await connection();
  return titularDe(process.env);
}
