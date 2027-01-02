import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  AceptarCondicionesSchema,
  AccionRetoSchema,
  AjustesSchema,
  AltaAccesoSchema,
  AltaEmpresaSchema,
  AltaProyectoSchema,
  AltaRetoSchema,
  CambiarPersonaSchema,
  CompartirSchema,
  ConfianzaSchema,
  DecidirConexionSchema,
  EntrevistaSchema,
  DominioSchema,
  EntrarZonaSchema,
  PedirEnlaceSchema,
  PeticionAsistenteSchema,
  PeticionAccionSchema,
  PeticionLanduSchema,
  PeticionRetoLanduSchema,
  ResolverAltaSchema,
  MensajeIdeaSchema,
  NombreArchivoSchema,
  NuevaIdeaSchema,
  DatosEmpresaSchema,
  PerfilSchema,
  RegistroSchema,
  NuevaPersonaSchema,
  PeticionIdeaSchema,
  SolicitudAltaSchema,
  SolicitudConexionSchema,
} from '@landu/contracts';
import type { Readable } from 'node:stream';
import type { z } from 'zod';
import { AsistenteService } from '../asistente/asistente.service';
import { ConexionService } from '../conexion/conexion.service';
import { PanelService } from '../retos/panel.service';
import { AltasService } from './altas.service';
import { mandar } from './archivos.service';
import { AvisosService } from './avisos.service';
import { GuardadasService } from './guardadas.service';
import { IdeasService } from './ideas.service';
import { PersonasService } from './personas.service';
import { RegistroService } from './registro.service';
import { RetosZonaService } from './retos-zona.service';
import { SESION_MS, ZonaService } from './zona.service';

function leer<T>(esquema: z.ZodType<T>, cuerpo: unknown): T {
  const r = esquema.safeParse(cuerpo);
  if (!r.success) throw new BadRequestException(r.error.issues[0]?.message);
  return r.data;
}

function descifrar(nombre: string | undefined): string {
  try {
    return decodeURIComponent(nombre ?? '');
  } catch {
    return '';
  }
}

export const COOKIE_SEGURA = Symbol('COOKIE_SEGURA');
const COOKIE = 'landu_zona';
const sesionDe = (cookies: string | undefined) =>
  new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(cookies ?? '')?.[1] ?? null;

/**
 * La zona de cada empresa. La sesión va en una cookie que el código de la página no puede leer.
 * Por defecto una ruta es solo de responsables (`quien`); las que usa cualquier empleado lo dicen (`quienSea`).
 * Es `SameSite=Lax`: la web y el servicio tienen que publicarse bajo el mismo dominio (`x.es` y `api.x.es`).
 */
@Controller('zona')
export class ZonaController {
  constructor(
    @Inject(ZonaService) private readonly zona: ZonaService,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(AsistenteService) private readonly asistente: AsistenteService,
    @Inject(IdeasService) private readonly ideas: IdeasService,
    @Inject(PersonasService) private readonly personas: PersonasService,
    @Inject(ConexionService) private readonly conexion: ConexionService,
    @Inject(GuardadasService) private readonly guardadas: GuardadasService,
    @Inject(RegistroService) private readonly altaPropia: RegistroService,
    @Inject(COOKIE_SEGURA) private readonly segura: boolean,
  ) {}

  private cookie(valor: string, segundos: number): string {
    const base = `${COOKIE}=${valor}; Path=/zona; HttpOnly; SameSite=Lax; Max-Age=${segundos}`;
    return this.segura ? `${base}; Secure` : base;
  }

  @Post('entrar')
  @HttpCode(204)
  async entrar(
    @Body() cuerpo: unknown,
    @Res({ passthrough: true }) res: { header: (n: string, v: string) => unknown },
  ): Promise<void> {
    const sesion = await this.zona.entrar(leer(EntrarZonaSchema, cuerpo).enlace);
    res.header('Set-Cookie', this.cookie(sesion, SESION_MS / 1000));
  }

  /** Contesta igual exista o no el correo: no sirve para averiguar quién trabaja con Landu. */
  @Post('pedir-enlace')
  @HttpCode(204)
  async pedirEnlace(@Body() cuerpo: unknown): Promise<void> {
    const { correo } = leer(PedirEnlaceSchema, cuerpo);
    if (!this.avisos.hayCorreo) throw new ServiceUnavailableException();
    await this.personas.admitir(correo);
    await this.avisos.mandarEnlace({ correo });
    await this.altaPropia.repetir(correo);
  }

