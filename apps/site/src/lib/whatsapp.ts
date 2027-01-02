const SALUDO = 'Hola, os escribo desde la web de Landu.';

/**
 * Enlace para escribir por WhatsApp con el saludo ya puesto. Sin número no hay enlace. Con uno mal escrito falla, y la web
 * no se construye: es mejor que publicar un botón que no lleva a nadie.
 */
export function enlaceWhatsapp(numero: string | undefined): string | null {
  if (!numero?.trim()) return null;
  const cifras = numero.replace(/[\s().-]/g, '').replace(/^(\+|00)/, '');
  const completo = /^[67]\d{8}$/.test(cifras) ? `34${cifras}` : cifras;
  // El número no se escribe en el error: acabaría en registros que son públicos.
  if (!/^[1-9]\d{9,14}$/.test(completo))
    throw new Error('El número de WhatsApp no es válido. Ejemplo: +34 600 000 000.');
  return `https://wa.me/${completo}?text=${encodeURIComponent(SALUDO)}`;
}

/** El número va en la configuración, no aquí: cambia y el repositorio es público. */
export const WHATSAPP = enlaceWhatsapp(process.env.NEXT_PUBLIC_WHATSAPP);
