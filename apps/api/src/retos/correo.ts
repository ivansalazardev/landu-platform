import { addBusinessDays, NOMBRE_TIPO, requisitosPendientes } from '@landu/core';
import type { RetoEntrante } from '@landu/contracts';
import { createTransport } from 'nodemailer';
import type { RetosConfig } from './config';

export interface Aviso {
  /** Sin nadie, va al correo de Landu. */
  para?: string;
  asunto: string;
  texto: string;
  responderA?: { name: string; address: string };
}
export type EnviarAviso = (aviso: Aviso) => Promise<void>;

const DIAS_RESPUESTA = 3;
export const fechaLimite = (recibido: Date) => addBusinessDays(recibido, DIAS_RESPUESTA);

/** Los códigos del formulario, en palabras. */
const EN_PALABRAS: Record<string, string> = {
  menos_15: 'menos de 15.000 €',
  '15_40': 'entre 15.000 y 40.000 €',
  '40_100': 'entre 40.000 y 100.000 €',
  mas_100: 'más de 100.000 €',
  no_se: 'todavía no lo sabe',
  menos_3: 'en menos de 3 meses',
  '3_6': 'entre 3 y 6 meses',
  mas_6: 'más adelante',
  sin_fecha: 'sin fecha',
  '1_19': 'menos de 20 personas',
  '20_49': 'de 20 a 49 personas',
  '50_249': 'de 50 a 249 personas',
  '250_mas': '250 personas o más',
  logistica: 'logística y transporte',
  construccion: 'construcción',
  turismo: 'turismo y hostelería',
  si: 'sí',
};
const enPalabras = (codigo: string) => EN_PALABRAS[codigo] ?? codigo;

export function redactarAviso(reto: RetoEntrante, recibido: Date): Aviso {
  const fecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' });
  const coste =
    reto.costeAnualEur === null
      ? 'sin calcular'
      : `${new Intl.NumberFormat('es-ES').format(reto.costeAnualEur)} € al año`;
  const faltan = requisitosPendientes(reto);
  const lineas: [string, string][] = [
    ['Tipo de reto', NOMBRE_TIPO[reto.problema]],
    ['Coste', coste],
    [
      'Cifras',
      Object.entries(reto.cifras)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', '),
    ],
    ['Qué han probado', reto.intentos],
    ['Quién decide', reto.quienDecide],
    ['Presupuesto', enPalabras(reto.presupuesto)],
    ['Fecha para decidir', enPalabras(reto.fechaDecision)],
    ['Provincia', reto.provincia],
    ['Sector', enPalabras(reto.sector)],
    ['Plantilla', enPalabras(reto.plantilla)],
    ['Ya han firmado o empezado algo', enPalabras(reto.yaComprometido)],
    ['Falta para pedir ofertas', faltan.join(', ') || 'nada'],
    ['Contacto', [reto.nombre, reto.email, reto.telefono].filter(Boolean).join(', ')],
  ];
  return {
    asunto: `Nuevo reto: ${reto.empresa}`,
    texto: [
      `${reto.empresa} ha enviado un reto. Responder como tarde el ${fecha.format(fechaLimite(recibido))} (sin contar festivos).`,
      '',
      reto.descripcion,
      '',
      ...lineas.map(([k, v]) => `${k}: ${v || 'sin contestar'}`),
    ].join('\n'),
    responderA: reto.email ? { name: reto.nombre, address: reto.email } : undefined,
  };
}

/** `null` si no hay correo configurado: los retos se guardan y el aviso queda pendiente. */
export function crearEnvio(config: RetosConfig): EnviarAviso | null {
  if (!config.SMTP_URL) return null;
  const transporte = createTransport(config.SMTP_URL, { from: config.AVISOS_DE });
  return async (aviso) => {
    await transporte.sendMail({
      to: aviso.para ?? config.AVISOS_PARA,
      replyTo: aviso.responderA,
      subject: aviso.asunto,
      text: aviso.texto,
    });
  };
}
