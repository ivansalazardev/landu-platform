/** Datos de schema.org. Solo pueden decir lo que también se ve en la página. */
export function DatosEstructurados({ datos }: { datos: Record<string, unknown> }) {
  // `<` escapado: un texto con «</script>» no puede cerrar la etiqueta.
  const json = JSON.stringify({ '@context': 'https://schema.org', ...datos }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
