/** Direcciones de la web. El identificador de cada página es su dirección en español. */
export type Lang = 'es' | 'en';

export const PAGES = ['/', '/servicios', '/trabajos', '/nosotros', '/contacto', '/aviso-legal', '/privacidad', '/cookies'] as const;
export type PageId = (typeof PAGES)[number] | '/404';

const EN: Record<string, string> = {
  '/': '/en', '/servicios': '/en/services', '/trabajos': '/en/projects', '/nosotros': '/en/about', '/contacto': '/en/contact',
  '/aviso-legal': '/en/legal-notice', '/privacidad': '/en/privacy', '/cookies': '/en/cookies',
};
const FROM_EN = Object.fromEntries(Object.entries(EN).map(([es, en]) => [en, es]));

export const pathFor = (id: string, lang: Lang) => (lang === 'es' ? id : (EN[id] ?? '/en'));

export function parsePath(raw: string): { id: PageId; lang: Lang } {
  let p = (raw.split(/[?#]/)[0] || '/').replace(/\.html$/, '').replace(/\/index$/, '');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  if (!p) p = '/';
  const lang: Lang = p === '/en' || p.startsWith('/en/') ? 'en' : 'es';
  const id = lang === 'en' ? FROM_EN[p] : p;
  return { id: (PAGES as readonly string[]).includes(id) ? (id as PageId) : '/404', lang };
}
