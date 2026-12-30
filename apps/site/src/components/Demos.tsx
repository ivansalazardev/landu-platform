import type { CSSProperties, ReactNode } from 'react';

const tras = (s: number) => ({ animationDelay: `${s}s` }) as CSSProperties;

const SENSORES = [
  {
    sitio: 'Cámara de frío',
    mide: 'Temperatura',
    valor: '8,4 °C',
    curva: 'M0 30L20 29L40 31L60 28L80 24L100 16L120 7',
    alerta: true,
  },
  { sitio: 'Cuadro eléctrico', mide: 'Consumo', valor: '42 kW', curva: 'M0 22L20 16L40 24L60 18L80 23L100 17L120 20' },
  { sitio: 'Depósito', mide: 'Nivel', valor: '71 %', curva: 'M0 10L20 12L40 15L60 17L80 20L100 22L120 24' },
];

function Sensores() {
  return (
    <div className="demo sensores">
      <p className="rotulo">
        <span>Sensores instalados</span>
        <span>Panel en directo</span>
      </p>
      {SENSORES.map((s, i) => (
        <div key={s.sitio} className={s.alerta ? 'alerta' : undefined}>
          <span className="aparato">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <rect x="9" y="22" width="30" height="20" rx="4" />
              <circle cx="24" cy="32" r="4" />
              <path d="M17 16a10 10 0 0 1 14 0M12 10a17 17 0 0 1 24 0" />
            </svg>
            <b>{s.sitio}</b>
          </span>
          <i className="cable">
            <i style={tras(i * 0.35)} />
          </i>
          <span className="lectura">
            <span>
              {s.mide}
              <b>{s.valor}</b>
            </span>
            <svg viewBox="0 0 120 40" aria-hidden="true">
              <path d={s.curva} pathLength={1} style={tras(0.4 + i * 0.2)} />
            </svg>
          </span>
        </div>
      ))}
      <p className="remate" style={tras(1.6)}>
        <b>Aviso en el móvil:</b> la cámara de frío ha pasado de 5 °C. Revisa la puerta.
      </p>
    </div>
  );
}

const AGENTES = [
  ['Agente que lee', '40 cajas, referencia A-12, para el jueves'],
  ['Agente que comprueba', 'Hay 62 en almacén y el precio es correcto'],
  ['Agente que tramita', 'Pedido 1042 creado y cliente avisado'],
] as const;

function Agentes() {
  return (
    <div className="demo agentes">
      <p className="correo">
        <span>Correo de un cliente, 9:02</span>
        «Hola, ¿me mandáis 40 cajas de la A‑12 para el jueves?»
      </p>
      <ol>
        {AGENTES.map(([quien, hace], i) => (
          <li key={quien} style={tras(0.5 + i * 0.7)}>
            <b>{quien}</b>
            {hace}
          </li>
        ))}
      </ol>
      <p className="duda" style={tras(2.7)}>
        Si algo no cuadra, se para y pregunta a una persona.
      </p>
    </div>
  );
}

const PEDIDOS = [
  ['1042', 'Reservado', 'Emitida'],
  ['1041', 'Enviado', 'Cobrada'],
  ['1040', 'Enviado', 'Cobrada'],
];

