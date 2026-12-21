/** Ruta de una foto o un logo. En la web, la de siempre; en el archivo único (npm run html), la imagen incrustada. */
type G = typeof globalThis & { __R?: Record<string, string> };
export const UNICO = typeof window !== 'undefined' && !!(window as unknown as G).__R;
export const recurso = (p: string) => (UNICO ? ((window as unknown as G).__R![p] ?? p) : p);
