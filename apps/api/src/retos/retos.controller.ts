import { BadRequestException, Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { RetoEntranteSchema } from '@landu/contracts';
import { AvisosService } from '../zona/avisos.service';
import { RetosService } from './retos.service';

@Controller('retos')
export class RetosController {
  constructor(
    @Inject(RetosService) private readonly retos: RetosService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
  ) {}

  @Post()
  @HttpCode(201)
  async recibir(@Body() cuerpo: unknown): Promise<{ recibido: true }> {
    const reto = RetoEntranteSchema.safeParse(cuerpo);
    if (!reto.success) throw new BadRequestException(reto.error.flatten());
    await this.retos.guardar(reto.data);
    // El reto ya está a salvo: el correo no hace esperar a quien lo envía.
    void this.retos.avisarPendientes();
    this.avisos.empezar();
    return { recibido: true };
  }
}
