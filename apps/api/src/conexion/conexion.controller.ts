import { All, Body, Controller, Get, HttpException, Logger, Inject, Post, Query, Req, Res } from '@nestjs/common';
import { WEB_URL } from '../retos/retos.service';
import { IdeasService } from '../zona/ideas.service';
import { ConexionService, FalloOAuth, PERMISO } from './conexion.service';
import { crearConector } from './mcp';
import { NOMBRE_SKILL, skillEnZip } from './skill';

export const ORIGENES = Symbol('ORIGENES');
interface Respuesta {
  code: (n: number) => Respuesta;
  header: (n: string, v: string) => Respuesta;
  send: (cuerpo?: unknown) => unknown;
}
interface Peticion {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

/** Lo que hablan Claude y ChatGPT con Landu. Las personas usan la web; esto no lo abre nadie a mano. */
@Controller()
export class ConexionController {
  private readonly log = new Logger('Conexion');
  private readonly conector;

  constructor(
    @Inject(ConexionService) private readonly conexion: ConexionService,
    @Inject(IdeasService) ideas: IdeasService,
    @Inject(WEB_URL) private readonly web: string,
    @Inject(ORIGENES) private readonly origenes: string[],
  ) {
    this.conector = crearConector({
      proponer: (yo, texto) => ideas.proponer(yo, texto),
      suyas: (yo) => ideas.suyas(yo),
      motivo: (e) => (e instanceof HttpException && e.getStatus() === 409 ? e.message : null),
      apuntarFallo: (e) =>
        this.log.error(`Una herramienta ha fallado: ${(e as { code?: string }).code ?? (e as Error).name}`),
      web,
    });
  }

  @Get(['.well-known/oauth-protected-resource', '.well-known/oauth-protected-resource/mcp'])
  recurso() {
    return {
      resource: this.conexion.recurso,
      authorization_servers: [this.conexion.emisor],
      scopes_supported: [PERMISO],
      bearer_methods_supported: ['header'],
      resource_name: 'Landu',
    };
  }

  @Get('.well-known/oauth-authorization-server')
  servidor() {
    const e = this.conexion.emisor;
    return {
      issuer: e,
      authorization_endpoint: `${e}/oauth/autorizar`,
      token_endpoint: `${e}/oauth/llaves`,
      scopes_supported: [PERMISO],
      response_types_supported: ['code'],
      response_modes_supported: ['query'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
      code_challenge_methods_supported: ['S256'],
      client_id_metadata_document_supported: true,
      authorization_response_iss_parameter_supported: true,
    };
  }

  /** Llega el navegador de la persona. Lo que pide se guarda aquí y ella decide en la web de Landu. */
  @Get('oauth/autorizar')
  async autorizar(@Query() q: Record<string, unknown>, @Res() res: Respuesta) {
    // Sin la conexión encendida, no existe.
    void this.conexion.recurso;
    const r = await this.conexion.empezar(q);
    const ir = !r ? `${this.web}/conectar` : 'volver' in r ? r.volver : `${this.web}/conectar#${r.solicitud}`;
    return res.code(302).header('Location', ir).header('Cache-Control', 'no-store').send();
  }

  @Post('oauth/llaves')
  async llaves(@Body() cuerpo: unknown, @Res() res: Respuesta) {
    void this.conexion.recurso;
    res.header('Cache-Control', 'no-store');
    try {
      return res.code(200).send(await this.conexion.llaves(cuerpo));
    } catch (e) {
      if (e instanceof FalloOAuth) return res.code(400).send({ error: e.codigo });
      throw e;
    }
  }

  @All('mcp')
  async mcp(@Req() req: Peticion, @Res() res: Respuesta) {
    const recurso = this.conexion.recurso;
    // Una página cualquiera abierta en el navegador no puede hacerse pasar por Claude o ChatGPT.
    const origen = req.headers.origin;
    if (origen !== undefined && !this.origenes.includes(String(origen))) return res.code(403).send();
    const llave = /^Bearer ([\w-]{43})$/i.exec(String(req.headers.authorization ?? ''))?.[1] ?? null;
    const yo = await this.conexion.quien(llave);
    if (!yo) {
      const guia = `${this.conexion.emisor}/.well-known/oauth-protected-resource/mcp`;
      return res
        .code(401)
        .header(
          'WWW-Authenticate',
          `Bearer ${llave ? 'error="invalid_token", ' : ''}resource_metadata="${guia}", scope="${PERMISO}"`,
        )
        .send({ error: 'invalid_token' });
    }
    const cabeceras = new Headers();
    for (const [k, v] of Object.entries(req.headers))
      if (typeof v === 'string' && !['authorization', 'content-length', 'transfer-encoding'].includes(k))
        cabeceras.set(k, v);
    const conCuerpo = req.method === 'POST';
    const r = await this.conector.fetch(
      new Request(recurso, {
        method: req.method,
        headers: cabeceras,
        ...(conCuerpo ? { body: JSON.stringify(req.body ?? null) } : {}),
      }),
      { authInfo: { token: '', clientId: '', scopes: [PERMISO], extra: { yo } }, parsedBody: req.body },
    );
    res.code(r.status).header('Cache-Control', 'no-store');
    r.headers.forEach((v, k) => res.header(k, v));
    return res.send(Buffer.from(await r.arrayBuffer()));
  }

  /** Para que un administrador la instale a toda la empresa. No lleva ningún secreto. */
  @Get('skill/landu.zip')
  skill(@Res() res: Respuesta) {
    return res
      .header('Content-Type', 'application/zip')
      .header('Content-Disposition', `attachment; filename="${NOMBRE_SKILL}.zip"`)
      .send(Buffer.from(skillEnZip()));
  }
}
