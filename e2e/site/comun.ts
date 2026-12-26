import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const ANCHOS = [360, 768, 1280, 1920];

/** Apunta los errores de la página, incluidos los de React al arrancar en el navegador. */
export function vigilar(page: Page): string[] {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  return errores;
}

/** Lo que se sale de la pantalla y los textos aplastados en columnas demasiado estrechas. */
export const defectos = (page: Page) =>
  page.evaluate(() => {
    const lista: string[] = [];
    const sobra = document.documentElement.scrollWidth - window.innerWidth;
    if (sobra > 0) lista.push(`la página se desplaza ${sobra} px hacia un lado`);
    for (const e of document.querySelectorAll<HTMLElement>('h1, h2, h3, p, li')) {
      const texto = e.innerText.trim();
      const ancho = e.getBoundingClientRect().width;
      if (texto.length > 60 && ancho > 2 && ancho < 150)
        lista.push(`«${texto.slice(0, 40)}» en ${Math.round(ancho)} px`);
    }
    return lista;
  });

export async function accesible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}
