import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { FichaLicitacion, ListaLicitaciones } from '@landu/contracts';
import { numeroDe, seleccionada, SELECCION } from '@landu/core';
import { createDbConnection } from '@landu/db';
import { CargaService, mesesHasta } from '../src/licitaciones/carga.service';
import { FUENTES, LectorFuente } from '../src/licitaciones/fuente';
import { leerAviso, partirPagina, puedeInteresar } from '../src/licitaciones/leer-aviso';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import { abrirFuente, comprimir, idDe, pagina, rutaMes, rutaPagina, type Anuncio } from './fuente-prueba';

const HOY = new Date();
const hace = (horas: number) => new Date(HOY.getTime() - horas * 3_600_000);
const dentro = (dias: number) => new Date(HOY.getTime() + dias * 86_400_000);
const anuncio = (a: Partial<Anuncio> & { numero: number }): Anuncio => ({
  titulo: `Desarrollo de software de prueba ${a.numero}`,
  actualizado: hace(100),
  cierra: dentro(20),
  ...a,
});
const leer = (a: Anuncio) => {
  const [e] = partirPagina(pagina([a])).entradas;
  return puedeInteresar(e!) ? leerAviso(e!) : null;
};

test('de un anuncio se guarda lo útil, limpio y sin personas de contacto', () => {
  const extra = `
    <cac:TendererQualificationRequest>
      <cac:TechnicalEvaluationCriteria><cbc:Description>Tres trabajos parecidos en los últimos tres años.</cbc:Description></cac:TechnicalEvaluationCriteria>
    </cac:TendererQualificationRequest>
    <cac:AwardingTerms>
      <cac:AwardingCriteria><cbc:Description>Precio</cbc:Description><cbc:WeightNumeric>60</cbc:WeightNumeric></cac:AwardingCriteria>
      <cac:AwardingCriteria><cbc:Description>Memoria</cbc:Description><cbc:WeightNumeric>40</cbc:WeightNumeric></cac:AwardingCriteria>
    </cac:AwardingTerms>`;
  const a = leer(
    anuncio({
      numero: 1,
      titulo: 'IMPLANTACIÓN DE UN CRM &amp;amp;&amp;#xD; UNA WEB.',
      cierra: new Date('2027-07-10T00:00:00Z'),
      extra,
    }),
  )!;
  assert.equal(a.titulo, 'Implantación de un crm & una web');
  assert.equal(a.cierra, '2027-07-10T12:00:00.000Z');
  assert.equal(a.zona, 'Madrid');
  assert.equal(a.duracion, '12 meses');
  assert.equal(a.enlace, 'https://fuente.example/ver?a=1&id=1');
  assert.deepEqual(a.criterios, [
    ['Precio', 60],
    ['Memoria', 40],
  ]);
  assert.deepEqual(a.solvencia, ['Tres trabajos parecidos en los últimos tres años.']);
  assert.doesNotMatch(JSON.stringify(a), /Persona Inventada|@/);
  // Si los pesos no suman 100, falta alguno: no se enseñan a medias.
  assert.deepEqual(leer(anuncio({ numero: 1, extra: extra.replace('>40<', '>30<') }))!.criterios, []);
});

test('lo que no es tecnología o no trae lo imprescindible no entra', () => {
  assert.equal(leer(anuncio({ numero: 1, titulo: 'Limpieza de oficinas', cpv: ['90910000'] })), null);
  assert.equal(leer(anuncio({ numero: 1, tipo: '3' })), null);
  const xml = pagina([anuncio({ numero: 1 })]);
  assert.equal(leerAviso(partirPagina(xml.replace('https://fuente.example/ver', 'javascript:ver')).entradas[0]!), null);
  assert.throws(() => partirPagina(xml.replace('</entry>', '')), /cortada/);
});

test('a las elegidas a mano se las sigue siempre, se clasifiquen como se clasifiquen', () => {
  for (const { ruta } of SELECCION) assert.ok(seleccionada(numeroDe(ruta)!), ruta);
  const [e] = partirPagina(pagina([anuncio({ numero: 1, titulo: 'Sondes', cpv: ['38412000'] })])).entradas;
  assert.equal(leerAviso(e!), null);
  assert.equal(leerAviso(e!, true)?.titulo, 'Sondes');
});

test('de la dirección de la página siguiente solo se usa el nombre del fichero', () => {
  const sigue = (siguiente: string) => partirPagina(pagina([], { siguiente })).siguiente;
  assert.equal(sigue('https://otro.example/a/b/Pagina_2.atom'), 'Pagina_2.atom');
  assert.equal(sigue('https://otro.example/a/..%2Fsecreto.atom'), null);
  assert.equal(sigue('https://otro.example/a/b.php?x=.atom'), null);
});

