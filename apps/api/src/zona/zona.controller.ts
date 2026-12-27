import {
  BadRequestException,
  Body,
  Controller,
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
  AccionRetoSchema,
  AjustesSchema,
  AltaAccesoSchema,
  AltaEmpresaSchema,
  AltaProyectoSchema,
  AltaRetoSchema,
  ConfianzaSchema,
  EntrarZonaSchema,
  PedirEnlaceSchema,
  PeticionAsistenteSchema,
  PeticionAccionSchema,
  PeticionLanduSchema,
  PeticionRetoLanduSchema,
  ResolverAltaSchema,
  RetoDesdeZonaSchema,
  SolicitudAltaSchema,
} from '@landu/contracts';
import type { z } from 'zod';
import { AsistenteService } from '../asistente/asistente.service';
import { PanelService } from '../retos/panel.service';
import { AltasService } from './altas.service';
import { AvisosService } from './avisos.service';
import { RetosZonaService } from './retos-zona.service';
import { SESION_MS, ZonaService } from './zona.service';

function leer<T>(esquema: z.ZodType<T, z.ZodTypeDef, unknown>, cuerpo: unknown): T {
  const r = esquema.safeParse(cuerpo);
  if (!r.success) throw new BadRequestException(r.error.issues[0]?.message);
  return r.data;
}

export const COOKIE_SEGURA = Symbol('COOKIE_SEGURA');
const COOKIE = 'landu_zona';
const sesionDe = (cookies: string | undefined) =>
  new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(cookies ?? '')?.[1] ?? null;

/**
 * La zona de cada empresa. La sesión va en una cookie que el código de la página no puede leer.
 * Es `SameSite=Lax`: la web y el servicio tienen que publicarse bajo el mismo dominio (`x.es` y `api.x.es`).
 */
@Controller('zona')
export class ZonaController {
  constructor(
    @Inject(ZonaService) private readonly zona: ZonaService,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(AsistenteService) private readonly asistente: AsistenteService,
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
    await this.avisos.mandarEnlace(correo);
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

  @Get('inicio')
  @Header('Cache-Control', 'no-store')
  async inicio(@Headers('cookie') cookies: string | undefined) {
    return this.zona.inicio(await this.zona.quien(sesionDe(cookies)));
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
    const yo = await this.zona.quien(sesionDe(cookies));
    await this.zona.ajustar(yo, leer(AjustesSchema, cuerpo).avisarRetos);
  }

  @Post('asistente')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async preguntar(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown) {
    const yo = await this.zona.quien(sesionDe(cookies));
    return this.asistente.contestar(yo, leer(PeticionAsistenteSchema, cuerpo));
  }

  /** Un reto nuevo, contado desde dentro. Llega a Landu igual que los de la web. */
  @Post('retos')
  @HttpCode(204)
  async contarReto(@Headers('cookie') cookies: string | undefined, @Body() cuerpo: unknown): Promise<void> {
    const yo = await this.zona.quien(sesionDe(cookies));
    await this.zona.contarReto(yo, leer(RetoDesdeZonaSchema, cuerpo));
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
