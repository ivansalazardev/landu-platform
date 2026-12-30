import { Controller, Get, Inject, NotFoundException, Param } from '@nestjs/common';
import { LicitacionesService } from './licitaciones.service';

/** Públicas: son anuncios oficiales. */
@Controller('licitaciones')
export class LicitacionesController {
  constructor(@Inject(LicitacionesService) private readonly licitaciones: LicitacionesService) {}

  @Get()
  lista() {
    return this.licitaciones.lista();
  }

  @Get(':ruta')
  ficha(@Param('ruta') ruta: string) {
    if (!/^[a-z0-9-]{1,120}$/.test(ruta)) throw new NotFoundException();
    return this.licitaciones.ficha(ruta);
  }
}
