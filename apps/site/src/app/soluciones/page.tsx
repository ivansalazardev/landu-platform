import { DatosEstructurados } from '@/components/DatosEstructurados';
import { Marco } from '@/components/Marco';
import { RUTAS } from '@/lib/rutas';
import { publica, SITIO } from '@/lib/seo';
import { rutaSolucion, semanas, SOLUCIONES } from '@/lib/soluciones';

const TITULO = 'Cómo se resuelven los retos que más tiempo quitan';

export const metadata = publica({
  ruta: RUTAS.soluciones,
  titulo: 'Retos de empresa que se resuelven con IA, software y datos · Landu',
  descripcion:
    'Ocho planes de proyecto para pedidos, albaranes, presupuestos, partes, existencias y datos: qué se construye, en cuántas semanas, cuánto cuesta y qué exigir.',
});

export default function Page() {
  return (
    <Marco>
      <DatosEstructurados
        datos={{
          '@type': 'CollectionPage',
          name: TITULO,
          url: `${SITIO}${RUTAS.soluciones}`,
          inLanguage: 'es-ES',
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: SOLUCIONES.map((s, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: s.reto,
              url: `${SITIO}${rutaSolucion(s)}`,
            })),
          },
        }}
      />
      <div className="ancho bloque">
        <h1>{TITULO}</h1>
        <p className="entrada">
          Casi todos se parecen: alguien copia, busca o cuadra a mano algo que un programa puede hacer. Cada plan cuenta
          qué se construye, en qué orden, cuánto puede costar, cómo saber si funciona y qué preguntar al proveedor.
        </p>
        <ul className="planes">
          {SOLUCIONES.map((s) => (
            <li key={s.ruta}>
              <h2>
                <a href={rutaSolucion(s)}>{s.reto}</a>
              </h2>
              <p>{s.solucion}</p>
              <p className="dato">
                {s.sector} · unas {semanas(s)} semanas
              </p>
            </li>
          ))}
        </ul>
        <p className="entrada">
          Son planes orientativos que prepara Landu. El tuyo se ajusta a tus programas y a tu forma de trabajar.
        </p>
        <p className="ver-planes">
          <a className="boton" href={RUTAS.calcular}>
            Contar mi reto
          </a>
        </p>
      </div>
    </Marco>
  );
}
