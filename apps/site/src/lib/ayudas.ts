import type { AyudaHoja } from '@landu/contracts';

/**
 * Ayudas revisadas a mano. Al cambiar una, actualiza también `comprobada`.
 * `provincias` vacío significa toda España.
 */
export const AYUDAS: (AyudaHoja & { provincias: string[] })[] = [
  {
    nombre: 'BidaIA (SPRI)',
    nota: 'Diagnóstico y sesiones de inteligencia artificial para pymes industriales vascas. No es dinero.',
    enlace: 'https://www.spri.eus/es/ayudas/bidaia/',
    comprobada: '2026-12-26',
    provincias: ['Álava', 'Bizkaia', 'Gipuzkoa'],
  },
  {
    nombre: 'Hazitek (Gobierno Vasco)',
    nota: 'I+D, para proyectos de al menos 100.000 € al año. La convocatoria de 2026 está cerrada y la de 2027, sin publicar. La anterior exigía solicitarla antes de empezar.',
    enlace: 'https://www.spri.eus/es/ayudas/hazitek/',
    comprobada: '2026-12-26',
    provincias: ['Álava', 'Bizkaia', 'Gipuzkoa'],
  },
  {
    nombre: 'Bono IA (Estado)',
    nota: 'Anunciado para 2027, todavía sin convocatoria ni requisitos publicados.',
    enlace: '',
    comprobada: '2026-12-26',
    provincias: [],
  },
  {
    nombre: 'Proyectos de I+D (CDTI)',
    nota: 'Sobre todo préstamo, para proyectos con desarrollo propio de al menos 175.000 €. Hay que solicitarla antes de firmar con ningún proveedor. Importes de la ficha oficial de 2025.',
    enlace: 'https://www.cdti.es/sites/default/files/2025-03/proyectos_de_id.pdf',
    comprobada: '2026-12-26',
    provincias: [],
  },
];

export const ayudasPara = (provincia: string) =>
  AYUDAS.filter((a) => a.provincias.length === 0 || a.provincias.includes(provincia));
