import { useState } from 'react';
import { LanduLogo } from './LanduLogo';

export function Entrada({ entrar, aviso }: { entrar: (clave: string) => Promise<void>; aviso: string }) {
  const [clave, setClave] = useState('');
  const [entrando, setEntrando] = useState(false);
  return (
    <main className="entrada-panel">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setEntrando(true);
          await entrar(clave);
          setEntrando(false);
        }}
      >
        <LanduLogo />
        <h1>Panel de retos</h1>
        <div className="campo">
          <label htmlFor="clave">Clave</label>
          <input
            id="clave"
            type="password"
            autoComplete="current-password"
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        </div>
        <button className="boton" type="submit" disabled={entrando}>
          Entrar
        </button>
        {aviso ? (
          <p className="error" role="alert">
            {aviso}
          </p>
        ) : null}
      </form>
    </main>
  );
}
