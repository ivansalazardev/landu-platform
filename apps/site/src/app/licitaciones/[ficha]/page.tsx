import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DatosEstructurados } from '@/components/DatosEstructurados';
import { FichaLicitacion } from '@/components/FichaLicitacion';
import { Marco } from '@/components/Marco';
import { leerFicha, paraBuscadores, rutaFicha } from '@/lib/licitaciones';
import { RUTAS } from '@/lib/rutas';
import { publica, SITIO } from '@/lib/seo';

interface Props {
  params: Promise<{ ficha: string }>;
}
const buscar = async ({ params }: Props) => {
  const { ficha } = await params;
  return (await leerFicha(ficha, new Date())) ?? notFound();
};
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { licitacion: l } = await buscar(props);
  const datos = publica({ ruta: rutaFicha(l), ...paraBuscadores(l) });
  // Con solo los datos oficiales no aporta nada que no esté en el anuncio: se puede leer, pero no se indexa.
  return l.aportacion ? datos : { ...datos, robots: { index: false, follow: true } };
}

export default async function Page(props: Props) {
  const ficha = await buscar(props);
  const l = ficha.licitacion;
  const migas = [
    ['Licitaciones', RUTAS.licitaciones],
    [l.titulo, rutaFicha(l)],
  ];
  return (
    <Marco>
      <DatosEstructurados
        datos={{
          '@type': 'BreadcrumbList',
          itemListElement: migas.map(([name, ruta], i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: `${SITIO}${ruta}`,
          })),
        }}
      />
      <article className="ancho licitacion">
        <FichaLicitacion
          ficha={ficha}
          ahora={new Date()}
          migas={
            <nav aria-label="Dónde estás">
              <a href={RUTAS.licitaciones}>Licitaciones</a>
            </nav>
          }
          Enlace={Enlace}
        />
      </article>
    </Marco>
  );
}

const Enlace = ({ a, children }: { a: string; children: React.ReactNode }) => <a href={a}>{children}</a>;