  /** Para que la web ofrezca registrarse solo cuando se puede. */
  @Get('registro/abierto')
  registroAbierto() {
    return { abierto: this.altaPropia.abierto };
  }

  @Post('registro')
  @HttpCode(204)
  async registrar(@Body() cuerpo: unknown): Promise<void> {
    await this.altaPropia.pedir(leer(RegistroSchema, cuerpo));
  }

  @Post('salir')
  @HttpCode(204)
  async salir(
    @Headers('cookie') cookies: string | undefined,
    @Res({ passthrough: true }) res: { header: (n: string, v: string) => unknown },
  ): Promise<void> {
    await this.zona.salir(sesionDe(cookies));
    res.header('Set-Cookie', this.cookie('', 0));
  }

  /** Lo único que se puede ver y hacer, además de salir, antes de aceptarlas. */
  @Get('condiciones')
  @Header('Cache-Control', 'no-store')
  async condiciones(@Headers('cookie') cookies: string | undefined) {
    return this.zona.condiciones(sesionDe(cookies));
  }

  @Post('condiciones')
  @HttpCode(204)
  async aceptarCondiciones(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown): Promise<void> {
    await this.zona.aceptarCondiciones(sesionDe(cookies), leer(AceptarCondicionesSchema, cuerpo).version);
  }

  @Get('inicio')
  @Header('Cache-Control', 'no-store')
  async inicio(@Headers('cookie') cookies: string | undefined) {
    return this.zona.inicio(await this.zona.quienSea(sesionDe(cookies)));
  }

  @Get('pagos')
  @Header('Cache-Control', 'no-store')
  async pagos(@Headers('cookie') cookies: string | undefined) {
    return this.zona.pagos(await this.zona.quien(sesionDe(cookies)));
  }

  @Get('relaciones')
  @Header('Cache-Control', 'no-store')
  async relaciones(@Headers('cookie') cookies: string | undefined) {
    return this.zona.relaciones(await this.zona.quien(sesionDe(cookies)));
  }

  @Put('relaciones/:id')
  async confiar(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.zona.confiar(yo, id, leer(ConfianzaSchema, cuerpo).confianza);
  }

  @Put('ajustes')
  @HttpCode(204)
  async ajustar(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown): Promise<void> {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    await this.zona.ajustar(yo, leer(AjustesSchema, cuerpo));
  }

  @Post('asistente')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async preguntar(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    return this.asistente.contestar(yo, leer(PeticionAsistenteSchema, cuerpo));
  }

