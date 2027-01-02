import 'reflect-metadata';
import rateLimit from '@fastify/rate-limit';
import { Module, type DynamicModule } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { createDbConnection } from '@landu/db';
import { crearLector } from './conexion/clientes';
import { ConexionController, ORIGENES } from './conexion/conexion.controller';
import { ConexionService, LEER_CLIENTE } from './conexion/conexion.service';
import { AsistenteService, MODELO, TOPE_DIARIO } from './asistente/asistente.service';
import { crearModelo } from './asistente/modelo';
import { crearTranscriptor, VOZ } from './asistente/voz';
import { HealthController } from './health/health.controller';
import { CargaService, LECTOR } from './licitaciones/carga.service';
import { LectorFuente, URL_OFICIAL } from './licitaciones/fuente';
import { LicitacionesController } from './licitaciones/licitaciones.controller';
import { LicitacionesService } from './licitaciones/licitaciones.service';
import { RetosConfigSchema, type RetosConfig } from './retos/config';
import { crearEnvio, type EnviarAviso } from './retos/correo';
import { HojasController, PanelController } from './retos/panel.controller';
import { PanelService, PANEL_CLAVE } from './retos/panel.service';
import { PlanesController } from './retos/planes.controller';
import { PlanesService } from './retos/planes.service';
import { RetosController } from './retos/retos.controller';
import { DB, ENVIAR_AVISO, RetosService, WEB_URL } from './retos/retos.service';
import { ArchivosService, BYTES_POR_EMPRESA } from './zona/archivos.service';
import { ALMACEN, crearAlmacen } from './zona/almacen';
import { ANTIVIRUS, Antivirus } from './zona/antivirus';
import { AltasService } from './zona/altas.service';
import { AvisosService } from './zona/avisos.service';
import { BorradoService } from './zona/borrado.service';
import { FamaService } from './zona/fama.service';
import { GuardadasService } from './zona/guardadas.service';
import { IdeasService } from './zona/ideas.service';
import { CONEXION, HAY_ASISTENTE, HAY_VOZ, REGISTRO_ABIERTO } from './zona/marcas';
import { PersonasService } from './zona/personas.service';
import { ProyectosRepo } from './zona/proyectos.repo';
import { RegistroService } from './zona/registro.service';
import { RetosRepo } from './zona/retos.repo';
import { RetosZonaService } from './zona/retos-zona.service';
import { AltasController, COOKIE_SEGURA, PlataformaController, ZonaController } from './zona/zona.controller';
import { ZonaService } from './zona/zona.service';

const REINTENTO_MS = 5 * 60_000;
const CARGA_MS = 60 * 60_000;
const BORRADO_MS = 60 * 60_000;
interface Peticion {
  url: string;
  ip: string;
  headers: Record<string, string | string[] | undefined>;
  routeOptions?: { url?: string };
}
const SENSIBLES = [
  '/retos',
  '/panel/entrar',
  '/zona/entrar',
  '/zona/pedir-enlace',
  '/zona/registro',
  '/altas',
  '/planes',
];
/** Se mira la ruta que atiende la petición, no la dirección escrita: `%65ntrar` es `entrar`. */
/**
 * Una oficina entera comparte IP y puede entrar la misma mañana. El enlace no se puede adivinar y a cada correo se le
 * manda, como mucho, uno cada dos minutos.
 */
const DE_OFICINA = new Set(['/zona/entrar', '/zona/pedir-enlace']);
const sensible = (req: Peticion) => SENSIBLES.find((r) => r === req.routeOptions?.url?.replace(/\/$/, ''));

/**
 * Las licitaciones las pide el servidor de la web en nombre de todas sus visitas, siempre desde la misma IP: el límite
 * es amplio. Las fichas cuentan aparte para que quien pruebe direcciones al azar no deje a los demás sin la lista.
 */
const PUBLICAS: Record<string, number> = {
  '/licitaciones': 5_000,
  '/licitaciones/:ruta': 60_000,
  // Las llaman los servidores de Claude y ChatGPT en nombre de todos: comparten IP. Sin llave no dan nada.
  '/mcp': 60_000,
  '/oauth/llaves': 60_000,
};
const publica = (req: Peticion) => (PUBLICAS[req.routeOptions?.url ?? ''] ? req.routeOptions!.url! : null);

/**
 * Servicio de la web: recibe los retos y sostiene la zona privada. Arranca aparte de `main.ts` para no
 * publicar en internet las rutas de la demo, que no piden identificación.
 */
