import { Inject, Injectable } from '@nestjs/common';
import { calcularReputacion, publica, type Parte, type ReputacionPublica } from '@landu/core';
import { ProyectosRepo } from './proyectos.repo';

/** Lo que los demás pueden ver de una empresa. */
@Injectable()
export class FamaService {
  constructor(@Inject(ProyectosRepo) private readonly repo: ProyectosRepo) {}

  async publicas(ids: string[], parte: Parte): Promise<(id: string) => ReputacionPublica> {
    const ahora = new Date();
    const proyectos = await this.repo.deEmpresas(ids);
    return (id) =>
      publica(
        calcularReputacion(
          proyectos.filter((p) => p[parte].id === id),
          parte,
          ahora,
        ),
      );
  }
}
