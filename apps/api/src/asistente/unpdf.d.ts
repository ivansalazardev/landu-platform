/** Lo que se usa de `unpdf`. Trae sus tipos, pero solo para módulos ES, y el servicio se compila a CommonJS. */
declare module 'unpdf' {
  export function getDocumentProxy(datos: Uint8Array): Promise<{
    numPages: number;
    getPage(n: number): Promise<{
      getTextContent(): Promise<{ items: ({ str: string; hasEOL: boolean } | { type: string })[] }>;
    }>;
  }>;
}
