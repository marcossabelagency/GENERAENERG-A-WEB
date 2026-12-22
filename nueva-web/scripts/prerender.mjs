/**
 * prerender.mjs — genera cada página de la web ya escrita .
 *
 * Lo lanza `npm run build` después de compilar. Para cada página y cada idioma escribe un HTML con
 * todo el texto dentro, su título, descripción, dirección canónica, pareja en el otro idioma y datos
 * para Google. Así Google y los buscadores de IA (que casi nunca ejecutan JavaScript) leen la web entera.
 * En el navegador la web funciona igual que antes: React "despierta" la página sin volver a pintarla.
 *
 * Además escribe:
 *   · sitemap.xml   mapa de la web con todas las páginas en los dos idiomas
 *   · robots.txt    cerrado mientras sea demo (INDEXABLE = false en src/lib/site.ts)
 *   · _redirects    para Netlify: cada dirección limpia (/servicios) sirve su archivo (servicios.html)
 *   · 404.html      página de "no existe"
 *   · .well-known/security.txt  a quién avisar si alguien encuentra un fallo de seguridad
 *   · _headers      pone en la lista blanca (CSP) la huella de los scripts sueltos de index.html
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// React en modo producción al generar (más rápido y sin avisos de desarrollo)
process.env.NODE_ENV ??= 'production';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SSR = path.join(ROOT, '.ssr');

const { render, prepara, allPageIds, pathFor, SITE } = await import(pathToFileURL(path.join(SSR, 'entry-server.js')).href);

await prepara();

// Velocidad: cada página avisa al navegador de su código y de la letra, para que los pida a la vez que el resto
const manifest = JSON.parse(await readFile(path.join(DIST, '.vite/manifest.json'), 'utf8'));
const FUENTE = Object.values(manifest).find((m) => /mona-sans.*\.woff2$/.test(m.file))?.file ?? Object.values(manifest).flatMap((m) => m.assets ?? []).find((f) => /mona-sans.*\.woff2$/.test(f));
if (!FUENTE) throw new Error('[prerender] no encuentro la fuente en el manifiesto');
const PAGINA = { '/': 'Home', '/servicios': 'Services', '/trabajos': 'Projects', '/nosotros': 'About', '/contacto': 'Contact', '/aviso-legal': 'Legal', '/privacidad': 'Legal', '/cookies': 'Legal', '/404': 'NotFound' };
const entrada = Object.keys(manifest).find((k) => manifest[k].isEntry);
function precargas(id) {
  const vistos = new Set([entrada, ...Object.keys(manifest).filter((k) => template.includes(`href="/${manifest[k].file}"`))]), out = [];
  (function baja(k) { if (vistos.has(k)) return; vistos.add(k); out.push(manifest[k].file); (manifest[k].imports ?? []).forEach(baja); })(`src/pages/${PAGINA[id]}.tsx`);
  return [`<link rel="preload" as="font" type="font/woff2" href="/${FUENTE}" crossorigin />`, ...out.map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`)].join('\n    ');
}

const SITE_URL = SITE.url, INDEXABLE = SITE.indexable;

let template = await readFile(path.join(DIST, 'index.html'), 'utf8');
// Velocidad: los estilos (unos 13 KB comprimidos) viajan dentro de la página; así el texto se pinta sin esperar otro archivo
{
  const hoja = template.match(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/);
  if (!hoja) throw new Error('[prerender] no encuentro la hoja de estilos');
  const css = await readFile(path.join(DIST, hoja[1]), 'utf8');
  template = template.replace(hoja[0], () => `<style>${css}</style>`);
  await rm(path.join(DIST, hoja[1]));
}
if (!template.includes('<!--seo:start-->') || !template.includes('<div id="root"></div>')) {
  throw new Error('[prerender] dist/index.html no tiene las marcas <!--seo:start--> / <div id="root">');
}

/** Dirección → archivo: / → index.html · /servicios → servicios.html · /en → en.html */
const fileFor = (urlPath) => (urlPath === '/' ? 'index.html' : `${urlPath.slice(1)}.html`);

function page(html, head, lang, urlPath, id) {
  return template
    .replace('<html lang="es" data-tone="night">', `<html lang="${lang}" data-tone="${urlPath === '/' || urlPath === '/en' ? 'night' : 'day'}">`)
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => head).replace('</head>', () => `  ${precargas(id)}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-page="${urlPath}">${html}</div>`);
}

