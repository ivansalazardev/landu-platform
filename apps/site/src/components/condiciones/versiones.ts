import type { ReactNode } from 'react';
import { Condiciones20270102 } from './Condiciones20270102';

/** Todas las que se han publicado, por su día. No se quita ninguna: alguien la ha aceptado. */
export const VERSIONES: Record<string, () => Promise<ReactNode>> = { '2027-01-02': Condiciones20270102 };
