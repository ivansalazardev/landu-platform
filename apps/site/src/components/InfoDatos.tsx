import { RUTAS } from '@/lib/rutas';
import { leerTitular } from '@/lib/titular';
import { Correo } from './Legal';

/** Lo mínimo que hay que saber antes de enviar un formulario. El resto, en la política de privacidad. */
export async function InfoDatos({ para }: { para: string }) {
  const { nombre } = await leerTitular();
  return (
    <p className="info-datos">
      <b>Tus datos.</b> Responsable: {nombre}, titular de Landu. Los usamos para {para}. Puedes acceder a ellos,
      corregirlos, borrarlos u oponerte en <Correo />. Más información en la{' '}
      <a href={RUTAS.privacidad}>política de privacidad</a>.
    </p>
  );
}
