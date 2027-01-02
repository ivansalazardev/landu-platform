import { notFound } from 'next/navigation';
import { DatosEstructurados } from '@/components/DatosEstructurados';
import { InfoDatos } from '@/components/InfoDatos';
import { Marco } from '@/components/Marco';
import { Plan } from '@/components/Plan';
import { RUTAS } from '@/lib/rutas';
import { publica, SITIO } from '@/lib/seo';
import { rutaSolucion, SOLUCIONES } from '@/lib/soluciones';

interface Props {
  params: Promise<{ solucion: string }>;
}
const buscar = async ({ params }: Props) => {
  const { solucion } = await params;
  return SOLUCIONES.find((s) => s.ruta === solucion) ?? notFound();
};

export const dynamicParams = false;
export const generateStaticParams = () => SOLUCIONES.map((s) => ({ solucion: s.ruta }));
export async function generateMetadata(props: Props) {
  const s = await buscar(props);
  return publica({ ruta: rutaSolucion(s), titulo: s.titulo, descripcion: s.descripcion });
}

export default async function Page(props: Props) {
  const s = await buscar(props);
  const migas = [
    ['Cómo se resuelve', RUTAS.soluciones],
    [s.reto, rutaSolucion(s)],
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
      <Plan solucion={s} infoDatos={<InfoDatos para="enviarte el plan" />} />
    </Marco>
  );
}
