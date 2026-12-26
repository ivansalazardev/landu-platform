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
} from '@nestjs/common';
import {
  AltaAccesoSchema,
  AltaEmpresaSchema,
  AltaProyectoSchema,
  ConfianzaSchema,
  EntrarZonaSchema,
  PeticionAccionSchema,
  PeticionLanduSchema,
} from '@landu/contracts';
import type { z } from 'zod';
import { PanelService } from '../retos/panel.service';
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

/** Lo que hace Landu: dar de alta empresas y proyectos, y mediar. Usa la sesión del panel. */
@Controller('panel/plataforma')
export class PlataformaController {
  constructor(
    @Inject(ZonaService) private readonly zona: ZonaService,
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
    return this.zona.crearAcceso(id, leer(AltaAccesoSchema, cuerpo).persona);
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