  /** Lo que dice un audio. El audio no se guarda. */
  @Post('asistente/voz')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async escuchar(
    @Headers('cookie') cookies: string | undefined,
    @Headers('x-nombre') nombre: string | undefined,
    @Headers('content-type') tipo: string | undefined,
    @Body() contenido: Readable,
  ) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    if (tipo !== 'application/octet-stream') throw new BadRequestException();
    return this.asistente.escuchar(yo, descifrar(nombre), contenido);
  }

  /** El texto de un documento, para contarlo con el reto. Aquí no se guarda: se adjunta después, a la idea. */
  @Post('asistente/leer')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async leerDocumento(
    @Headers('cookie') cookies: string | undefined,
    @Headers('x-nombre') nombre: string | undefined,
    @Headers('content-type') tipo: string | undefined,
    @Body() contenido: Readable,
  ) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    if (tipo !== 'application/octet-stream') throw new BadRequestException();
    return this.asistente.leer(yo, leer(NombreArchivoSchema, descifrar(nombre)), contenido);
  }

  // ---------- Ideas: las propone cualquiera de la empresa ----------

  @Get('ideas')
  @Header('Cache-Control', 'no-store')
  async verIdeas(@Headers('cookie') cookies: string | undefined) {
    return { ideas: await this.ideas.lista(await this.zona.quienSea(sesionDe(cookies))) };
  }

  @Get('ideas/:id')
  @Header('Cache-Control', 'no-store')
  async verIdea(@Headers('cookie') cookies: string | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.ideas.una(await this.zona.quienSea(sesionDe(cookies)), id);
  }

  @Post('ideas')
  async crearIdea(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    return this.ideas.crear(yo, leer(NuevaIdeaSchema, cuerpo));
  }

  @Post('ideas/:id/acciones')
  @HttpCode(200)
  async actuarIdea(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    return this.ideas.actuar(yo, id, leer(PeticionIdeaSchema, cuerpo));
  }

  @Post('ideas/:id/mensajes')
  @HttpCode(200)
  async conversar(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    return this.ideas.conversar(yo, id, leer(MensajeIdeaSchema, cuerpo).texto);
  }

  /** El contenido va tal cual en el cuerpo y el nombre, codificado, en una cabecera. */
  @Post('ideas/:id/archivos')
  async adjuntar(
    @Headers('cookie') cookies: string | undefined,
    @Headers('x-nombre') nombre: string | undefined,
    @Headers('content-type') tipo: string | undefined,
    @Headers('content-length') ocupa: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() contenido: Readable,
  ) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    if (tipo !== 'application/octet-stream') throw new BadRequestException();
    return this.ideas.adjuntar(yo, id, leer(NombreArchivoSchema, descifrar(nombre)), contenido, Number(ocupa) || 0);
  }

  @Delete('ideas/:id/archivos/:archivo')
  async quitarArchivo(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('archivo', ParseUUIDPipe) archivo: string,
  ) {
    return this.ideas.quitarArchivo(await this.zona.quienSea(sesionDe(cookies)), id, archivo);
  }

  @Get('archivos/:id')
  async verArchivo(
    @Headers('cookie') cookies: string | undefined,
    @Headers('range') rango: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Parameters<typeof mandar>[0],
  ): Promise<void> {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    await mandar(
      res,
      await (yo.parte === 'cliente' ? this.ideas.abrirArchivo(yo, id) : this.retos.abrirArchivo(yo, id)),
      rango,
    );
  }

  @Put('perfil')
  @HttpCode(204)
  async cambiarPerfil(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown): Promise<void> {
    const yo = await this.zona.quien(sesionDe(cookies));
    await this.zona.cambiarPerfil(yo, leer(PerfilSchema, cuerpo));
  }

  @Put('empresa')
  @HttpCode(204)
  async cambiarDatos(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown): Promise<void> {
    const yo = await this.zona.quien(sesionDe(cookies));
    await this.zona.cambiarDatos(yo, leer(DatosEmpresaSchema, cuerpo));
  }

  // ---------- Licitaciones que guarda un proveedor ----------

  @Get('licitaciones')
  @Header('Cache-Control', 'no-store')
  async verGuardadas(@Headers('cookie') cookies: string | undefined) {
    return this.guardadas.lista(await this.zona.quien(sesionDe(cookies)));
  }

  @Put('licitaciones/:ruta')
  async guardarLicitacion(@Headers('cookie') cookies: string | undefined, @Param('ruta') ruta: string) {
    return this.guardadas.guardar(await this.zona.quien(sesionDe(cookies)), ruta);
  }

  @Delete('licitaciones/:ruta')
  async quitarLicitacion(@Headers('cookie') cookies: string | undefined, @Param('ruta') ruta: string) {
    return this.guardadas.quitar(await this.zona.quien(sesionDe(cookies)), ruta);
  }

  // ---------- Quién entra por la empresa ----------

  @Get('personas')
  @Header('Cache-Control', 'no-store')
  async verPersonas(@Headers('cookie') cookies: string | undefined) {
    return this.personas.lista(await this.zona.quien(sesionDe(cookies)));
  }

  @Post('personas')
  async invitar(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.personas.invitar(yo, leer(NuevaPersonaSchema, cuerpo));
  }

  @Put('personas/:id')
  async cambiarPersona(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.personas.cambiar(yo, id, leer(CambiarPersonaSchema, cuerpo).papel);
  }

  @Put('dominio')
  async compartirDominio(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.personas.compartirDominio(yo, leer(DominioSchema, cuerpo).activo);
  }

  // ---------- Claude y ChatGPT: cada persona conecta su cuenta ----------

  @Get('conexiones')
  @Header('Cache-Control', 'no-store')
  async verConexiones(@Headers('cookie') cookies: string | undefined) {
    return this.conexion.lista(await this.zona.quienSea(sesionDe(cookies)));
  }

  @Post('conexiones/:id/quitar')
  @HttpCode(200)
  async quitarConexion(@Headers('cookie') cookies: string | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.conexion.quitar(await this.zona.quienSea(sesionDe(cookies)), id);
  }

  @Post('conectar')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async verSolicitud(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    return this.conexion.solicitud(yo, leer(SolicitudConexionSchema, cuerpo).solicitud);
  }

  @Post('conectar/decidir')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async decidirConexion(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quienSea(sesionDe(cookies));
    const { solicitud, acepta } = leer(DecidirConexionSchema, cuerpo);
    return this.conexion.decidir(yo, solicitud, acepta);
  }

  @Get('retos/:id')
  @Header('Cache-Control', 'no-store')
  async reto(@Headers('cookie') cookies: string | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.retos.uno(await this.zona.quien(sesionDe(cookies)), id);
  }

  @Post('retos/:id/acciones')
  @HttpCode(200)
  async actuarReto(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.retos.actuar(yo, id, leer(AccionRetoSchema, cuerpo));
  }

  /** La IA lee la prueba de quien se presenta y le pregunta por lo que ha contestado. */
  @Post('retos/:id/entrevista')
  @HttpCode(200)
  async entrevistar(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.asistente.repreguntar(yo, id, leer(EntrevistaSchema, cuerpo).respuestas);
  }

  @Get('proyectos/:id')
  @Header('Cache-Control', 'no-store')
  async proyecto(@Headers('cookie') cookies: string | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.zona.proyecto(await this.zona.quien(sesionDe(cookies)), id);
  }

  @Post('proyectos/:id/acciones')
  @HttpCode(200)
  async actuar(
    @Headers('cookie') cookies: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    const yo = await this.zona.quien(sesionDe(cookies));
    const { version, accion } = leer(PeticionAccionSchema, cuerpo);
    return this.zona.actuar(yo, id, version, accion);
  }
}