@Module({})
class RetosAppModule {
  static con(config: RetosConfig, enviar: EnviarAviso | null): DynamicModule {
    return {
      module: RetosAppModule,
      controllers: [
        HealthController,
        RetosController,
        PlanesController,
        PanelController,
        HojasController,
        PlataformaController,
        ZonaController,
        AltasController,
        LicitacionesController,
        ConexionController,
      ],
      providers: [
        RetosService,
        PlanesService,
        PanelService,
        ProyectosRepo,
        RetosRepo,
        FamaService,
        Antivirus,
        ArchivosService,
        AvisosService,
        BorradoService,
        AltasService,
        RetosZonaService,
        ZonaService,
        LicitacionesService,
        CargaService,
        GuardadasService,
        AsistenteService,
        IdeasService,
        PersonasService,
        ConexionService,
        { provide: ALMACEN, useFactory: () => crearAlmacen(config) },
        { provide: ANTIVIRUS, useValue: config.ANTIVIRUS_URL ?? null },
        { provide: BYTES_POR_EMPRESA, useValue: config.ARCHIVOS_TOPE_MB * 1024 * 1024 },
        { provide: LEER_CLIENTE, useFactory: () => crearLector(config.CONEXION_ORIGENES) },
        { provide: ORIGENES, useValue: config.CONEXION_ORIGENES },
        { provide: CONEXION, useValue: config.SERVICIO_URL ? `${config.SERVICIO_URL}/mcp` : null },
        { provide: MODELO, useFactory: () => crearModelo(config) },
        { provide: HAY_ASISTENTE, useValue: Boolean(config.ANTHROPIC_API_KEY) },
        { provide: VOZ, useFactory: () => crearTranscriptor(config) },
        { provide: HAY_VOZ, useValue: Boolean(config.VOZ_REGION && config.ANTHROPIC_API_KEY) },
        { provide: TOPE_DIARIO, useValue: config.ASISTENTE_TOPE_DIARIO },
        { provide: LECTOR, useValue: new LectorFuente(config.LICITACIONES_URL ?? URL_OFICIAL) },
        { provide: WEB_URL, useValue: config.WEB_URL },
        { provide: COOKIE_SEGURA, useValue: config.NODE_ENV === 'production' },
        { provide: PANEL_CLAVE, useValue: config.PANEL_CLAVE ?? null },
        { provide: DB, useFactory: () => createDbConnection(config.DATABASE_URL) },
        { provide: ENVIAR_AVISO, useValue: enviar },
        { provide: REGISTRO_ABIERTO, useValue: config.REGISTRO_ABIERTO && enviar !== null },
        RegistroService,
      ],
    };
  }
}

/** Sin base de datos no hay carga; se vuelve a probar en una hora. */
const sinCarga = () => console.error('No se ha podido empezar la carga de licitaciones.');

const sinAvisar = () => console.error('No se han podido preparar los avisos de licitaciones guardadas.');

const sinLimpiar = () => console.error('No se han podido borrar los archivos pendientes.');

const sinLimpiarRegistros = () => console.error('No se han podido borrar los registros antiguos.');

export async function crearRetosApp(
  config: RetosConfig,
  enviar: EnviarAviso | null = crearEnvio(config),
): Promise<NestFastifyApplication> {
  // Cabe una pregunta al asistente con el texto de sus documentos.
  const adaptador = new FastifyAdapter({ logger: false, bodyLimit: 256 * 1024 });
  const app = await NestFactory.create<NestFastifyApplication>(RetosAppModule.con(config, enviar), adaptador, {
    logger: config.NODE_ENV === 'test' ? false : ['error', 'warn', 'log'],
  });
  // Los archivos se guardan según llegan, sin pasar enteros por la memoria. El tope lo pone quien los guarda.
  adaptador
    .getInstance()
    .addContentTypeParser('application/octet-stream', (_, contenido, listo) => listo(null, contenido));
  app.enableCors({
    origin: config.CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  });
  await app.register(rateLimit as unknown as Parameters<typeof app.register>[0], {
    // Enviar retos y probar claves va muy limitado. Lo demás, poco: una oficina entera sale por la misma dirección, y
    // cada foto o trozo de vídeo que se ve es una petición.
    max: (req: Peticion) =>
      PUBLICAS[publica(req) ?? ''] ?? (DE_OFICINA.has(sensible(req) ?? '') ? 100 : sensible(req) ? 10 : 3_000),
    timeWindow: '10 minutes',
    allowList: (req: { url: string }) => req.url === '/health',
    keyGenerator: (req: Peticion) => {
      const cabecera = config.IP_HEADER ? req.headers[config.IP_HEADER] : undefined;
      // Si trae varias, la última es la que pone el alojamiento; las anteriores las escribe quien quiera.
      const real = cabecera?.toString().split(',').at(-1)!.trim();
      return `${publica(req) ?? sensible(req) ?? 'resto'}:${real || req.ip}`;
    },
  });

  const db = app.get<ReturnType<typeof createDbConnection>>(DB);
  // Una conexión inactiva que se corta no debe tirar el servicio.
  db.pool.on('error', () => undefined);
  const avisos = app.get(AvisosService);
  const reintento = setInterval(() => {
    void app.get(RetosService).avisarPendientes();
    void app.get(GuardadasService).avisar().catch(sinAvisar);
    void app.get(ArchivosService).limpiar().catch(sinLimpiar);
    void app.get(RegistroService).limpiar().catch(sinLimpiarRegistros);
    avisos.empezar();
  }, REINTENTO_MS);
  reintento.unref();
  const borrado = setInterval(() => void app.get(BorradoService).alDia(), BORRADO_MS);
  borrado.unref();
  const carga = config.LICITACIONES_CARGA
    ? setInterval(() => void app.get(CargaService).alDia().catch(sinCarga), CARGA_MS)
    : null;
  carga?.unref();
  const cerrar = app.close.bind(app);
  app.close = async () => {
    clearInterval(reintento);
    clearInterval(borrado);
    if (carga) clearInterval(carga);
    await cerrar();
    await avisos.terminar();
    await db.close();
  };

  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

async function arrancar(): Promise<void> {
  const config = RetosConfigSchema.parse(process.env);
  const app = await crearRetosApp(config);
  if (!config.SES_REGION && !config.SMTP_URL)
    console.warn('Correo sin configurar: los retos se guardan, pero no se avisa.');
  void app.get(RetosService).avisarPendientes();
  void app.get(GuardadasService).avisar().catch(sinAvisar);
  app.get(AvisosService).empezar();
  void app.get(RegistroService).limpiar().catch(sinLimpiarRegistros);
  void app.get(BorradoService).alDia();
  await app.listen(config.PORT, config.HOST);
  if (config.LICITACIONES_CARGA) void app.get(CargaService).alDia().catch(sinCarga);
}

if (require.main === module) {
  void arrancar();
}