const ids = allPageIds();
const urls = [];
for (const id of ids) {
  for (const lang of ['es', 'en']) {
    const urlPath = pathFor(id, lang);
    const { html, head } = await render(urlPath);
    if (html.length < 500) throw new Error(`[prerender] ${urlPath} ha salido casi vacía`);
    const file = path.join(DIST, fileFor(urlPath));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, page(html, head, lang, urlPath, id));
    urls.push(urlPath);
  }
}

// 404: sin indexar
{
  const { html, head } = await render('/404');
  await writeFile(path.join(DIST, '404.html'), page(html, head, 'es', '/404', '/404'));
}

// Mapa de la web, con la pareja de cada página en el otro idioma
const abs = (p) => SITE_URL + p;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${ids
  .flatMap((id) =>
    ['es', 'en'].map(
      (lang) => `  <url>
    <loc>${abs(pathFor(id, lang))}</loc>
    <xhtml:link rel="alternate" hreflang="es" href="${abs(pathFor(id, 'es'))}" />
    <xhtml:link rel="alternate" hreflang="en" href="${abs(pathFor(id, 'en'))}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(pathFor(id, 'es'))}" />
  </url>`,
    ),
  )
  .join('\n')}
</urlset>
`;
await writeFile(path.join(DIST, 'sitemap.xml'), sitemap);

// robots.txt: la puerta de entrada para Google y los buscadores de IA
const robots = INDEXABLE
  ? `# Genera Energía · web publicada
# Bienvenidos Google y los buscadores de IA (ChatGPT, Claude, Perplexity, Gemini…): queremos aparecer en sus respuestas.
User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`
  : `# Genera Energía · DEMO PRIVADA: no se indexa hasta publicar en el dominio definitivo.
User-agent: *
Disallow: /
`;
await writeFile(path.join(DIST, 'robots.txt'), robots);

// Contacto para avisar de un fallo de seguridad (correo público de la agencia). Renovar la fecha cada año.
await mkdir(path.join(DIST, '.well-known'), { recursive: true });
await writeFile(path.join(DIST, '.well-known/security.txt'), `Contact: mailto:info.webypunto@gmail.com\nExpires: 2027-12-21T00:00:00.000Z\nPreferred-Languages: es, en\nCanonical: ${SITE_URL}/.well-known/security.txt\n`);

// Netlify: cada dirección limpia sirve su archivo; lo que no existe, la 404
const redirects = [
  '# Generado por scripts/prerender.mjs: no editar a mano.',
  ...urls.filter((u) => u !== '/').map((u) => `${u}  /${fileFor(u)}  200`),
  // direcciones de la web anterior (demo del 19/11): siguen llevando a su sitio
  ...['equipo', 'trabajo', 'proyecto-vivienda', 'proyecto-empresa', 'proyecto-comunidad'].flatMap((v) => { const a = v === 'equipo' ? '/nosotros' : v === 'trabajo' ? '/trabajos' : '/servicios'; return [`/${v}  ${a}  301`, `/${v}.html  ${a}  301`]; }),
  '/*  /404.html  404',
  '',
].join('\n');
await writeFile(path.join(DIST, '_redirects'), redirects);

// Seguridad (2026-12-21): la lista blanca (CSP) de _headers solo deja ejecutar los scripts sueltos de index.html
// cuya huella lleva. Se calcula aquí, sobre el HTML ya compilado, para que nunca se desincronice.
{
  const headersFile = path.join(DIST, '_headers');
  const headers = await readFile(headersFile, 'utf8');
  const cspLine = /^(\s*Content-Security-Policy:.*?)'huellas-scripts'/m;
  if (!cspLine.test(headers)) throw new Error("[prerender] public/_headers no tiene 'huellas-scripts' en la lista blanca");
  const hashes = [...template.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, code]) => !/\ssrc\s*=/.test(attrs) && !/type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs) && code.trim())
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`);
  await writeFile(headersFile, headers.replace(cspLine, (_, before) => before + hashes.join(' ')));
}

await rm(SSR, { recursive: true, force: true });
await rm(path.join(DIST, '.vite'), { recursive: true, force: true });
console.log(`[prerender] ${urls.length} páginas (${ids.length} × ES/EN) + sitemap.xml, robots.txt (${INDEXABLE ? 'abierto' : 'cerrado, demo'}), _redirects y 404.html`);
