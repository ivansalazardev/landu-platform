import { addBusinessDays, NOMBRE_TIPO, requisitosPendientes } from '@landu/core';
import type { RetoEntrante } from '@landu/contracts';
import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { createTransport } from 'nodemailer';
import { componer } from './carta';
import type { RetosConfig } from './config';

export interface Aviso {
  /** Sin nadie, va al correo de Landu. */
  para?: string;
  asunto: string;
  texto: string;
  html: string;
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

export function redactarAviso(reto: RetoEntrante, recibido: Date, web: string): Aviso {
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
    ...componer(
      {
        titulo: `Nuevo reto: ${reto.empresa}`,
        nombre: null,
        parrafos: [
          `${reto.empresa} ha enviado un reto. Responder como tarde el ${fecha.format(fechaLimite(recibido))} (sin contar festivos).`,
          reto.descripcion,
        ],
        datos: lineas.map(([k, v]) => [k, v || 'sin contestar']),
        boton: { texto: 'Abrir el panel', url: `${web}/panel` },
      },
      web,
    ),
    responderA: reto.email ? { name: reto.nombre, address: reto.email } : undefined,
  };
}

/**
 * A quien envía un reto desde la web. El formulario lo rellena cualquiera con el correo de cualquiera: por eso no repite
 * nada de lo que se ha escrito en él.
 */
export const CONFIRMACION = {
  asunto: 'Hemos recibido tu reto',
  texto: [
    'Gracias por contárnoslo. Una persona de Landu lo va a revisar y te escribirá con la hoja revisada en 3 días laborables.',
    'Mientras tanto, puedes ver un ejemplo de cómo es esa hoja. Nadie más verá tus datos sin que tú lo autorices.',
  ].join('\n\n'),
  ruta: 'hoja-ejemplo',
  cierre: [
    'Si quieres añadir o corregir algo, contesta a este correo.',
    'Si no has sido tú quien lo ha enviado, dínoslo también y lo borramos.',
  ],
};
/** Como mucho, tantas al día a la misma dirección: nadie puede usar el formulario para llenar el buzón de otro. */
export const CONFIRMACIONES_AL_DIA = 3;
/** Y entre todas: mandar a muchas direcciones inventadas dejaría a Landu como correo no deseado. */
export const CONFIRMACIONES_EN_TOTAL = 200;

/** Por qué ha fallado, sin el mensaje: puede llevar direcciones. */
export const motivo = (e: unknown) => {
  const { code, name } = e as { code?: string; name?: string };
  return [code, name].filter((x) => x && x !== 'Error').join(' ') || 'error';
};

/** Con plazos: mientras se envía un correo, los demás esperan. */
const clienteSes = (config: RetosConfig) =>
  new SESv2Client({
    region: config.SES_REGION,
    endpoint: config.SES_URL,
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 15_000, throwOnRequestTimeout: true },
  });

/** `null` si no hay correo configurado: los retos se guardan y el aviso queda pendiente. */
export function crearEnvio(config: RetosConfig): EnviarAviso | null {
  const from = { name: 'Landu', address: config.AVISOS_DE! };
  const transporte = config.SES_REGION
    ? createTransport({ SES: { sesClient: clienteSes(config), SendEmailCommand } }, { from })
    : config.SMTP_URL
      ? createTransport(config.SMTP_URL, { from })
      : null;
  if (!transporte) return null;
  return async (aviso) => {
    await transporte.sendMail({
      to: aviso.para ?? config.AVISOS_PARA,
      replyTo: aviso.responderA,
      subject: aviso.asunto,
      text: aviso.texto,
      html: aviso.html,
    });
  };
}
