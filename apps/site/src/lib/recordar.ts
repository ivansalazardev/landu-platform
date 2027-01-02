import type { Yo } from '@landu/contracts';

// Quien entró sin correo no tiene dónde apuntar lo que ya ha visto en el servicio: se recuerda en este navegador.

export function seAcuerda(que: string, yo: Yo): boolean {
  try {
    return !yo.personaId && localStorage.getItem(`${que}-${yo.empresaId}`) === 'si';
  } catch {
    return false;
  }
}

export function recordar(que: string, yo: Yo): void {
  try {
    if (!yo.personaId) localStorage.setItem(`${que}-${yo.empresaId}`, 'si');
  } catch {
    // Volverá a salir: se puede quitar otra vez.
  }
}