function Erp() {
  return (
    <div className="demo erp">
      <div className="ventana">
        <p>
          <b>Pedidos</b>
          <span>Almacén</span>
          <span>Compras</span>
          <span>Facturas</span>
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Pedido</th>
              <th scope="col">Almacén</th>
              <th scope="col">Factura</th>
            </tr>
          </thead>
          <tbody>
            {PEDIDOS.map(([n, almacen, factura], i) => (
              <tr key={n} className={i ? undefined : 'nuevo'}>
                <th scope="row">{n}</th>
                <td>
                  <span style={i ? undefined : tras(1)}>{almacen}</span>
                </td>
                <td>
                  <span style={i ? undefined : tras(1.7)}>{factura}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="remate" style={tras(2.3)}>
        <b>Entra un pedido</b> y se reservan las cajas, se repone lo que falta y sale la factura.
      </p>
    </div>
  );
}

function Movil() {
  return (
    <div className="demo partes">
      <div className="movil">
        <b>Parte de trabajo</b>
        <span>Caldera, calle Mayor 12</span>
        <svg viewBox="0 0 150 66" className="foto" role="img" aria-label="Foto de la avería">
          <rect width="150" height="66" rx="5" />
          <path d="M42 14h38v42H42zM52 24h18M61 34v10M80 46h40M108 46V22" />
          <circle cx="108" cy="46" r="7" />
        </svg>
        <span className="firma">
          Firma del cliente
          <svg viewBox="0 0 150 30" aria-hidden="true">
            <path
              d="M12 22C22 2 32 2 28 18S44 6 52 14s10 8 18-2 12 12 22 4 18-8 34-2"
              pathLength={1}
              style={tras(0.5)}
            />
          </svg>
        </span>
        <em>Enviar</em>
      </div>
      <ol className="oficina">
        <li style={tras(1.7)}>
          <b>Llega a la oficina</b>
          Parte 318, con foto y firma
        </li>
        <li style={tras(2.1)}>
          <b>Descuenta el material</b>
          Una válvula menos en la furgoneta
        </li>
        <li style={tras(2.5)}>
          <b>Prepara la factura</b>
          Lista para revisar y enviar
        </li>
      </ol>
    </div>
  );
}

export interface Ejemplo {
  reto: string;
  /** Lo que se construye, dicho como lo llamaría el cliente. */
  solucion: string;
  recibes: string[];
  equipo: [perfil: string, aporta: string][];
  demo: ReactNode;
}

/** Soluciones posibles, con datos inventados. No son clientes ni trabajos hechos; la página lo dice. */
export const EJEMPLOS: Ejemplo[] = [
  {
    reto: 'Copiamos cada pedido del correo a nuestro programa',
    solucion: 'Un sistema de agentes de IA que tramita los pedidos',
    recibes: ['Agentes conectados a tu correo', 'Pedidos creados en tu programa', 'Una bandeja con los casos dudosos'],
    equipo: [
      ['Inteligencia artificial', 'Crea los agentes'],
      ['Integración', 'Los conecta a tus programas'],
      ['Administración', 'Pone las normas'],
    ],
    demo: <Agentes />,
  },
  {
    reto: 'Apuntamos las lecturas a mano y nos enteramos tarde de los fallos',
    solucion: 'Una red de sensores que avisa sola',
    recibes: [
      'Sensores instalados y conectados',
      'Un panel con los datos en directo',
      'Avisos en el móvil con tus límites',
    ],
    equipo: [
      ['Sensórica', 'Elige e instala los equipos'],
      ['Datos', 'Distingue lo normal de un fallo'],
      ['Mantenimiento', 'Fija los límites'],
    ],
    demo: <Sensores />,
  },
  {
    reto: 'Pedidos, almacén y facturas van en hojas de cálculo distintas',
    solucion: 'Un ERP a tu medida',
    recibes: ['Un solo programa para todo el equipo', 'Tus datos de ahora, ya cargados', 'Formación y soporte'],
    equipo: [
      ['Procesos', 'Ordena cómo trabajáis'],
      ['Desarrollo de software', 'Construye el programa'],
      ['Migración de datos', 'Pasa y limpia las hojas'],
    ],
    demo: <Erp />,
  },
  {
    reto: 'Los partes se rellenan en papel y luego hay que teclearlos',
    solucion: 'Una aplicación móvil para el equipo que está fuera',
    recibes: [
      'La aplicación para Android y iPhone',
      'Partes con foto y firma, también sin cobertura',
      'Conexión con tu facturación',
    ],
    equipo: [
      ['Diseño de producto', 'La hace rápida de usar'],
      ['Desarrollo móvil', 'Construye la aplicación'],
      ['Ciberseguridad', 'Protege los datos del cliente'],
    ],
    demo: <Movil />,
  },
];
