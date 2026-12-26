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
} from '@nestjs/common';
import { RevisionRetoSchema, type RevisionReto } from '@landu/contracts';
import { PanelService } from './panel.service';

function leerRevision(cuerpo: unknown): RevisionReto {
  const r = RevisionRetoSchema.safeParse(cuerpo);
  if (!r.success) throw new BadRequestException(r.error.flatten());
  return r.data;
}

@Controller('panel')
export class PanelController {
  constructor(@Inject(PanelService) private readonly panel: PanelService) {}

  @Post('entrar')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  entrar(@Body() cuerpo: { clave?: unknown } | undefined) {
    return { sesion: this.panel.entrar(cuerpo?.clave) };
  }

  @Get('retos')
  @Header('Cache-Control', 'no-store')
  listar(@Headers('authorization') sesion: string) {
    this.panel.comprobarSesion(sesion);
    return this.panel.listar();
  }

  @Put('retos/:id/revision')
  revisar(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    this.panel.comprobarSesion(sesion);
    return this.panel.revisar(id, leerRevision(cuerpo));
  }

  @Put('retos/:id/archivado')
  archivar(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: { archivado?: unknown } | undefined,
  ) {
    this.panel.comprobarSesion(sesion);
    if (typeof cuerpo?.archivado !== 'boolean') throw new BadRequestException();
    return this.panel.archivar(id, cuerpo.archivado);
  }

  @Post('retos/:id/hoja')
  @HttpCode(200)
  entregar(
    @Headers('authorization') sesion: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cuerpo: unknown,
  ) {
    this.panel.comprobarSesion(sesion);
    return this.panel.entregar(id, leerRevision(cuerpo));
  }
}

/** Lo que abre el cliente con su enlace. El token largo es lo que da acceso. */
@Controller('hojas')
export class HojasController {
  constructor(@Inject(PanelService) private readonly panel: PanelService) {}

  @Get(':token')
  @Header('Cache-Control', 'no-store')
  hoja(@Param('token') token: string) {
    return this.panel.hoja(token);
  }
}
