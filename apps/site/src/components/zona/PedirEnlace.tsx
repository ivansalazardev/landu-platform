import { useState } from 'react';
import { ErrorZona, zonaApi, type ZonaApi } from '@/lib/zona-api';

export function PedirEnlace({ api = zonaApi }: { api?: ZonaApi }) {
  const [correo, setCorreo] = useState('');
  const [estado, setEstado] = useState<'inicial' | 'enviando' | 'enviado' | number>('inicial');
  if (estado === 'enviado')
    return (
      <>
        <p className="aviso bien" role="status">
          Si {correo} tiene acceso, recibirás el enlace en un par de minutos. Mira también en el correo no deseado.
        </p>
        <button type="button" className="enlace" onClick={() => setEstado('inicial')}>
          Usar otro correo
        </button>
      </>
    );
  return (
    <form
      className="enviar-texto"
      onSubmit={async (e) => {
        e.preventDefault();
        setEstado('enviando');
        try {
          await api.pedirEnlace(correo);
          setEstado('enviado');
        } catch (error) {
          setEstado(error instanceof ErrorZona ? error.estado : 0);
        }
      }}
    >
      <div className="campo">
        <label htmlFor="correo">Tu correo de trabajo</label>
        <input
          id="correo"
          type="email"
          autoComplete="email"
          required
          maxLength={200}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>
      <button type="submit" className="boton" disabled={estado === 'enviando'}>
        Enviarme el enlace
      </button>
      {typeof estado === 'number' ? (
        <p className="error" role="alert">
          {estado === 429
            ? 'Demasiados intentos. Espera 10 minutos.'
            : estado === 503
              ? 'Ahora no podemos enviar correos. Pide el enlace a tu persona de contacto en Landu.'
              : 'No se ha podido enviar. Prueba otra vez en un momento.'}
        </p>
      ) : null}
    </form>
  );
}
