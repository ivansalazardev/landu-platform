'use client';

/** Solo se ve si el servicio falla y no queda nada guardado que enseñar. */
export default function Fallo({ reset }: { reset: () => void }) {
  return (
    <main>
      <section className="seccion">
        <div className="contenedor">
          <h1>No podemos enseñarte las licitaciones ahora mismo</h1>
          <p className="entrada">Es un fallo nuestro. Vuelve a probar en unos minutos.</p>
          <button type="button" className="boton" onClick={reset}>
            Volver a probar
          </button>
        </div>
      </section>
    </main>
  );
}
