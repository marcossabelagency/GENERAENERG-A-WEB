import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { setServerLocation } from './lib/router';
import { headTags } from './seo';
import { SITE } from './lib/site';
import { traePagina } from './pages';
import { PAGES } from './lib/urls';
export { allPageIds } from './seo';
export const prepara = () => Promise.all([...PAGES, '/404' as const].map(traePagina));
export { pathFor } from './lib/urls';
export { SITE };
/** En las demos de rama Netlify da la dirección real: así la imagen al compartir por WhatsApp funciona. */
const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env;
const demo = env?.CONTEXT === 'production' ? undefined : env?.DEPLOY_PRIME_URL;
if (demo && !SITE.indexable) SITE.url = demo;
/** Pinta una página a HTML sin navegador. Lo usa scripts/prerender.mjs. */
export function render(path: string) { setServerLocation(path); return { html: renderToString(<StrictMode><App /></StrictMode>), head: headTags() }; }
