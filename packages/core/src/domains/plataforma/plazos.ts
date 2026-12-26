/** Plazos en hora de Madrid, de lunes a viernes y de 9 a 18. No descuentan festivos. */
const ZONA = 'Europe/Madrid';
const ABRE = 9;
const CIERRA = 18;
const HORA = 3_600_000;
const DIA = 24 * HORA;

const formato = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** La hora del reloj de Madrid, guardada como si fuera UTC para poder sumar sin sorpresas. */
function aReloj(fecha: Date): number {
  const p = Object.fromEntries(formato.formatToParts(fecha).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
}

function deReloj(reloj: number): Date {
  const desfase = (t: number) => aReloj(new Date(t)) - t;
  const aproximada = reloj - desfase(reloj);
  return new Date(reloj - desfase(aproximada));
}

/** Un día (AAAA-MM-DD) y una hora (HH:MM) de Madrid, como instante. */
export const instanteMadrid = (dia: string, hora: string): Date =>
  deReloj(Date.parse(`${dia}T${hora.slice(0, 5)}:00Z`));

const esFinde = (reloj: number) => [0, 6].includes(new Date(reloj).getUTCDay());
const inicioDia = (reloj: number) => Math.floor(reloj / DIA) * DIA;

/** Día de Madrid en formato AAAA-MM-DD. */
export const diaMadrid = (fecha: string | Date): string => new Date(aReloj(new Date(fecha))).toISOString().slice(0, 10);

export function sumarHorasLaborables(desde: string | Date, horas: number): Date {
  let t = aReloj(new Date(desde));
  let falta = horas * HORA;
  for (;;) {
    const dia = inicioDia(t);
    t = Math.max(t, dia + ABRE * HORA);
    const queda = esFinde(t) ? 0 : dia + CIERRA * HORA - t;
    if (queda >= falta) return deReloj(t + falta);
    falta -= Math.max(0, queda);
    t = dia + DIA;
  }
}

/** Hasta el final del día laborable número `dias`, sin contar el día de partida. */
export function sumarDiasLaborables(desde: string | Date, dias: number): Date {
  let dia = inicioDia(aReloj(new Date(desde)));
  for (let faltan = dias; faltan > 0;) {
    dia += DIA;
    if (!esFinde(dia)) faltan -= 1;
  }
  return deReloj(dia + DIA - 1000);
}
