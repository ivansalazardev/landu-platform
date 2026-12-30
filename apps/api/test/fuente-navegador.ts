import { mesesHasta } from '../src/licitaciones/carga.service';
import { FUENTES } from '../src/licitaciones/fuente';
import { abrirFuente, comprimir, pagina, rutaMes, rutaPagina } from './fuente-prueba';

/** Fuente inventada para las pruebas de navegador: `tsx test/fuente-navegador.ts 3202`. */
const hoy = new Date();
const dentro = (dias: number) => new Date(hoy.getTime() + dias * 86_400_000);
const muchas = Array.from({ length: 30 }, (_, i) => ({
  numero: 90_000_100 + i,
  titulo: `Mantenimiento de aplicaciones de prueba ${i + 1}`,
  actualizado: hoy,
  cierra: dentro(20 + i),
}));
const deUna = pagina([
  ...muchas,
  {
    numero: 90_000_001,
    titulo: 'IMPLANTACIÓN DE UN ERP PARA LA EMPRESA INVENTADA DE AGUAS',
    organismo: 'Empresa Inventada de Aguas',
    actualizado: hoy,
    cierra: dentro(12),
    region: 'ES111',
  },
  { numero: 90_000_002, titulo: 'Desarrollo de software ya cerrado', actualizado: hoy, cierra: dentro(-2) },
]);
const ficheros = new Map<string, string | Buffer>([['/', 'lista']]);
for (const [i, f] of FUENTES.entries()) {
  const p = i === 0 ? deUna : pagina([], { at: hoy });
  ficheros.set(rutaMes(f, mesesHasta(hoy, 1)[0]!), comprimir(p)).set(rutaPagina(f), p);
}
void abrirFuente(ficheros, Number(process.argv[2]));