test('los meses se cuentan en hora de España y cruzan el año', () => {
  assert.deepEqual(mesesHasta(new Date('2026-12-31T23:30:00Z'), 3), ['202701', '202612', '202611']);
});

test('la carga diaria contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `licitaciones_${Date.now()}`;
  const admin = createDbConnection(url);
  await admin.pool.query(`CREATE SCHEMA ${esquema}`);
  const conEsquema = new URL(url);
  conEsquema.searchParams.set('options', `-c search_path=${esquema}`);
  const ficheros = new Map<string, string | Buffer>();
  const fuente = await abrirFuente(ficheros);
  const config = RetosConfigSchema.parse({
    NODE_ENV: 'test',
    DATABASE_URL: conEsquema.toString(),
    CORS_ORIGIN: 'https://web.test',
    IP_HEADER: 'x-ip-prueba',
    LICITACIONES_URL: fuente.url,
  });
  const db = createDbConnection(config.DATABASE_URL);
  for (const m of [
    '0003_retos_entrantes',
    '0004_revision_de_retos',
    '0005_zona_privada',
    '0006_retos_y_propuestas',
    '0007_licitaciones',
    '0008_asistente',
    '0009_ideas_y_conexiones',
    '0010_de_la_idea_al_reto',
    '0011_buscar_a_una_persona',
    '0012_licitaciones_guardadas',
  ])
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}.sql`), 'utf8'));
  const app = await crearRetosApp(config, null);
  const carga = new CargaService(db, new LectorFuente(fuente.url, 1));

  const pide = async <T>(ruta: string, ip: string = randomUUID()) => {
    const r = await app.inject({ method: 'GET', url: `/licitaciones${ruta}`, headers: { 'x-ip-prueba': ip } });
    return { estado: r.statusCode, cuerpo: (r.body ? r.json() : null) as T };
  };
  const lista = async () => (await pide<ListaLicitaciones>('')).cuerpo;
  /** Números de las cargadas que siguen abiertas, sin las elegidas a mano. */
  const abiertas = async () =>
    (await lista()).abiertas.filter((l) => !l.encaja).map((l) => Number(l.ruta.split('-').pop()));
  const otroDia = () => db.pool.query("UPDATE licitaciones_cargas SET terminada_at = now() - interval '1 day'");
  const marca = async () =>
    (await db.pool.query<{ leido_hasta: Date }>("SELECT leido_hasta FROM licitaciones_cargas WHERE fuente = 'estatal'"))
      .rows[0]?.leido_hasta;
  const [estatal, autonomica] = FUENTES;
  const [esteMes, anterior] = mesesHasta(HOY, 2) as [string, string];

  try {
    // Antes de la primera carga solo están las elegidas a mano, y se sabe que no son todas.
    const antes = await lista();
    assert.equal(antes.abiertas.length + antes.cerradas.length, SELECCION.length);
    assert.equal(antes.comprobada, null);

    // Primera vez: los meses publicados y, después, lo último.
    ficheros.set(rutaPagina(autonomica), pagina([], { at: hace(90) }));
    ficheros.set(rutaMes(autonomica, esteMes), comprimir(pagina([], { at: hace(90) })));
    ficheros.set(
      rutaMes(estatal, esteMes),
      comprimir(
        // El 2 cambió después de lo que dice el mes anterior: gana lo más reciente aunque se lea antes.
        pagina([anuncio({ numero: 2, estado: 'ADJ', actualizado: hace(50) }), anuncio({ numero: 3 })]),
        pagina([anuncio({ numero: 4, titulo: 'Limpieza de oficinas', cpv: ['90910000'] })]),
      ),
    );
    ficheros.set(
      rutaMes(estatal, anterior),
      comprimir(
        pagina([
          anuncio({ numero: 1, actualizado: hace(900) }),
          anuncio({ numero: 2, actualizado: hace(900) }),
          anuncio({ numero: 5, actualizado: hace(900), cierra: dentro(-1) }),
          anuncio({ numero: 6, actualizado: hace(900), procedimiento: '3' }),
          anuncio({ numero: 7, actualizado: hace(900), estado: 'PRE' }),
        ]),
      ),
    );
    // La cadena no llega a lo leído en los meses: falta un tramo y no se da por buena.
    ficheros.set(rutaPagina(estatal), pagina([anuncio({ numero: 8, actualizado: hace(30) })]));
    await carga.alDia();
    assert.equal(await marca(), undefined);
    assert.equal((await lista()).comprobada, null);
    // Una lista a medias no se enseña: parecería completa.
    assert.deepEqual(await abiertas(), []);
    assert.equal((await lista()).abiertas.length, antes.abiertas.length);

    // Una página de mantenimiento en lugar del mes tampoco vale, aunque llegue como correcta.
    const bueno = ficheros.get(rutaMes(estatal, anterior))!;
    ficheros.set(rutaMes(estatal, anterior), '<html>En mantenimiento</html>');
    await carga.alDia();
    assert.equal(await marca(), undefined);
    ficheros.set(rutaMes(estatal, anterior), bueno);

    ficheros.set(
      rutaPagina(estatal),
      pagina([
        anuncio({ numero: 8, actualizado: hace(30) }),
        anuncio({ numero: 3, actualizado: hace(50), cierra: dentro(5) }),
      ]),
    );
    await carga.alDia();
    assert.deepEqual(await abiertas(), [3, 1, 8]);
    assert.equal((await marca())?.getTime(), hace(30).getTime());
    assert.ok((await lista()).comprobada);
    // Las elegidas a mano van delante.
    assert.ok(
      (await lista()).abiertas.findIndex((l) => !l.encaja) >= (await lista()).abiertas.filter((l) => l.encaja).length,
    );

    // El mismo día no se vuelve a leer nada.
    fuente.pedidas.length = 0;
    await carga.alDia();
    assert.deepEqual(fuente.pedidas, []);

    // Al día siguiente: una nueva, una adjudicada, una retirada y un cambio de título, en dos páginas enlazadas.
    const segunda = `${estatal.fichero}_2`;
    ficheros.set(
      rutaPagina(estatal),
      pagina(
        [anuncio({ numero: 9, actualizado: hace(2) }), anuncio({ numero: 1, actualizado: hace(3), estado: 'ADJ' })],
        { siguiente: `https://otro.example/x/${segunda}.atom`, bajas: [{ numero: 3, at: hace(1) }] },
      ),
    );
    await otroDia();
    fuente.pedidas.length = 0;
    // Primero falla la segunda página: lo leído hasta ahí vale, pero la marca no avanza.
    await carga.alDia();
    assert.equal((await marca())?.getTime(), hace(30).getTime());
    assert.equal(fuente.pedidas.filter((p) => p.includes(segunda)).length, 4);
    ficheros.set(
      rutaPagina(estatal, segunda),
      pagina([
        anuncio({ numero: 8, actualizado: hace(20), titulo: 'Desarrollo de software con otro nombre' }),
        anuncio({ numero: 3, actualizado: hace(40) }),
      ]),
    );
    const rutaDel8 = (await lista()).abiertas.find((l) => l.ruta.endsWith('-8'))!.ruta;
    await carga.alDia();
    assert.deepEqual(await abiertas(), [8, 9]);
    assert.equal((await marca())?.getTime(), hace(2).getTime());

    // La ficha conserva su dirección aunque cambie el título, y al cerrarse sigue ahí y lo dice.
    const ficha = async (ruta: string) => (await pide<FichaLicitacion>(`/${ruta}`)).cuerpo;
    const f8 = await ficha(rutaDel8);
    assert.equal(f8.licitacion.titulo, 'Desarrollo de software con otro nombre');
    assert.equal(f8.licitacion.aportacion, null);
    assert.deepEqual(
      f8.parecidas.map((l) => l.ruta).filter((r) => r === rutaDel8),
      [],
    );
    assert.equal((await ficha('desarrollo-software-prueba-1-1')).licitacion.situacion, 'adjudicada');
    assert.equal((await ficha('desarrollo-software-prueba-3-3')).licitacion.situacion, 'cerrada');

    // Si la fuente la vuelve a publicar después de retirarla, vuelve.
    ficheros.set(
      rutaPagina(estatal),
      pagina([anuncio({ numero: 3, actualizado: hace(0.5) }), anuncio({ numero: 9, actualizado: hace(2) })]),
    );
    await otroDia();
    await carga.alDia();
    assert.deepEqual(await abiertas(), [3, 8, 9]);

    // Las elegidas a mano siguen lo que diga la fuente: si la anulan, deja de estar abierta y lo dice.
    const elegida = SELECCION[0]!;
    const numero = Number(elegida.ruta.split('-').pop());
    ficheros.set(
      rutaPagina(estatal),
      pagina([
        anuncio({ numero, actualizado: hace(0.1), estado: 'ANUL' }),
        anuncio({ numero: 3, actualizado: hace(0.5) }),
      ]),
    );
    await otroDia();
    await carga.alDia();
    const anulada = await ficha(elegida.ruta);
    assert.equal(anulada.licitacion.situacion, 'anulada');
    assert.equal(anulada.licitacion.titulo, elegida.titulo);
    assert.ok((await lista()).cerradas.some((l) => l.ruta === elegida.ruta));

    // A una ya guardada se la sigue aunque deje de parecer de tecnología. Y un anuncio raro no detiene a los demás.
    ficheros.set(
      rutaPagina(estatal),
      pagina([
        anuncio({ numero: 9, actualizado: hace(0.05), estado: 'ANUL', titulo: 'Limpieza', cpv: ['90910000'] }),
        anuncio({
          numero: 10,
          actualizado: hace(0.05),
          titulo: 'Desarrollo de software &amp;#xD83D; con &amp;#0; restos',
        }),
        { ...anuncio({ numero: 11, actualizado: hace(0.05) }), cierra: new Date('0000-01-01T00:00:00Z') },
        // La misma licitación con otro identificador conserva su ficha.
        anuncio({ numero: 8, actualizado: hace(0.05) }),
        anuncio({ numero: 3, actualizado: hace(0.1) }),
      ]).replace(idDe(8), 'https://otra.example/8'),
    );
    await db.pool.query("UPDATE licitaciones SET ruta = 'desarrollo-software-prueba-8-8' WHERE ruta LIKE '%-8'");
    await otroDia();
    await carga.alDia();
    assert.deepEqual(await abiertas(), [3, 8, 10]);
    assert.equal((await db.pool.query("SELECT 1 FROM licitaciones WHERE ruta LIKE '%-8'")).rowCount, 1);

    // Tras mucho tiempo parada, la cadena ya no llega: se recupera sola leyendo otra vez los meses.
    ficheros.set(rutaPagina(estatal), pagina([anuncio({ numero: 12, actualizado: hace(0.01) })]));
    ficheros.set(rutaMes(estatal, esteMes), comprimir(pagina([anuncio({ numero: 12, actualizado: hace(0.01) })])));
    await db.pool.query("UPDATE licitaciones_cargas SET leido_hasta = leido_hasta - interval '60 days'");
    await otroDia();
    await carga.alDia();
    assert.deepEqual(
      (await abiertas()).sort((a, b) => a - b),
      [3, 8, 10, 12],
    );
    assert.equal((await marca())?.getTime(), hace(0.01).getTime());

    // Los primeros días del mes todavía no hay ZIP, y la fuente contesta «bien» con una página de error. En una
    // instalación nueva se sigue con los meses anteriores, y solo vale si lo último enlaza con ellos.
    await db.pool.query('DELETE FROM licitaciones');
    await db.pool.query('DELETE FROM licitaciones_cargas');
    for (const f of FUENTES) ficheros.set(rutaMes(f, esteMes), '<html>Se ha producido un error de acceso</html>');
    ficheros.set(rutaMes(autonomica, anterior), comprimir(pagina([], { at: hace(90) })));
    ficheros.set(rutaMes(estatal, anterior), comprimir(pagina([anuncio({ numero: 20, actualizado: hace(60) })])));
    ficheros.set(rutaPagina(estatal), pagina([anuncio({ numero: 21, actualizado: hace(5) })]));
    await carga.alDia();
    assert.equal(await marca(), undefined);
    ficheros.set(
      rutaPagina(estatal),
      pagina([anuncio({ numero: 21, actualizado: hace(5) }), anuncio({ numero: 20, actualizado: hace(60) })]),
    );
    fuente.pedidas.length = 0;
    await carga.alDia();
    assert.equal((await marca())?.getTime(), hace(5).getTime());
    assert.deepEqual(await abiertas(), [20, 21]);
    // Que falte no es un corte: no se insiste.
    assert.equal(fuente.pedidas.filter((p) => p === rutaMes(estatal, esteMes)).length, 1);

    // Lo que no existe o no es una dirección de ficha responde 404. Un anuncio previo tampoco tiene ficha.
    for (const r of [
      '/no-existe-1',
      `/otro-titulo-${numero}`,
      '/desarrollo-software-prueba-7-7',
      '/%27%20OR%201=1',
      '/A_B',
    ])
      assert.equal((await pide(r)).estado, 404, r);

    // Todas las visitas llegan desde la IP de la web: el límite general no puede cortarlas.
    const una = randomUUID();
    for (let i = 0; i < 320; i += 1) assert.equal((await pide('/no-existe-1', una)).estado, 404);

    // Con dos copias del servicio en marcha, solo lee una.
    await otroDia();
    fuente.pedidas.length = 0;
    await Promise.all([carga.alDia(), carga.alDia()]);
    assert.equal(fuente.pedidas.length, FUENTES.length);
  } finally {
    fuente.cerrar();
    await app.close();
    await db.pool.end();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.pool.end();
  }
});
