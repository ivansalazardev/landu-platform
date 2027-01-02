import type { ReactNode } from 'react';
import { AlVer } from './AlVer';

const PASOS: { titulo: string; texto: string; pantalla: ReactNode }[] = [
  {
    titulo: 'Eliges',
    texto: 'Dos o tres opciones comparadas por lo mismo: coste a tres años, plazo y resultado comprometido.',
    pantalla: (
      <table>
        <thead>
          <tr>
            <th scope="col">Propuesta</th>
            <th scope="col">A tres años</th>
            <th scope="col">Plazo</th>
            <th scope="col">Promete</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Equipo A</th>
            <td>41.000 €</td>
            <td>5 meses</td>
            <td>Leer el 80 % solo</td>
          </tr>
          <tr className="elegida">
            <th scope="row">Equipo B</th>
            <td>36.500 €</td>
            <td>3 meses</td>
            <td>Leer el 90 % solo</td>
          </tr>
          <tr>
            <th scope="row">Equipo C</th>
            <td>29.000 €</td>
            <td>4 meses</td>
            <td>Sin compromiso</td>
          </tr>
        </tbody>
      </table>
    ),
  },
  {
    titulo: 'Firmas',
    texto: 'Un acuerdo con entregas, fechas y qué ocurre si algo no se cumple.',
    pantalla: (
      <ul className="clausulas">
        <li>
          <b>Qué se entrega</b>
          Lectura automática de pedidos, conectada al programa de gestión
        </li>
        <li>
          <b>Cuándo</b>
          Tres entregas, la última el 30 de abril
        </li>
        <li>
          <b>Si se retrasa</b>
          Esa entrega baja de precio cada semana
        </li>
        <li>
          <b>Si deja de funcionar</b>
          Responde en 4 horas laborables
        </li>
      </ul>
    ),
  },
  {
    titulo: 'Se construye',
    texto: 'Cada pago va ligado a una entrega que tú das por buena. Se lo haces directamente al proveedor.',
    pantalla: (
      <ol className="entregas">
        <li className="hecha">
          <b>Prueba con 200 pedidos reales</b>
          Aprobada. Importe: 6.000 €
        </li>
        <li className="hecha">
          <b>Conexión con el programa de gestión</b>
          Aprobada. Importe: 9.000 €
        </li>
        <li>
          <b>Puesta en marcha con todo el equipo</b>
          La estás revisando. Importe: 7.500 €
        </li>
      </ol>
    ),
  },
  {
    titulo: 'Funciona, o se arregla',
    texto:
      'Si el servicio falla o se queda a medias, mediamos con el proveedor y, si no tiene arreglo, buscamos sustituto.',
    pantalla: (
      <ol className="incidencia">
        <li>
          <span>9:12</span>
          Avisas: no entran los pedidos de un cliente
        </li>
        <li>
          <span>9:40</span>
          El proveedor responde y lo está mirando
        </li>
        <li>
          <span>11:05</span>
          Vuelven a entrar. Tú lo confirmas
        </li>
        <li className="hecha">
          <span>12:00</span>
          Landu apunta la causa y vigila que no se repita
        </li>
      </ol>
    ),
  },
];

/** Un mismo proyecto inventado, de la elección al soporte. */
export function Relato() {
  return (
    <ol className="relato">
      {PASOS.map((p) => (
        <li key={p.titulo}>
          <AlVer className="pantalla">{p.pantalla}</AlVer>
          <div>
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