/** Un proveedor pide entrar desde la web pública. */
@Controller('altas')
export class AltasController {
  constructor(@Inject(AltasService) private readonly altas: AltasService) {}

  @Post()
  async pedir(@Body() cuerpo: unknown): Promise<{ recibido: true }> {
    await this.altas.pedir(leer(SolicitudAltaSchema, cuerpo));
    return { recibido: true };
  }
}

/** Lo que hace Landu: dar de alta empresas y proyectos, y mediar. Usa la sesión del panel. */
@Controller('panel/plataforma')
export class PlataformaController {
  constructor(
    @Inject(ZonaService) private readonly zona: ZonaService,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(AltasService) private readonly altas: AltasService,
    @Inject(PanelService) private readonly panel: PanelService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  ver(@Headers('authorization') sesion: string) {
    this.panel.comprobarSesion(sesion);
    return this.zona.plataforma();
  }

  @Post('empresas')
  crearEmpresa(@Headers('authorization') sesion: string, @Body() cuerpo: unknown) {
    this.panel.comprobarSesion(sesion);
    return this.zona.crearEmpresa(leer(AltaEmpresaSchema, cuerpo));
  }

  @Post('empresas/:id/accesos')
  @Header('Cache-Control', 'no-store')
  crearAcceso(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    this.panel.comprobarSesion(sesion);
    return this.altas.darAcceso(id, leer(AltaAccesoSchema, cuerpo));
  }

  @Post('altas/:id')
  @HttpCode(204)
  resolverAlta(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    this.panel.comprobarSesion(sesion);
    return this.altas.resolver(id, leer(ResolverAltaSchema, cuerpo).acepta);
  }

  @Post('retos')
  crearReto(@Headers('authorization') sesion: string, @Body() cuerpo: unknown) {
    this.panel.comprobarSesion(sesion);
    return this.retos.crear(leer(AltaRetoSchema, cuerpo));
  }

  @Post('retos/:id/acciones')
  @HttpCode(200)
  actuarReto(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    this.panel.comprobarSesion(sesion);
    return this.retos.actuarLandu(id, leer(PeticionRetoLanduSchema, cuerpo));
  }

  @Get('archivos/:id')
  async verArchivo(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Parameters<typeof mandar>[0],
  ): Promise<void> {
    this.panel.comprobarSesion(sesion);
    await mandar(res, await this.retos.abrirParaLandu(id));
  }

  @Post('archivos/:id/compartir')
  @HttpCode(204)
  compartir(@Headers('authorization') sesion: string, @Param('id', ParseUUIDPipe) id: string, @Body() cuerpo: unknown) {
    this.panel.comprobarSesion(sesion);
    return this.retos.compartir(id, leer(CompartirSchema, cuerpo).nombre);
  }

  @Post('proyectos')
  crearProyecto(@Headers('authorization') sesion: string, @Body() cuerpo: unknown) {
    this.panel.comprobarSesion(sesion);
    return this.zona.crearProyecto(leer(AltaProyectoSchema, cuerpo));
  }

  @Post('proyectos/:id/acciones')
  @HttpCode(200)
  actuar(@Headers('authorization') sesion: string, @Param('id', ParseUUIDPipe) id: string, @Body() cuerpo: unknown) {
    this.panel.comprobarSesion(sesion);
    const { version, accion } = leer(PeticionLanduSchema, cuerpo);
    return this.zona.actuarLandu(id, version, accion);
  }
}
