import { BadRequestException, Body, Controller, Get, Header, Headers, HttpCode, Inject, Post } from '@nestjs/common';
import { AbrirPlanSchema, NovedadesPlanSchema, PedirPlanSchema } from '@landu/contracts';
import { AvisosService } from '../zona/avisos.service';
import { PanelService } from './panel.service';
import { PlanesService } from './planes.service';

@Controller()
export class PlanesController {
  constructor(
    @Inject(PlanesService) private readonly planes: PlanesService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(PanelService) private readonly panel: PanelService,
  ) {}

  @Post('planes')
  @HttpCode(202)
  async pedir(@Body() cuerpo: unknown): Promise<{ recibido: true }> {
    const p = PedirPlanSchema.safeParse(cuerpo);
    if (!p.success) throw new BadRequestException(p.error.flatten());
    await this.planes.pedir(p.data);
    this.avisos.empezar();
    return { recibido: true };
  }

  @Post('planes/abrir')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  abrir(@Body() cuerpo: unknown) {
    const p = AbrirPlanSchema.safeParse(cuerpo);
    if (!p.success) throw new BadRequestException(p.error.flatten());
    return this.planes.abrir(p.data.enlace);
  }

  @Post('planes/novedades')
  @HttpCode(200)
  novedades(@Body() cuerpo: unknown) {
    const p = NovedadesPlanSchema.safeParse(cuerpo);
    if (!p.success) throw new BadRequestException(p.error.flatten());
    return this.planes.novedades(p.data.enlace, p.data.quiere);
  }

  @Get('panel/interesados')
  @Header('Cache-Control', 'no-store')
  interesados(@Headers('authorization') sesion: string) {
    this.panel.comprobarSesion(sesion);
    return this.planes.interesados();
  }
}
